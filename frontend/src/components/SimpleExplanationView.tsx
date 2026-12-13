"use client";

import { useState } from "react";
import type { CSSProperties } from "react";
import {
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Eye,
  Lightbulb,
  Sparkles,
  ScanEye,
  Waves,
  FileSearch,
  Cpu,
  SlidersHorizontal,
} from "lucide-react";
import type { AnalysisResponse } from "@/types/forensics";
import {
  buildPlainEnglishReport,
  type CheckOutcome,
  type PlainEnglishReason,
  type ProofDestination,
} from "@/lib/plainEnglish";
import { useAnimatedNumber } from "@/lib/useAnimatedNumber";

interface SimpleExplanationViewProps {
  report: AnalysisResponse;
  onJumpToProof: (dest: ProofDestination) => void;
}

// Strict semantic forensic status colors:
// flagged -> Crimson #F43F5E | warning/neutral -> Signal Orange #F97316 | pass -> Emerald #10B981
const OUTCOME_STYLE: Record<
  CheckOutcome,
  {
    badge: string;
    bar: string;
    border: string;
    icon: typeof CheckCircle2;
    iconClass: string;
  }
> = {
  flagged: {
    badge: "border-[#F43F5E]/40 bg-[#F43F5E]/15 text-[#FDA4AF]",
    bar: "bg-[#F43F5E]",
    border: "border-[#F43F5E]/30 hover:border-[#F43F5E]/55",
    icon: ShieldAlert,
    iconClass: "text-[#F43F5E]",
  },
  warning: {
    badge: "border-[#F97316]/40 bg-[#F97316]/15 text-[#FDBA74]",
    bar: "bg-[#F97316]",
    border: "border-[#F97316]/30 hover:border-[#F97316]/55",
    icon: AlertTriangle,
    iconClass: "text-[#F97316]",
  },
  pass: {
    badge: "border-[#10B981]/40 bg-[#10B981]/15 text-[#6EE7B7]",
    bar: "bg-[#10B981]",
    border: "border-[#10B981]/25 hover:border-[#10B981]/50",
    icon: CheckCircle2,
    iconClass: "text-[#10B981]",
  },
  neutral: {
    badge: "border-[#F97316]/35 bg-[#F97316]/10 text-[#FDBA74]",
    bar: "bg-[#F97316]/80",
    border: "border-[#1F242D] hover:border-[#F97316]/45",
    icon: HelpCircle,
    iconClass: "text-[#F97316]",
  },
};

const REASON_ICON: Record<PlainEnglishReason["id"], typeof Cpu> = {
  ai_vision: Cpu,
  edit_check: ScanEye,
  pixel_grid: Waves,
  file_history: FileSearch,
};

type QuickPreviewMode = "original" | "gradcam" | "ela";

