"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import {
  Sparkles,
  SlidersHorizontal,
  LayoutGrid,
  Activity,
  FileSearch,
  Scale,
  Cpu,
  Fingerprint,
  Waves,
  ScanEye,
} from "lucide-react";
import type {
  AnalysisResponse,
  DemoSampleItem,
  HealthResponse,
} from "@/types/forensics";
import {
  analyzeDemoSample,
  analyzeUploadedFile,
  fetchDemoSamples,
  fetchHealth,
} from "@/lib/api";
import type { ProofDestination } from "@/lib/plainEnglish";
import { PixelTraceIntro } from "@/components/PixelTraceIntro";
import { PixelTraceLogo } from "@/components/PixelTraceLogo";
import { Header } from "@/components/Header";
import { UploadDropzone } from "@/components/UploadDropzone";
import { VerdictBanner } from "@/components/VerdictBanner";
import { SimpleExplanationView } from "@/components/SimpleExplanationView";
import { SplitSliderViewer, type OverlayMode } from "@/components/SplitSliderViewer";
import { FourLayerGallery } from "@/components/FourLayerGallery";
import { FrequencyChart } from "@/components/FrequencyChart";
import { MetadataAuditTable } from "@/components/MetadataAuditTable";
import { SignalFusionPanel } from "@/components/SignalFusionPanel";

type TabId = "summary" | "slider" | "gallery" | "fft" | "metadata" | "fusion";

const TABS: { id: TabId; label: string; icon: typeof Sparkles }[] = [
  { id: "summary", label: "Easy Summary", icon: Sparkles },
  { id: "slider", label: "Visual Proof Slider", icon: SlidersHorizontal },
  { id: "gallery", label: "4-Layer Board", icon: LayoutGrid },
  { id: "fft", label: "Pattern Wave (FFT)", icon: Activity },
  { id: "metadata", label: "File History (EXIF)", icon: FileSearch },
  { id: "fusion", label: "How Score Works", icon: Scale },
];

