"""Unit and API integration tests for the 4-layer forensic pipeline."""

import base64
import io
from pathlib import Path
import sys

import numpy as np
import piexif
import pytest
from fastapi.testclient import TestClient
from PIL import Image, PngImagePlugin

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.config import settings
from app.forensics.deep_model import ForensicDeepModelEngine
from app.forensics.ela import analyze_ela
from app.forensics.fft import analyze_fft
from app.forensics.fusion import compute_fused_verdict
from app.forensics.metadata import analyze_metadata
from app.forensics.validator import ValidationError, validate_and_load_image
from app.main import app
from app.schemas import DeepLearningResult, ELAResult, FFTResult, MetadataReport


def _make_jpeg_bytes(arr: np.ndarray, quality: int = 92, exif: bytes | None = None) -> bytes:
    buf = io.BytesIO()
    img = Image.fromarray(arr.astype(np.uint8), mode="RGB")
    kwargs = {"format": "JPEG", "quality": quality}
    if exif:
        kwargs["exif"] = exif
    img.save(buf, **kwargs)
    return buf.getvalue()


def test_validator_rejects_corrupt_and_non_image():
    with pytest.raises(ValidationError) as exc_empty:
        validate_and_load_image(b"", "empty.jpg")
    assert exc_empty.value.status_code == 400

    with pytest.raises(ValidationError) as exc_txt:
        validate_and_load_image(b"not an image at all", "fake.jpg", "image/jpeg")
    assert exc_txt.value.status_code == 415

    with pytest.raises(ValidationError) as exc_size:
        validate_and_load_image(b"\xff\xd8\xff" + b"0" * (11 * 1024 * 1024), "huge.jpg")
    assert exc_size.value.status_code == 413


def test_layer1_metadata_camera_vs_photoshop_vs_sd():
    arr = np.full((128, 128, 3), 120, dtype=np.uint8)

    # 1. Camera EXIF
    cam_exif = piexif.dump(
        {
            "0th": {
                piexif.ImageIFD.Make: b"Canon",
                piexif.ImageIFD.Model: b"Canon EOS R5",
            },
            "Exif": {
                piexif.ExifIFD.ISOSpeedRatings: 100,
                piexif.ExifIFD.FocalLength: (50, 1),
            },
        }
    )
    raw_cam = _make_jpeg_bytes(arr, exif=cam_exif)
    pil_cam = Image.open(io.BytesIO(raw_cam))
    rep_cam = analyze_metadata(raw_cam, pil_cam)
    assert rep_cam.has_camera_signature is True
    assert rep_cam.provenance_status == "camera_signature_present"

    # 2. Photoshop Editing Footprint
    ps_exif = piexif.dump({"0th": {piexif.ImageIFD.Software: b"Adobe Photoshop 25.0"}})
    raw_ps = _make_jpeg_bytes(arr, exif=ps_exif)
    pil_ps = Image.open(io.BytesIO(raw_ps))
    rep_ps = analyze_metadata(raw_ps, pil_ps)
    assert rep_ps.editing_software_detected == "Adobe Photoshop"
    assert rep_ps.provenance_status == "editing_software_flagged"

    # 3. Stable Diffusion PNG Parameters
    buf = io.BytesIO()
    pnginfo = PngImagePlugin.PngInfo()
    pnginfo.add_text("parameters", "a cat in space, Steps: 20, Model: sd_xl_base_1.0")
    Image.fromarray(arr).save(buf, format="PNG", pnginfo=pnginfo)
    raw_sd = buf.getvalue()
    pil_sd = Image.open(io.BytesIO(raw_sd))
    rep_sd = analyze_metadata(raw_sd, pil_sd)
    assert rep_sd.ai_generator_detected is not None
    assert rep_sd.provenance_status == "ai_metadata_found"


