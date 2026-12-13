"use client";

import { useEffect, useState } from "react";
import {
  ReactCompareSlider,
  ReactCompareSliderImage,
  ReactCompareSliderHandle,
} from "react-compare-slider";
import { Layers, Eye, Info, Play } from "lucide-react";
import type { AnalysisResponse } from "@/types/forensics";

export type OverlayMode = "gradcam" | "ela_heat" | "ela_raw" | "fft";

interface SplitSliderViewerProps {
  report: AnalysisResponse;
  preferredOverlay?: OverlayMode;
}

const OVERLAY_META: Record<
  OverlayMode,
  {
    label: string;
    friendlySubtitle: string;
    shortBadge: string;
    legendTitle: string;
    plainHint: string;
    legendBody: string;
    gradientClass: string;
    lowLabel: string;
    highLabel: string;
  }
> = {
  gradcam: {
    label: "AI Focus Map",
    friendlySubtitle: "Grad-CAM",
    shortBadge: "Layer 3 • Deep Vision",
    legendTitle: "What this AI Focus Map shows",
    plainHint:
      "Red and yellow spots are the exact parts of the photo that drove the AI detector's score. Blue areas barely mattered.",
    legendBody:
      "Grad-CAM maps the spatial pixels driving the neural network's prediction (e.g., synthetic skin smoothness, warped textures, or background artifacts).",
    gradientClass: "from-blue-600 via-emerald-400 via-yellow-400 to-rose-600",
    lowLabel: "Low Impact",
    highLabel: "Strongest AI Clue",
  },
  ela_heat: {
    label: "Edit / Cut-Paste Map",
    friendlySubtitle: "ELA Heatmap",
    shortBadge: "Layer 2A • Q90 Inferno",
    legendTitle: "What this Edit / Cut-Paste Map shows",
    plainHint:
      "An unedited photo glows evenly across similar edges. If one object glows much brighter (yellow/white) than its background, it may have been pasted or edited in.",
    legendBody:
      "Error Level Analysis re-saves the image at JPEG Q90 at native resolution and flags blocks whose compression history differs sharply from the rest of the frame.",
    gradientClass: "from-[#090A0D] via-purple-700 via-orange-500 to-yellow-200",
    lowLabel: "Even / Unedited",
    highLabel: "Possible Edit / Splice",
  },
  ela_raw: {
    label: "Raw Pixel Difference",
    friendlySubtitle: "ELA RGB",
    shortBadge: "Layer 2A • Amplified Residual",
    legendTitle: "Raw Amplified Compression Residual",
    plainHint:
      "Shows the boosted color difference between your photo and a fresh Q90 save — useful for spotting rectangular pasted boundaries.",
    legendBody:
      "Direct pixel-wise |Original − JPEG(Q90)| difference multiplied by the adaptive gain factor to expose chrominance anomalies.",
    gradientClass: "from-black via-neutral-500 to-white",
    lowLabel: "Zero Residual",
    highLabel: "Peak Residual",
  },
  fft: {
    label: "Hidden Grid Map",
    friendlySubtitle: "2D FFT",
    shortBadge: "Layer 2B • Frequency Spectrum",
    legendTitle: "What this Hidden Grid Map shows",
    plainHint:
      "Real camera photos look like a soft glow fading smoothly from the center. Bright symmetric dots away from the center can expose repeating AI generation grids.",
    legendBody:
      "Hann-windowed 2D Fourier log-magnitude spectrum with low frequencies at the center (DC) and fine pixel frequencies toward the edges.",
    gradientClass: "from-[#090A0D] via-fuchsia-700 via-amber-500 to-yellow-100",
    lowLabel: "Smooth / Natural",
    highLabel: "Repeating Grid Peak",
  },
};