export default function PixelTraceDashboardPage() {
  const [showIntro, setShowIntro] = useState(true);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [samples, setSamples] = useState<DemoSampleItem[]>([]);
  const [report, setReport] = useState<AnalysisResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [scanningLabel, setScanningLabel] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>("summary");
  const [preferredOverlay, setPreferredOverlay] = useState<OverlayMode | undefined>(
    undefined
  );

  const objectUrlRef = useRef<string | null>(null);
  const workspaceRef = useRef<HTMLElement | null>(null);
  const tabRefs = useRef<Record<TabId, HTMLButtonElement | null>>({
    summary: null,
    slider: null,
    gallery: null,
    fft: null,
    metadata: null,
    fusion: null,
  });

  const revokeObjectUrl = useCallback(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      revokeObjectUrl();
    };
  }, [revokeObjectUrl]);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const [h, s] = await Promise.all([fetchHealth(), fetchDemoSamples()]);
        if (!active) return;
        setHealth(h);
        setSamples(s);
        setApiError(null);
      } catch (err) {
        if (!active) return;
        setApiError(
          err instanceof Error
            ? err.message
            : "Could not reach PixelTrace backend API"
        );
      }
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  const handleFileSelected = useCallback(
    async (file: File) => {
      revokeObjectUrl();
      const nextPreview = URL.createObjectURL(file);
      objectUrlRef.current = nextPreview;
      setPreviewUrl(nextPreview);
      setScanningLabel(file.name);
      setReport(null);
      setIsLoading(true);
      setError(null);

      try {
        const result = await analyzeUploadedFile(file);
        setReport(result);
        setPreferredOverlay(undefined);
        setActiveTab("summary");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Analysis failed.");
      } finally {
        setIsLoading(false);
      }
    },
    [revokeObjectUrl]
  );

  const handleSampleSelected = useCallback(
    async (sampleId: string) => {
      revokeObjectUrl();
      const match = samples.find((s) => s.id === sampleId);
      setPreviewUrl(match?.thumbnail_b64 || null);
      setScanningLabel(match?.title || sampleId);
      setReport(null);
      setIsLoading(true);
      setError(null);

      try {
        const result = await analyzeDemoSample(sampleId);
        setReport(result);
        setPreferredOverlay(undefined);
        setActiveTab("summary");
      } catch (err) {
        setError(err instanceof Error ? err.message : "Demo analysis failed.");
      } finally {
        setIsLoading(false);
      }
    },
    [revokeObjectUrl, samples]
  );

  // Global clipboard paste support (Ctrl/Cmd + V)
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if (isLoading || showIntro) return;
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            void handleFileSelected(file);
            return;
          }
        }
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [handleFileSelected, isLoading, showIntro]);

  const handleJumpToProof = useCallback((dest: ProofDestination) => {
    if (dest.tab === "slider") {
      setPreferredOverlay(dest.overlay);
    }
    setActiveTab(dest.tab);
    workspaceRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const handleReset = useCallback(() => {
    revokeObjectUrl();
    setPreviewUrl(null);
    setScanningLabel(null);
    setReport(null);
    setError(null);
  }, [revokeObjectUrl]);

  const handleTabKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    idx: number
  ) => {
    let nextIdx: number | null = null;
    if (e.key === "ArrowRight") nextIdx = (idx + 1) % TABS.length;
    else if (e.key === "ArrowLeft")
      nextIdx = (idx - 1 + TABS.length) % TABS.length;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = TABS.length - 1;

    if (nextIdx !== null) {
      e.preventDefault();
      const nextTab = TABS[nextIdx];
      setActiveTab(nextTab.id);
      const btn = tabRefs.current[nextTab.id];
      btn?.focus();
      btn?.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      {showIntro && <PixelTraceIntro onComplete={() => setShowIntro(false)} />}

      <Header health={health} apiError={apiError} onLogoClick={handleReset} />

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6 sm:px-6 lg:py-8">
        {apiError && (
          <div
            role="alert"
            className="animate-fade-up rounded-xl border border-[#F97316]/40 bg-[#F97316]/10 px-4 py-3 text-sm text-[#FDBA74]"
          >
            <strong>Engine offline:</strong> {apiError}. Start the FastAPI server with{" "}
            <code className="rounded bg-[#090A0D] px-1.5 py-0.5 font-mono text-xs text-[#EAB308]">
              ./start_dev.sh
            </code>{" "}
            or{" "}
            <code className="rounded bg-[#090A0D] px-1.5 py-0.5 font-mono text-xs text-[#EAB308]">
              uvicorn app.main:app --port 8000
            </code>
            .
          </div>
        )}

        {!report ? (
          <>
            {/* PixelTrace Brand Hero */}
            {!isLoading && (
              <section className="animate-fade-up flex flex-col items-center space-y-3 pt-1 text-center">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#1F242D] bg-[#111318] px-3.5 py-1 font-mono text-[11px] font-medium tracking-[0.14em] text-[#EAB308] uppercase">
                  <PixelTraceLogo size={18} animated={false} showOuterRings={false} />
                  Four-Layer Media Forensics &mdash; Visual Evidence in Milliseconds
                </div>
                <h2 className="mx-auto max-w-3xl text-3xl font-bold tracking-tight text-[#F3F4F6] sm:text-4xl">
                  Verify whether an image is{" "}
                  <span className="bg-gradient-to-r from-[#FEF08A] via-[#EAB308] to-[#F59E0B] bg-clip-text text-transparent">
                    synthetic, tampered, or genuine
                  </span>
                </h2>
              </section>
            )}

            <UploadDropzone
              onFileSelected={handleFileSelected}
              onSampleSelected={handleSampleSelected}
              samples={samples}
              isLoading={isLoading}
              previewUrl={previewUrl}
              scanningLabel={scanningLabel}
              error={error}
            />

            {/* Plain-English "How PixelTrace Verifies Your Image" Cards */}
            {!isLoading && (
              <section
                aria-label="How PixelTrace verifies images"
                className="space-y-3 pt-2"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-mono text-[11px] font-semibold tracking-[0.2em] text-[#8B949E] uppercase">
                    Four-Layer Verification Optics
                  </h3>
                  <span className="hidden font-mono text-xs text-[#8B949E] sm:inline">
                    Plain-English summary + forensic heatmaps
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    {
                      layer: "LAYER 01 • FILE HISTORY",
                      title: "Camera & App Tags",
                      icon: Fingerprint,
                      desc: "Audits camera hardware telemetry, Photoshop footprints, and AI prompt tags—treating stripped social-media EXIF neutrally.",
                    },
                    {
                      layer: "LAYER 02A • EDIT SCAN",
                      title: "Cut-and-Paste Detector",
                      icon: ScanEye,
                      desc: "Checks native 8×8 JPEG compression history (ELA) to expose pasted objects, cloning, or localized retouching.",
                    },
                    {
                      layer: "LAYER 02B • PIXEL GRIDS",
                      title: "Hidden Pattern Scan",
                      icon: Waves,
                      desc: "Inspects 2D spatial frequencies (FFT) for invisible repeating grid spikes left behind by AI image generators.",
                    },
                    {
                      layer: "LAYER 03 • AI VISION",
                      title: "Neural Focus Heatmap",
                      icon: Cpu,
                      desc: "Runs our vision detector and maps the exact warm regions on the image that drove the AI vs. real verdict (Grad-CAM).",
                    },
                  ].map((card, idx) => {
                    const Icon = card.icon;
                    return (
                      <div
                        key={card.layer}
                        style={{ "--stagger-delay": `${idx * 65}ms` } as CSSProperties}
                        className="animate-fade-up interactive-card rounded-2xl border border-[#1F242D] bg-[#111318]/90 p-4 hover:border-[#EAB308]/45"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[10px] font-semibold tracking-wider text-[#EAB308]">
                            {card.layer}
                          </span>
                          <Icon className="h-4 w-4 text-[#8B949E]" aria-hidden="true" />
                        </div>
                        <h4 className="mt-2 text-sm font-bold text-[#F3F4F6]">
                          {card.title}
                        </h4>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#8B949E]">
                          {card.desc}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        ) : (
          <div className="space-y-6">
            <VerdictBanner report={report} onReset={handleReset} />

            {/* Accessible Tabbed Inspection Workspace */}
            <section
              ref={workspaceRef}
              className="animate-fade-up rounded-2xl border border-[#1F242D] bg-[#111318] shadow-2xl"
              style={{ "--stagger-delay": "100ms" } as CSSProperties}
            >
              <div
                role="tablist"
                aria-label="Verification explanation and forensic proof views"
                className="forensic-tablist px-3 pt-1"
              >
                {TABS.map((tab, idx) => {
                  const Icon = tab.icon;
                  const selected = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      ref={(el) => {
                        tabRefs.current[tab.id] = el;
                      }}
                      id={`tab-${tab.id}`}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      tabIndex={selected ? 0 : -1}
                      onClick={(e) => {
                        setActiveTab(tab.id);
                        e.currentTarget.scrollIntoView({
                          block: "nearest",
                          inline: "nearest",
                        });
                      }}
                      onKeyDown={(e) => handleTabKeyDown(e, idx)}
                      className="forensic-tab inline-flex items-center gap-2"
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Panels have no padding/border directly so hidden panels render zero strip */}
              <div className="forensic-tabpanel-stack">
                <div
                  role="tabpanel"
                  aria-labelledby="tab-summary"
                  hidden={activeTab !== "summary"}
                >
                  <div className="p-4 sm:p-6">
                    <SimpleExplanationView
                      report={report}
                      onJumpToProof={handleJumpToProof}
                    />
                  </div>
                </div>

                <div
                  role="tabpanel"
                  aria-labelledby="tab-slider"
                  hidden={activeTab !== "slider"}
                >
                  <div className="p-4 sm:p-6">
                    <SplitSliderViewer
                      report={report}
                      preferredOverlay={preferredOverlay}
                    />
                  </div>
                </div>

                <div
                  role="tabpanel"
                  aria-labelledby="tab-gallery"
                  hidden={activeTab !== "gallery"}
                >
                  <div className="p-4 sm:p-6">
                    <FourLayerGallery report={report} />
                  </div>
                </div>

                <div
                  role="tabpanel"
                  aria-labelledby="tab-fft"
                  hidden={activeTab !== "fft"}
                >
                  <div className="p-4 sm:p-6">
                    <FrequencyChart fft={report.layer2_fft} />
                  </div>
                </div>

                <div
                  role="tabpanel"
                  aria-labelledby="tab-metadata"
                  hidden={activeTab !== "metadata"}
                >
                  <div className="p-4 sm:p-6">
                    <MetadataAuditTable metadata={report.layer1_metadata} />
                  </div>
                </div>

                <div
                  role="tabpanel"
                  aria-labelledby="tab-fusion"
                  hidden={activeTab !== "fusion"}
                >
                  <div className="p-4 sm:p-6">
                    <SignalFusionPanel report={report} />
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}
      </main>

      <footer className="border-t border-[#1F242D] bg-[#090A0D]/95 py-4 text-center font-mono text-xs text-[#8B949E]">
        PixelTrace &bull; AI Media Forensics &bull; Four-Layer Verification (EXIF/C2PA + ELA + 2D FFT + Deep Vision Grad-CAM) &bull; Ephemeral RAM-Only Processing
      </footer>
    </div>
  );
}
