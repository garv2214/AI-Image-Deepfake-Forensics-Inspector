"use client";

import type { CSSProperties } from "react";
import {
  ShieldAlert,
  ShieldCheck,
  ScanSearch,
  HelpCircle,
  Clock,
  Download,
  FileJson,
  RotateCcw,
} from "lucide-react";
import type { AnalysisResponse } from "@/types/forensics";
import { downloadJsonDossier, downloadPdfDossier } from "@/lib/reportExport";
import { buildPlainEnglishReport } from "@/lib/plainEnglish";
import { useAnimatedNumber } from "@/lib/useAnimatedNumber";

interface VerdictBannerProps {
  report: AnalysisResponse;
  onReset: () => void;
}

// Strict semantic forensic status palette (never brand gold for pass/fail verdicts):
// Authentic -> Emerald #10B981 | Synthetic or Tampered -> Crimson #F43F5E | Inconclusive -> Signal Orange #F97316
const SEVERITY_THEME = {
  high: {
    border: "border-[#F43F5E]/45",
    bg: "bg-gradient-to-br from-[#F43F5E]/[0.12] via-[#111318] to-[#111318]",
    badge: "border-[#F43F5E]/45 bg-[#F43F5E]/15 text-[#FDA4AF]",
    glow: "shadow-[0_14px_45px_-18px_rgba(244,63,94,0.34)]",
    icon: ShieldAlert,
  },
  medium: {
    border: "border-[#F43F5E]/40",
    bg: "bg-gradient-to-br from-[#F43F5E]/[0.10] via-[#111318] to-[#111318]",
    badge: "border-[#F43F5E]/40 bg-[#F43F5E]/15 text-[#FDA4AF]",
    glow: "shadow-[0_14px_45px_-18px_rgba(244,63,94,0.28)]",
    icon: ScanSearch,
  },
  low: {
    border: "border-[#10B981]/45",
    bg: "bg-gradient-to-br from-[#10B981]/[0.11] via-[#111318] to-[#111318]",
    badge: "border-[#10B981]/45 bg-[#10B981]/15 text-[#6EE7B7]",
    glow: "shadow-[0_14px_45px_-18px_rgba(16,185,129,0.28)]",
    icon: ShieldCheck,
  },
  neutral: {
    border: "border-[#F97316]/45",
    bg: "bg-gradient-to-br from-[#F97316]/[0.11] via-[#111318] to-[#111318]",
    badge: "border-[#F97316]/45 bg-[#F97316]/15 text-[#FDBA74]",
    glow: "shadow-[0_14px_45px_-18px_rgba(249,115,22,0.26)]",
    icon: HelpCircle,
  },
};

function ConfidenceRing({
  value,
  label,
  sublabel,
  fillColor,
  size = 118,
}: {
  value: number;
  label: string;
  sublabel: string;
  fillColor: string;
  size?: number;
}) {
  const animated = useAnimatedNumber(Math.max(0, Math.min(100, value)), 750);
  const ringVars = {
    "--value": animated,
    "--ring-fill": fillColor,
    "--ring-size": `${size}px`,
  } as CSSProperties;

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="progress-ring-wrapper" style={ringVars}>
        <progress
          className="progress-ring"
          value={Math.round(animated)}
          max={100}
          aria-label={label}
          aria-valuetext={`${value.toFixed(1)} percent`}
        />
        <div className="progress-ring-content" aria-hidden="true">
          <span className="font-mono text-2xl font-bold text-[#F3F4F6]">
            {Math.round(animated)}%
          </span>
          <span className="text-[10px] font-semibold tracking-wider text-[#8B949E] uppercase">
            {label}
          </span>
        </div>
      </div>
      <span className="text-[11px] text-[#8B949E]">{sublabel}</span>
    </div>
  );
}