def test_layer2_ela_distinguishes_spliced_hotspot():
    rng = np.random.default_rng(7)
    base = np.full((384, 384, 3), 130, dtype=np.float32) + rng.normal(0, 4, (384, 384, 3))
    raw_base = _make_jpeg_bytes(np.clip(base, 0, 255), quality=65)
    img_base = Image.open(io.BytesIO(raw_base)).convert("RGB")

    # Uniform baseline
    res_uniform = analyze_ela(img_base, "JPEG")

    # Splice a high-variance fresh patch into center
    spliced = img_base.copy()
    patch = np.clip(180 + rng.normal(0, 22, (96, 96, 3)), 0, 255).astype(np.uint8)
    spliced.paste(Image.fromarray(patch), (144, 144))
    res_spliced = analyze_ela(spliced, "JPEG")

    assert res_spliced.localized_tampering_score > res_uniform.localized_tampering_score
    assert res_spliced.hotspot_z_score > 3.0
    assert res_spliced.ela_map_b64.startswith("data:image/png;base64,")


def test_layer2_fft_detects_periodic_grid_spikes():
    yy, xx = np.mgrid[0:256, 0:256].astype(np.float32)
    grid = 128 + 30 * np.cos(2 * np.pi * xx / 8.0) * np.cos(2 * np.pi * yy / 8.0)
    rgb = np.stack([grid, grid, grid], axis=-1).astype(np.uint8)
    res = analyze_fft(Image.fromarray(rgb, mode="RGB"))
    assert res.periodic_peak_score > 0.5
    assert len(res.radial_profile) == 28
    assert res.fft_spectrum_b64.startswith("data:image/png;base64,")


