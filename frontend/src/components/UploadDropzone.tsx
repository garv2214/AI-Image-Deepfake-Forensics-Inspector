"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import {
  UploadCloud,
  FileImage,
  Lock,
  AlertTriangle,
  FlaskConical,
  CheckCircle2,
  Loader2,
  ClipboardPaste,
  ArrowRight,
} from "lucide-react";
import type { DemoSampleItem } from "@/types/forensics";

interface UploadDropzoneProps {
  onFileSelected: (file: File) => void;
  onSampleSelected: (sampleId: string) => void;
  samples: DemoSampleItem[];
  isLoading: boolean;
  previewUrl: string | null;
  scanningLabel: string | null;
  error: string | null;
}

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 10 * 1024 * 1024;

const SCAN_STEPS = [
  {
    title: "Checking camera & file history",
    sub: "Looking for camera tags, Photoshop edits, or AI labels",
  },
  {
    title: "Scanning for cut-and-paste edits",
    sub: "Comparing save quality across native 8×8 blocks (ELA)",
  },
  {
    title: "Checking hidden pixel patterns",
    sub: "Looking for repeating AI generator grids (2D FFT)",
  },
  {
    title: "Running AI visual detector & focus map",
    sub: "Highlighting the exact spots behind the verdict (Grad-CAM)",
  },
];

// Dedicated semantic status colors: Emerald (Authentic), Crimson (AI/Tampered), Signal Orange (Compressed/Inconclusive)
const CATEGORY_STYLES: Record<
  DemoSampleItem["category"],
  { label: string; badgeClass: string }
> = {
  authentic: {
    label: "Real Photo",
    badgeClass: "border-[#10B981]/35 bg-[#10B981]/10 text-[#10B981]",
  },
  spliced: {
    label: "Tampered / Edited",
    badgeClass: "border-[#F43F5E]/35 bg-[#F43F5E]/10 text-[#F43F5E]",
  },
  ai_generated: {
    label: "AI-Generated",
    badgeClass: "border-[#F43F5E]/40 bg-[#F43F5E]/15 text-[#FB7185]",
  },
  edge_case: {
    label: "Compressed Chat",
    badgeClass: "border-[#F97316]/35 bg-[#F97316]/10 text-[#F97316]",
  },
};