export function SplitSliderViewer({
  report,
  preferredOverlay,
}: SplitSliderViewerProps) {
  const [mode, setMode] = useState<OverlayMode>(() =>
    preferredOverlay ||
    (report.layer4_verdict.verdict_code === "localized_manipulation_suspected"
      ? "ela_heat"
      : "gradcam")
  );
  const [position, setPosition] = useState(50);
  const [isSweeping, setIsSweeping] = useState(false);
  const [showHotspots, setShowHotspots] = useState(true);

  useEffect(() => {
    if (preferredOverlay) {
      setMode(preferredOverlay);
    }
  }, [preferredOverlay]);

  const triggerAutoSweep = () => {
    if (isSweeping) return;
    setIsSweeping(true);
    const start = performance.now();
    const duration = 1800;

    const frame = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const nextPos = 50 - 36 * Math.sin(t * Math.PI * 2);
      setPosition(nextPos);
      if (t < 1) {
        requestAnimationFrame(frame);
      } else {
        setPosition(50);
        setIsSweeping(false);
      }
    };
    requestAnimationFrame(frame);
  };

  const meta = OVERLAY_META[mode];

  const overlaySrc =
    mode === "gradcam"
      ? report.layer3_deep_learning.gradcam_overlay_b64
      : mode === "ela_heat"
        ? report.layer2_ela.ela_heatmap_b64
        : mode === "ela_raw"
          ? report.layer2_ela.ela_map_b64
          : report.layer2_fft.fft_spectrum_b64;

  const isElaMode = mode === "ela_heat" || mode === "ela_raw";

  return (
    <div className="space-y-4">
      {/* Layer Switcher + Quick Position Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="flex flex-wrap items-center gap-2"
          role="group"
          aria-label="Select visual proof overlay"
        >
          {(Object.keys(OVERLAY_META) as OverlayMode[]).map((key) => {
            const active = mode === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setMode(key)}
                aria-pressed={active}
                className={`cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-[#F59E0B] ${
                  active
                    ? "border-[#EAB308] bg-[#EAB308]/15 text-[#EAB308] shadow-[0_0_16px_rgba(234,179,8,0.18)]"
                    : "border-[#1F242D] bg-[#090A0D] text-[#8B949E] hover:border-[#EAB308]/40 hover:text-[#F3F4F6]"
                }`}
              >
                {OVERLAY_META[key].label}{" "}
                <span className="font-mono text-[10px] opacity-75">
                  ({OVERLAY_META[key].friendlySubtitle})
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={triggerAutoSweep}
            disabled={isSweeping}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#EAB308]/40 bg-[#EAB308]/10 px-2.5 py-1.5 text-xs font-semibold text-[#EAB308] transition hover:bg-[#EAB308]/20 disabled:opacity-60"
          >
            <Play className="h-3 w-3" aria-hidden="true" />
            {isSweeping ? "Sweeping..." : "Auto-Compare"}
          </button>

          <div className="inline-flex rounded-lg border border-[#1F242D] bg-[#090A0D] p-0.5 text-[11px]">
            {[
              { label: "Original", val: 100 },
              { label: "50/50", val: 50 },
              { label: "Map", val: 0 },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => setPosition(preset.val)}
                className={`cursor-pointer rounded-md px-2 py-1 font-medium transition ${
                  Math.abs(position - preset.val) < 4
                    ? "bg-[#EAB308] font-semibold text-[#090A0D]"
                    : "text-[#8B949E] hover:text-[#F3F4F6]"
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {isElaMode && report.layer2_ela.hotspots.length > 0 && (
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#F43F5E]/40 bg-[#F43F5E]/10 px-3 py-1.5 text-xs font-medium text-[#FDA4AF]">
              <input
                type="checkbox"
                checked={showHotspots}
                onChange={(e) => setShowHotspots(e.target.checked)}
                className="h-3.5 w-3.5 accent-[#F43F5E]"
              />
              {report.layer2_ela.hotspots.length} Tamper Hotspot(s)
            </label>
          )}
        </div>
      </div>

      {/* Pure Neutral Obsidian (#090A0D) Split-Slider Stage — preserves accurate warm heatmap colors */}
      <div className="obsidian-viewport relative overflow-hidden rounded-2xl border border-[#1F242D]">
        <div className="pointer-events-none absolute top-3 left-3 z-20 rounded-lg border border-[#1F242D] bg-[#090A0D]/90 px-2.5 py-1 font-mono text-[11px] font-semibold text-[#F3F4F6] backdrop-blur-sm">
          ORIGINAL PHOTO
        </div>
        <div className="pointer-events-none absolute top-3 right-3 z-20 rounded-lg border border-[#EAB308]/40 bg-[#090A0D]/90 px-2.5 py-1 font-mono text-[11px] font-semibold text-[#EAB308] backdrop-blur-sm">
          {meta.label.toUpperCase()} &bull; {meta.shortBadge}
        </div>

        <div className="relative mx-auto max-h-[540px] w-full overflow-hidden">
          <ReactCompareSlider
            position={position}
            onPositionChange={(p) => setPosition(p)}
            handle={
              <ReactCompareSliderHandle
                buttonStyle={{
                  backdropFilter: "blur(6px)",
                  background: "rgba(9, 10, 13, 0.92)",
                  border: "2px solid #EAB308",
                  color: "#EAB308",
                  boxShadow: "0 0 18px rgba(234, 179, 8, 0.45)",
                }}
                linesStyle={{ background: "#EAB308", width: 2 }}
              />
            }
            itemOne={
              <ReactCompareSliderImage
                src={report.original_image_b64}
                alt="Original uploaded image"
                style={{ objectFit: "contain", maxHeight: "540px", background: "#090A0D" }}
              />
            }
            itemTwo={
              <div className="obsidian-viewport relative flex h-full w-full items-center justify-center">
                <ReactCompareSliderImage
                  src={overlaySrc}
                  alt={meta.label}
                  style={{ objectFit: "contain", maxHeight: "540px", background: "#090A0D" }}
                />
                {isElaMode && showHotspots && report.layer2_ela.hotspots.length > 0 && (
                  <div className="pointer-events-none absolute inset-0">
                    {report.layer2_ela.hotspots.map((spot, idx) => (
                      <div
                        key={idx}
                        style={{
                          left: `${spot.x_pct}%`,
                          top: `${spot.y_pct}%`,
                          width: `${spot.w_pct}%`,
                          height: `${spot.h_pct}%`,
                        }}
                        className="absolute border border-[#F43F5E]/90 bg-[#F43F5E]/15 shadow-[0_0_10px_rgba(244,63,94,0.5)]"
                        title={`ELA anomaly z-score: ${spot.z_score}σ`}
                      />
                    ))}
                  </div>
                )}
              </div>
            }
          />
        </div>
      </div>

      {/* Plain-English + Technical Visual Legend */}
      <div className="rounded-xl border border-[#1F242D] bg-[#0D0F14] p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-2.5">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#EAB308]" aria-hidden="true" />
            <div>
              <h4 className="text-xs font-bold tracking-wide text-[#F3F4F6] uppercase">
                {meta.legendTitle}
              </h4>
              <p className="mt-1 text-xs font-medium leading-relaxed text-[#F3F4F6]/90">
                {meta.plainHint}
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-[#8B949E]">
                {meta.legendBody}
              </p>
            </div>
          </div>

          <div className="shrink-0 md:w-56">
            <div className={`h-2.5 w-full rounded-full bg-gradient-to-r ${meta.gradientClass}`} />
            <div className="mt-1 flex justify-between font-mono text-[10px] text-[#8B949E]">
              <span>{meta.lowLabel}</span>
              <span>{meta.highLabel}</span>
            </div>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-[#1F242D] pt-2.5 font-mono text-[11px] text-[#8B949E]">
          <span className="inline-flex items-center gap-1.5">
            <Eye className="h-3.5 w-3.5 text-[#EAB308]" aria-hidden="true" />
            Drag the gold divider left or right to compare
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
            Strongest AI Focus:{" "}
            <strong className="text-[#F3F4F6]">
              {report.layer3_deep_learning.gradcam_peak_region}
            </strong>
          </span>
        </div>
      </div>
    </div>
  );
}