def test_fastapi_endpoints_end_to_end():
    client = TestClient(app)

    root = client.get("/")
    assert root.status_code == 200
    assert root.json()["status"] == "running"

    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"

    rng = np.random.default_rng(42)
    sample = np.clip(120 + rng.normal(0, 12, (256, 256, 3)), 0, 255).astype(np.uint8)
    jpg_bytes = _make_jpeg_bytes(sample, quality=90)

    resp = client.post(
        "/api/analyze",
        files={"file": ("test_capture.jpg", jpg_bytes, "image/jpeg")},
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["analysis_id"].startswith("FNS-")
    assert data["layer2_ela"]["ela_map_b64"].startswith("data:image/png;base64,")
    assert data["layer2_fft"]["fft_spectrum_b64"].startswith("data:image/png;base64,")
    assert data["layer3_deep_learning"]["gradcam_overlay_b64"].startswith("data:image/png;base64,")
    assert 0.0 <= data["layer4_verdict"]["confidence_percent"] <= 100.0
    assert len(data["layer4_verdict"]["channel_breakdown"]) == 4


def _decode_data_uri_image(data_uri: str) -> Image.Image:
    _, b64 = data_uri.split(",", 1)
    return Image.open(io.BytesIO(base64.b64decode(b64)))


def test_ela_preserves_native_resolution_and_downscales_display_maps():
    """High-res (>1024px) spliced JPEG should be analyzed at native resolution while returning <=1024px display maps."""
    rng = np.random.default_rng(11)
    # 1536x1024 exceeds max_display_dimension (1024)
    base = np.clip(125 + rng.normal(0, 5, (1024, 1536, 3)), 0, 255)
    raw_base = _make_jpeg_bytes(base, quality=60)
    img = Image.open(io.BytesIO(raw_base)).convert("RGB")

    # Splice an uncompressed high-texture patch aligned cleanly in the center
    patch = np.clip(175 + rng.normal(0, 26, (256, 256, 3)), 0, 255).astype(np.uint8)
    img.paste(Image.fromarray(patch), (640, 384))

    res = analyze_ela(img, "JPEG")
    assert res.localized_tampering_score >= 0.55
    assert res.hotspot_z_score >= 3.2
    assert len(res.hotspots) >= 1

    ela_map = _decode_data_uri_image(res.ela_map_b64)
    ela_hm = _decode_data_uri_image(res.ela_heatmap_b64)
    assert max(ela_map.size) <= settings.max_display_dimension
    assert ela_map.size == ela_hm.size


def test_metadata_c2pa_unverified_and_ai_declaration_inside_c2pa():
    arr = np.full((128, 128, 3), 120, dtype=np.uint8)
    base_jpg = _make_jpeg_bytes(arr, quality=90)

    # 1. Plain unverified C2PA marker appended
    fake_c2pa = base_jpg + b"jumb\x00\x00c2pa.claim claim_generator: TestCameraApp"
    pil_img = Image.open(io.BytesIO(fake_c2pa))
    rep = analyze_metadata(fake_c2pa, pil_img)
    assert rep.has_c2pa_credentials is True
    assert rep.provenance_status == "verified_provenance"
    assert "not" in rep.provenance_summary.lower() or "without cryptographic" in rep.provenance_summary.lower()
    assert rep.risk_contribution >= 0.18

    # 2. C2PA manifest declaring trainedAlgorithmicMedia must be flagged as AI metadata
    ai_c2pa = base_jpg + b"jumb\x00\x00c2pa.claim digitalSourceType trainedAlgorithmicMedia"
    pil_ai = Image.open(io.BytesIO(ai_c2pa))
    rep_ai = analyze_metadata(ai_c2pa, pil_ai)
    assert rep_ai.has_c2pa_credentials is True
    assert rep_ai.provenance_status == "ai_metadata_found"
    assert rep_ai.ai_generator_detected is not None


def _make_stub_reports(
    *,
    dl_prob: float = 0.15,
    dl_mode: str = "huggingface_transformer",
    fft_anom: float = 0.15,
    ela_tamper: float = 0.12,
    ela_mean: float = 3.5,
    ela_lossless: bool = False,
    has_exif: bool = True,
    has_c2pa: bool = False,
    editing_sw: str | None = None,
    ai_gen: str | None = None,
    prov_status: str = "camera_signature_present",
    meta_risk: float = 0.18,
):
    meta = MetadataReport(
        has_exif=has_exif,
        has_camera_signature=has_exif and ai_gen is None and editing_sw is None,
        has_c2pa_credentials=has_c2pa,
        editing_software_detected=editing_sw,
        ai_generator_detected=ai_gen,
        provenance_status=prov_status,
        provenance_summary="stub summary",
        risk_contribution=meta_risk,
        entries=[],
        latency_ms=1.0,
    )
    ela = ELAResult(
        quality_used=90,
        amplification_factor=10.0,
        mean_error=ela_mean,
        max_error=20.0,
        std_error=2.0,
        hotspot_z_score=1.5 if ela_tamper < 0.5 else 5.2,
        localized_tampering_score=ela_tamper,
        is_lossless_source=ela_lossless,
        hotspots=[],
        interpretation="stub ela",
        ela_map_b64="data:image/png;base64,",
        ela_heatmap_b64="data:image/png;base64,",
        latency_ms=1.0,
    )
    fft = FFTResult(
        high_freq_energy_ratio=0.55,
        spectral_slope=-1.5,
        periodic_peak_score=fft_anom,
        frequency_anomaly_score=fft_anom,
        radial_profile=[],
        interpretation="stub fft",
        fft_spectrum_b64="data:image/png;base64,",
        latency_ms=1.0,
    )
    dl = DeepLearningResult(
        model_id="Organika/sdxl-detector" if dl_mode == "huggingface_transformer" else "offline-noise-residual-fallback",
        backend_mode=dl_mode,
        device="cpu",
        predicted_label="artificial" if dl_prob >= 0.5 else "human",
        synthetic_probability=dl_prob,
        authentic_probability=round(1.0 - dl_prob, 4),
        gradcam_method="Grad-CAM",
        gradcam_peak_region="central subject region",
        gradcam_overlay_b64="data:image/png;base64,",
        gradcam_heatmap_b64="data:image/png;base64,",
        interpretation="stub dl",
        latency_ms=1.0,
    )
    return meta, ela, fft, dl


def test_fusion_decision_matrix_all_verdicts_and_guards():
    # 1. Likely Camera-Authentic
    v_auth = compute_fused_verdict(*_make_stub_reports(dl_prob=0.10, fft_anom=0.12, ela_tamper=0.10))
    assert v_auth.verdict_code == "likely_authentic"
    assert v_auth.severity == "low"
    # Verify ELA is cleanly decoupled from Axis 1 weight
    ela_row = next(c for c in v_auth.channel_breakdown if c.layer == "Layer 2A")
    assert ela_row.weight == 0.0

    # 2. High Probability AI-Generated (and spoofed C2PA marker does NOT override strong neural signal)
    v_ai = compute_fused_verdict(
        *_make_stub_reports(dl_prob=0.88, fft_anom=0.70, has_c2pa=True, prov_status="verified_provenance", meta_risk=0.25)
    )
    assert v_ai.verdict_code == "high_probability_ai"
    assert v_ai.severity == "high"

    # 3. Localized Manipulation Suspected (ELA + Photoshop tag while DL says authentic)
    v_splice = compute_fused_verdict(
        *_make_stub_reports(
            dl_prob=0.18,
            fft_anom=0.20,
            ela_tamper=0.58,
            editing_sw="Adobe Photoshop",
            prov_status="editing_software_flagged",
            meta_risk=0.62,
        )
    )
    assert v_splice.verdict_code == "localized_manipulation_suspected"
    assert v_splice.severity == "medium"

    # 4. Inconclusive (Heavy Re-Compression)
    v_recomp = compute_fused_verdict(
        *_make_stub_reports(
            dl_prob=0.48,
            fft_anom=0.45,
            ela_tamper=0.18,
            ela_mean=1.4,
            has_exif=False,
            prov_status="metadata_stripped",
            meta_risk=0.45,
        )
    )
    assert v_recomp.verdict_code == "inconclusive_recompressed"
    assert v_recomp.severity == "neutral"

    # 5. Fallback mode caps full-frame AI score and appends explicit warning
    v_fb = compute_fused_verdict(
        *_make_stub_reports(dl_prob=0.85, dl_mode="local_cnn_fallback", fft_anom=0.80, meta_risk=0.45)
    )
    assert v_fb.verdict_code != "high_probability_ai"
    assert v_fb.full_frame_synthetic_score <= 58.0
    assert "fallback mode" in v_fb.limitations_note.lower()


def test_deep_model_deterministic_fallback_saliency():
    engine = ForensicDeepModelEngine()
    rng = np.random.default_rng(123)
    arr = np.clip(120 + rng.normal(0, 15, (256, 256, 3)), 0, 255).astype(np.uint8)
    img = Image.fromarray(arr, mode="RGB")

    p1, label1, cam1, method1 = engine._run_fallback_heuristic(img)
    p2, label2, cam2, method2 = engine._run_fallback_heuristic(img)
    assert p1 == p2
    assert label1 == label2
    assert np.allclose(cam1, cam2)
    assert 0.0 <= float(cam1.min()) and float(cam1.max()) <= 1.0
    assert "Fallback" in method1


def test_api_bounded_upload_and_cors_hardening():
    client = TestClient(app)

    # Oversized upload (>10 MB) must be rejected with HTTP 413 by bounded reader
    oversized = b"\xff\xd8\xff" + b"\x00" * (settings.max_file_size_bytes + 1024)
    resp_big = client.post(
        "/api/analyze",
        files={"file": ("too_big.jpg", oversized, "image/jpeg")},
    )
    assert resp_big.status_code == 413

    # Allowed Vercel origin gets CORS header
    resp_vercel = client.options(
        "/api/health",
        headers={
            "Origin": "https://my-forensics-app.vercel.app",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert resp_vercel.headers.get("access-control-allow-origin") == "https://my-forensics-app.vercel.app"

    # Arbitrary unauthorized origin is not echoed when cors_allow_all=False
    resp_evil = client.options(
        "/api/health",
        headers={
            "Origin": "https://untrusted-example.invalid",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert resp_evil.headers.get("access-control-allow-origin") is None