export function VerdictBanner({ report, onReset }: VerdictBannerProps) {
  const verdict = report.layer4_verdict;
  const plain = buildPlainEnglishReport(report);
  const theme = SEVERITY_THEME[verdict.severity];
  const Icon = theme.icon;

  return (
    <section
      aria-label="Image verification verdict"
      className={`animate-fade-up rounded-2xl border p-5 sm:p-6 ${theme.border} ${theme.bg} ${theme.glow}`}
    >
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Plain-English Headline + Forensic Status & Telemetry */}
        <div className="flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-xs font-bold tracking-wide uppercase ${theme.badge}`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {plain.headline}
            </span>
            <span className="rounded-md border border-[#1F242D] bg-[#090A0D]/80 px-2.5 py-1 font-mono text-[11px] text-[#F3F4F6]">
              {verdict.verdict_label}
            </span>
            <span className="inline-flex items-center gap-1 rounded-md border border-[#1F242D] bg-[#090A0D]/80 px-2.5 py-1 font-mono text-[11px] text-[#8B949E]">
              <Clock className="h-3.5 w-3.5 text-[#EAB308]" aria-hidden="true" />
              ~{report.total_latency_ms.toFixed(0)}ms
            </span>
          </div>

          <p className="max-w-3xl text-base font-medium leading-relaxed text-[#F3F4F6]">
            {plain.oneLineAnswer}
          </p>

          {/* Muted Telemetry Strip */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs text-[#8B949E]">
            <span>
              File: <strong className="text-[#F3F4F6]">{report.image_info.filename}</strong>
            </span>
            <span>
              Resolution:{" "}
              <strong className="text-[#F3F4F6]">
                {report.image_info.width}&times;{report.image_info.height} ({report.image_info.format})
              </strong>
            </span>
            <span>
              Size:{" "}
              <strong className="text-[#F3F4F6]">
                {(report.image_info.file_size_bytes / 1024).toFixed(1)} KB
              </strong>
            </span>
            <span>
              Case: <strong className="text-[#F3F4F6]">{report.analysis_id}</strong>
            </span>
          </div>
        </div>

        {/* Right: Dual Semantic Forensic Score Rings */}
        <div className="flex flex-wrap items-center justify-start gap-6 lg:justify-end">
          <ConfidenceRing
            value={verdict.full_frame_synthetic_score}
            label="AI Score"
            sublabel="Full-Image AI Chance"
            fillColor={
              verdict.full_frame_synthetic_score >= 62
                ? "#F43F5E"
                : verdict.full_frame_synthetic_score >= 42
                  ? "#F97316"
                  : "#10B981"
            }
          />
          <ConfidenceRing
            value={verdict.localized_tampering_score}
            label="Edit Score"
            sublabel="Cut-Paste / Retouch"
            fillColor={
              verdict.localized_tampering_score >= 60
                ? "#F43F5E"
                : verdict.localized_tampering_score >= 42
                  ? "#F97316"
                  : "#10B981"
            }
          />
        </div>
      </div>

      {/* Action Toolbar */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#1F242D] pt-4">
        <span className="font-mono text-xs text-[#8B949E]">
          {report.ephemeral_notice}
        </span>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => downloadPdfDossier(report)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#EAB308] px-3.5 py-2 text-xs font-bold text-[#090A0D] transition hover:scale-[1.02] hover:bg-[#F59E0B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export PDF Dossier
          </button>
          <button
            type="button"
            onClick={() => downloadJsonDossier(report)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#1F242D] bg-[#090A0D] px-3.5 py-2 text-xs font-semibold text-[#F3F4F6] transition hover:border-[#EAB308]/55 hover:text-[#EAB308] focus-visible:outline-2 focus-visible:outline-[#F59E0B]"
          >
            <FileJson className="h-3.5 w-3.5" aria-hidden="true" />
            JSON Report
          </button>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#1F242D] bg-transparent px-3.5 py-2 text-xs font-semibold text-[#8B949E] transition hover:border-[#8B949E]/50 hover:text-[#F3F4F6] focus-visible:outline-2 focus-visible:outline-[#F59E0B]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Inspect Another
          </button>
        </div>
      </div>
    </section>
  );
}