export function SimpleExplanationView({
  report,
  onJumpToProof,
}: SimpleExplanationViewProps) {
  const plain = buildPlainEnglishReport(report);
  const animAi = useAnimatedNumber(plain.aiLikelihood, 750);
  const animReal = useAnimatedNumber(plain.realLikelihood, 750);
  const animEdit = useAnimatedNumber(plain.editLikelihood, 750);

  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState<QuickPreviewMode>(() =>
    report.layer4_verdict.verdict_code === "localized_manipulation_suspected"
      ? "ela"
      : "gradcam"
  );

  const previewSrc =
    previewMode === "original"
      ? report.original_image_b64
      : previewMode === "gradcam"
        ? report.layer3_deep_learning.gradcam_overlay_b64
        : report.layer2_ela.ela_heatmap_b64;

  const previewCaption =
    previewMode === "original"
      ? "Your original uploaded photo (kept strictly in temporary RAM)."
      : previewMode === "gradcam"
        ? `Bright red/yellow spots show where the AI detector focused hardest (${report.layer3_deep_learning.gradcam_peak_region}).`
        : "Glowing yellow/orange patches mark regions with mismatched save quality (possible cut-and-paste edits).";

  return (
    <div className="space-y-6">
      {/* Top Row: Plain-English Breakdown + Pure Obsidian Quick Proof Preview */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left 7 cols */}
        <div
          className="animate-fade-up flex flex-col justify-between rounded-2xl border border-[#1F242D] bg-[#0D0F14] p-5 lg:col-span-7"
          style={{ "--stagger-delay": "0ms" } as CSSProperties}
        >
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EAB308]/35 bg-[#EAB308]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-[#EAB308] uppercase">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                Plain-English Result
              </span>
              <span className="text-xs text-[#8B949E]">
                No forensics background required
              </span>
            </div>

            <div>
              <h3 className="text-xl font-bold tracking-tight text-[#F3F4F6] sm:text-2xl">
                {plain.headline}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#8B949E]">
                {plain.plainParagraph}
              </p>
            </div>

            {/* Animated AI (Crimson) vs Natural Photo (Emerald) Balance Meter */}
            <div className="rounded-xl border border-[#1F242D] bg-[#090A0D] p-4">
              <div className="mb-2 flex items-end justify-between gap-2">
                <div>
                  <span className="text-[11px] font-semibold tracking-wide text-[#F43F5E] uppercase">
                    AI-Generated Likelihood
                  </span>
                  <p className="font-mono text-2xl font-bold text-[#F3F4F6]">
                    {Math.round(animAi)}%
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-[11px] font-semibold tracking-wide text-[#10B981] uppercase">
                    Natural Camera Likelihood
                  </span>
                  <p className="font-mono text-2xl font-bold text-[#F3F4F6]">
                    {Math.round(animReal)}%
                  </p>
                </div>
              </div>

              <div
                className="relative flex h-3.5 w-full overflow-hidden rounded-full bg-[#1F242D]"
                role="meter"
                aria-label="AI generated likelihood vs natural photo likelihood"
                aria-valuenow={plain.aiLikelihood}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="h-full bg-[#F43F5E] transition-all duration-700 ease-out"
                  style={{ width: `${Math.max(2, animAi)}%` }}
                />
                <div
                  className="h-full bg-[#10B981] transition-all duration-700 ease-out"
                  style={{ width: `${Math.max(2, animReal)}%` }}
                />
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#1F242D] pt-3 text-xs">
                <span className="text-[#8B949E]">
                  Separate <strong className="text-[#F3F4F6]">Photo Edit / Cut-Paste</strong> check:
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 font-mono text-xs font-semibold ${
                    plain.editLikelihood >= 60
                      ? "border-[#F43F5E]/40 bg-[#F43F5E]/15 text-[#FDA4AF]"
                      : plain.editLikelihood >= 40
                        ? "border-[#F97316]/40 bg-[#F97316]/15 text-[#FDBA74]"
                        : "border-[#10B981]/35 bg-[#10B981]/10 text-[#6EE7B7]"
                  }`}
                >
                  {Math.round(animEdit)}% Localized Edit Signal
                </span>
              </div>
            </div>
          </div>

          {/* Certified On This Basis */}
          <div className="mt-4 rounded-xl border border-[#1F242D] bg-[#111318] p-3.5">
            <p className="font-mono text-[11px] font-semibold tracking-wider text-[#EAB308] uppercase">
              Certified On This Basis
            </p>
            <ul className="mt-2 space-y-1.5 text-xs text-[#F3F4F6]/90">
              {plain.basisHighlights.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#EAB308]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Right 5 cols: Pure Neutral Obsidian (#090A0D) Heatmap Quick Switcher */}
        <div
          className="animate-fade-up flex flex-col justify-between rounded-2xl border border-[#1F242D] bg-[#0D0F14] p-4 lg:col-span-5"
          style={{ "--stagger-delay": "90ms" } as CSSProperties}
        >
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F3F4F6]">
                <Eye className="h-4 w-4 text-[#EAB308]" aria-hidden="true" />
                Where PixelTrace Looked
              </div>
              <div className="inline-flex rounded-lg border border-[#1F242D] bg-[#090A0D] p-0.5 text-[11px]">
                {(
                  [
                    { id: "original", label: "Original" },
                    { id: "gradcam", label: "AI Map" },
                    { id: "ela", label: "Edit Map" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPreviewMode(opt.id)}
                    className={`cursor-pointer rounded-md px-2.5 py-1 font-semibold transition ${
                      previewMode === opt.id
                        ? "bg-[#EAB308] text-[#090A0D]"
                        : "text-[#8B949E] hover:text-[#F3F4F6]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="obsidian-viewport relative flex h-64 items-center justify-center overflow-hidden rounded-xl border border-[#1F242D] p-2">
              <img
                src={previewSrc}
                alt={`Preview: ${previewMode}`}
                className="max-h-full max-w-full rounded-lg object-contain transition-opacity duration-300"
              />
            </div>

            <p className="mt-3 text-xs leading-relaxed text-[#8B949E]">
              {previewCaption}
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              onJumpToProof({
                tab: "slider",
                overlay: previewMode === "ela" ? "ela_heat" : "gradcam",
              })
            }
            className="mt-4 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#EAB308]/45 bg-[#EAB308]/10 px-4 py-2.5 text-xs font-semibold text-[#EAB308] transition hover:bg-[#EAB308]/20 focus-visible:outline-2 focus-visible:outline-[#F59E0B]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            Compare Side-by-Side with Interactive Slider
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* 4 Interactive Evidence Cards */}
      <div className="space-y-3">
        <div>
          <h4 className="text-base font-bold text-[#F3F4F6]">
            Why did PixelTrace reach this verdict? (4 Independent Checks)
          </h4>
          <p className="text-xs text-[#8B949E]">
            Expand any check for a plain-English analogy + raw forensic readout, or jump straight to its visual map.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {plain.reasons.map((reason, idx) => {
            const st = OUTCOME_STYLE[reason.outcome];
            const OutcomeIcon = st.icon;
            const LayerIcon = REASON_ICON[reason.id];
            const isExpanded = expandedId === reason.id;

            return (
              <article
                key={reason.id}
                className={`animate-fade-up interactive-card flex flex-col justify-between rounded-2xl border bg-[#0D0F14] p-4 ${st.border}`}
                style={{ "--stagger-delay": `${140 + idx * 70}ms` } as CSSProperties}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#1F242D] bg-[#111318] text-[#EAB308]">
                        <LayerIcon className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div>
                        <h5 className="text-sm font-bold text-[#F3F4F6]">
                          {reason.title}
                        </h5>
                        <p className="text-xs text-[#8B949E]">{reason.subtitle}</p>
                      </div>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${st.badge}`}
                    >
                      <OutcomeIcon className={`h-3 w-3 ${st.iconClass}`} aria-hidden="true" />
                      {reason.outcomeLabel}
                    </span>
                  </div>

                  {/* Mini Score Bar */}
                  <div className="mt-3.5">
                    <div className="mb-1 flex items-center justify-between text-[11px]">
                      <span className="font-mono text-[#8B949E]">{reason.forensicName}</span>
                      <span className="font-mono font-semibold text-[#F3F4F6]">
                        {reason.scoreLabel}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1F242D]">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ease-out ${st.bar}`}
                        style={{ width: `${Math.max(5, Math.min(100, reason.scorePercent))}%` }}
                      />
                    </div>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-[#F3F4F6]/90">
                    {reason.simpleSummary}
                  </p>

                  {isExpanded && (
                    <div className="mt-3 space-y-2 rounded-xl border border-[#1F242D] bg-[#090A0D] p-3 text-xs">
                      <p className="text-[#F3F4F6]/90">
                        <strong className="text-[#EAB308]">In simple terms: </strong>
                        {reason.analogy}
                      </p>
                      <p className="border-t border-[#1F242D] pt-2 font-mono text-[11px] leading-relaxed text-[#8B949E]">
                        <strong className="text-[#F3F4F6]">Forensic readout: </strong>
                        {reason.technicalDetail}
                      </p>
                    </div>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#1F242D] pt-3">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : reason.id)}
                    aria-expanded={isExpanded}
                    className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#8B949E] transition hover:text-[#F3F4F6]"
                  >
                    {isExpanded ? (
                      <>
                        <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                        Hide details
                      </>
                    ) : (
                      <>
                        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                        How it works &amp; forensic details
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => onJumpToProof(reason.destination)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#1F242D] bg-[#111318] px-2.5 py-1 text-xs font-semibold text-[#EAB308] transition hover:border-[#EAB308]/55 hover:bg-[#EAB308]/10"
                  >
                    {reason.ctaLabel}
                    <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Bottom Practical Guidance Card */}
      <div
        className="animate-fade-up rounded-2xl border border-[#1F242D] bg-[#0D0F14] p-5"
        style={{ "--stagger-delay": "360ms" } as CSSProperties}
      >
        <div className="flex items-center gap-2 font-mono text-xs font-bold tracking-wider text-[#EAB308] uppercase">
          <Lightbulb className="h-4 w-4 text-[#EAB308]" aria-hidden="true" />
          What Should You Do Next?
        </div>
        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
          {plain.whatToDoNext.map((tip, idx) => (
            <div
              key={idx}
              className="flex items-start gap-2.5 rounded-xl border border-[#1F242D] bg-[#111318] p-3 text-xs leading-relaxed text-[#8B949E]"
            >
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#EAB308]/35 bg-[#EAB308]/10 font-mono text-[11px] font-bold text-[#EAB308]">
                {idx + 1}
              </span>
              <span className="text-[#F3F4F6]/90">{tip}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