export function UploadDropzone({
  onFileSelected,
  onSampleSelected,
  samples,
  isLoading,
  previewUrl,
  scanningLabel,
  error,
}: UploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [clientError, setClientError] = useState<string | null>(null);
  const [activeScanStep, setActiveScanStep] = useState(0);

  useEffect(() => {
    if (!isLoading) {
      setActiveScanStep(0);
      return;
    }
    setActiveScanStep(0);
    const timers = [
      window.setTimeout(() => setActiveScanStep(1), 320),
      window.setTimeout(() => setActiveScanStep(2), 700),
      window.setTimeout(() => setActiveScanStep(3), 1100),
    ];
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [isLoading]);

  const validateAndDispatch = (file: File | undefined) => {
    if (!file) return;
    setClientError(null);

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setClientError(
        `Unsupported file type (${file.type || "unknown"}). Please upload a JPG, PNG, or WebP image.`
      );
      return;
    }
    if (file.size > MAX_BYTES) {
      setClientError(
        `File is ${(file.size / (1024 * 1024)).toFixed(2)} MB. Maximum supported size is 10 MB.`
      );
      return;
    }
    onFileSelected(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    if (isLoading) return;
    validateAndDispatch(e.dataTransfer.files?.[0]);
  };

  const activeError = clientError || error;

  return (
    <section className="space-y-6" aria-label="Image upload and example photos">
      {/* Main Interactive Drag & Drop / Live Golden Reticle Scanning Stage */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!isLoading) setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        className={`relative overflow-hidden rounded-3xl border p-6 transition-all duration-300 sm:p-8 ${
          isLoading
            ? "border-[#EAB308]/55 bg-[#111318] shadow-[0_0_52px_rgba(234,179,8,0.14)]"
            : dragActive
              ? "scale-[1.008] border-dashed border-[#EAB308] bg-[#EAB308]/[0.07] shadow-[0_0_45px_rgba(234,179,8,0.2)]"
              : "border-dashed border-[#1F242D] bg-[#111318]/92 hover:border-[#EAB308]/45 hover:bg-[#14171F]"
        }`}
      >
        {/* Subtle HUD Corner Brackets */}
        <div className="pointer-events-none absolute top-3.5 left-3.5 h-4 w-4 border-t border-l border-[#EAB308]/35" />
        <div className="pointer-events-none absolute top-3.5 right-3.5 h-4 w-4 border-t border-r border-[#EAB308]/35" />
        <div className="pointer-events-none absolute bottom-3.5 left-3.5 h-4 w-4 border-b border-l border-[#EAB308]/35" />
        <div className="pointer-events-none absolute right-3.5 bottom-3.5 h-4 w-4 border-r border-b border-[#EAB308]/35" />

        <input
          ref={inputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          className="sr-only"
          id="forensic-file-input"
          disabled={isLoading}
          onChange={(e) => {
            validateAndDispatch(e.target.files?.[0]);
            e.target.value = "";
          }}
        />

        {isLoading ? (
          /* Animated Live Scanning Stage on Pure Neutral Obsidian Viewport */
          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
            <div className="flex flex-col items-center lg:col-span-5">
              <div className="obsidian-viewport relative flex h-56 w-full max-w-sm items-center justify-center overflow-hidden rounded-2xl border border-[#EAB308]/45 p-2 shadow-[0_0_32px_rgba(234,179,8,0.16)]">
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt="Image currently being scanned"
                    className="max-h-full max-w-full rounded-lg object-contain opacity-90"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2 text-[#EAB308]">
                    <Loader2 className="h-8 w-8 animate-spin" aria-hidden="true" />
                    <span className="font-mono text-xs">Loading image...</span>
                  </div>
                )}
                {/* Sweeping gold laser beam */}
                <div className="animate-scan-beam pointer-events-none" aria-hidden="true" />
                {/* Golden reticle corners */}
                <div className="pointer-events-none absolute top-2 left-2 h-4 w-4 border-t-2 border-l-2 border-[#EAB308]" />
                <div className="pointer-events-none absolute top-2 right-2 h-4 w-4 border-t-2 border-r-2 border-[#EAB308]" />
                <div className="pointer-events-none absolute bottom-2 left-2 h-4 w-4 border-b-2 border-l-2 border-[#EAB308]" />
                <div className="pointer-events-none absolute right-2 bottom-2 h-4 w-4 border-r-2 border-b-2 border-[#EAB308]" />
              </div>
              {scanningLabel && (
                <p className="mt-2.5 max-w-sm truncate font-mono text-xs text-[#EAB308]">
                  Scanning: {scanningLabel}
                </p>
              )}
            </div>

            {/* Right: 4-step live checklist */}
            <div className="space-y-4 lg:col-span-7">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EAB308]/40 bg-[#EAB308]/12 px-3 py-1 font-mono text-[11px] font-semibold tracking-wider text-[#EAB308] uppercase">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  PixelTrace Optics Active
                </span>
                <h2 className="mt-2 text-xl font-bold text-[#F3F4F6]">
                  Verifying if this image is AI-generated, edited, or real...
                </h2>
                <p className="mt-1 text-xs text-[#8B949E]">
                  Running 4 independent layers in parallel so we can explain the result clearly.
                </p>
              </div>

              <div className="space-y-2.5">
                {SCAN_STEPS.map((step, idx) => {
                  const done = idx < activeScanStep;
                  const active = idx === activeScanStep;
                  return (
                    <div
                      key={step.title}
                      className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 transition-all duration-300 ${
                        active
                          ? "border-[#EAB308]/55 bg-[#EAB308]/10"
                          : done
                            ? "border-[#10B981]/35 bg-[#10B981]/10"
                            : "border-[#1F242D] bg-[#090A0D]/70 opacity-60"
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" aria-hidden="true" />
                      ) : active ? (
                        <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#EAB308]" aria-hidden="true" />
                      ) : (
                        <span className="h-4 w-4 shrink-0 rounded-full border border-[#2D3442]" aria-hidden="true" />
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#F3F4F6]">{step.title}</p>
                        <p className="text-[11px] text-[#8B949E]">{step.sub}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          /* Idle Upload Call-to-Action */
          <div className="flex flex-col items-center justify-center py-3 text-center">
            <div className="animate-float mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#EAB308]/35 bg-[#EAB308]/10 text-[#EAB308] shadow-[0_0_32px_rgba(234,179,8,0.16)]">
              <UploadCloud className="h-8 w-8" aria-hidden="true" />
            </div>

            <h2 className="text-xl font-bold tracking-tight text-[#F3F4F6] sm:text-2xl">
              {dragActive ? "Release to verify this image" : "Drop any photo to verify with PixelTrace"}
            </h2>
            <p className="mt-2 max-w-xl text-sm text-[#8B949E]">
              Upload a JPG, PNG, or WebP image (up to 10 MB). Get a clear AI likelihood score,
              plain-English reasons, and interactive forensic heatmaps in milliseconds.
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                disabled={isLoading}
                onClick={() => inputRef.current?.click()}
                className="animate-shimmer relative inline-flex cursor-pointer items-center gap-2 overflow-hidden rounded-xl bg-[#EAB308] px-6 py-3 text-sm font-bold text-[#090A0D] shadow-[0_10px_28px_-8px_rgba(234,179,8,0.55)] transition hover:scale-[1.02] hover:bg-[#F59E0B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <FileImage className="h-4 w-4" aria-hidden="true" />
                Select Image File
              </button>

              <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#1F242D] bg-[#090A0D]/80 px-3.5 py-2.5 text-xs text-[#8B949E]">
                <ClipboardPaste className="h-3.5 w-3.5 text-[#EAB308]" aria-hidden="true" />
                Or paste with{" "}
                <kbd className="rounded border border-[#1F242D] bg-[#161A22] px-1.5 py-0.5 font-mono text-[10px] text-[#F3F4F6]">
                  Ctrl/⌘+V
                </kbd>
              </span>

              <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#10B981]/25 bg-[#10B981]/[0.06] px-3.5 py-2.5 text-xs text-[#8B949E]">
                <Lock className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
                Zero disk storage
              </span>
            </div>
          </div>
        )}

        {activeError && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#F43F5E]/40 bg-[#F43F5E]/10 px-4 py-3 text-left text-sm text-[#FDA4AF]"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#F43F5E]" aria-hidden="true" />
            <span>{activeError}</span>
          </div>
        )}
      </div>

      {/* Curated Live-Demo Case Studies Tray */}
      {samples.length > 0 && (
        <div className="rounded-2xl border border-[#1F242D] bg-[#111318]/90 p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FlaskConical className="h-4 w-4 text-[#EAB308]" aria-hidden="true" />
              <h3 className="text-sm font-bold tracking-wide text-[#F3F4F6]">
                No image handy? Test a built-in case study
              </h3>
            </div>
            <span className="font-mono text-xs text-[#8B949E]">
              Click any sample to run live 4-layer verification
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {samples.map((sample, idx) => {
              const style = CATEGORY_STYLES[sample.category];
              return (
                <button
                  key={sample.id}
                  type="button"
                  disabled={isLoading}
                  onClick={() => {
                    setClientError(null);
                    onSampleSelected(sample.id);
                  }}
                  style={{ "--stagger-delay": `${idx * 45}ms` } as CSSProperties}
                  className="animate-fade-up interactive-card group flex cursor-pointer items-start gap-3 rounded-xl border border-[#1F242D] bg-[#090A0D]/75 p-3 text-left hover:border-[#EAB308]/50 hover:bg-[#14171F] focus-visible:outline-2 focus-visible:outline-[#F59E0B] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <div className="obsidian-viewport relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-[#1F242D]">
                    <img
                      src={sample.thumbnail_b64}
                      alt={sample.title}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-block rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${style.badgeClass}`}
                      >
                        {style.label}
                      </span>
                      <ArrowRight
                        className="h-3.5 w-3.5 text-[#8B949E]/50 transition-all group-hover:translate-x-0.5 group-hover:text-[#EAB308]"
                        aria-hidden="true"
                      />
                    </div>
                    <p className="mt-1 truncate text-sm font-semibold text-[#F3F4F6]">
                      {sample.title}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-xs text-[#8B949E]">
                      {sample.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
