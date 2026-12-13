"use client";

import { AlertCircle, CheckCircle2, ShieldAlert, Scale, Clock } from "lucide-react";
import type { AnalysisResponse, ChannelContribution } from "@/types/forensics";

interface SignalFusionPanelProps {
  report: AnalysisResponse;
}

// Strict semantic forensic status palette:
// alert -> Crimson #F43F5E | caution/neutral -> Signal Orange #F97316 | clean -> Emerald #10B981
const STATUS_STYLE: Record<
  ChannelContribution["status"],
  { bar: string; badge: string; label: string }
> = {
  alert: {
    bar: "bg-[#F43F5E]",
    badge: "border-[#F43F5E]/40 bg-[#F43F5E]/15 text-[#FDA4AF]",
    label: "Anomaly Flagged",
  },
  caution: {
    bar: "bg-[#F97316]",
    badge: "border-[#F97316]/40 bg-[#F97316]/15 text-[#FDBA74]",
    label: "Moderate Signal",
  },
  clean: {
    bar: "bg-[#10B981]",
    badge: "border-[#10B981]/40 bg-[#10B981]/15 text-[#6EE7B7]",
    label: "Clean / Nominal",
  },
  neutral: {
    bar: "bg-[#F97316]/75",
    badge: "border-[#F97316]/35 bg-[#F97316]/10 text-[#FDBA74]",
    label: "Stripped / Neutral",
  },
};

export function SignalFusionPanel({ report }: SignalFusionPanelProps) {
  const { layer4_verdict: verdict } = report;

  const timings = [
    { label: "Layer 1: Metadata", ms: report.layer1_metadata.latency_ms },
    { label: "Layer 2A: ELA", ms: report.layer2_ela.latency_ms },
    { label: "Layer 2B: 2D FFT", ms: report.layer2_fft.latency_ms },
    { label: "Layer 3: Deep Vision + Grad-CAM", ms: report.layer3_deep_learning.latency_ms },
  ];

  return (
    <div className="space-y-5">
      {/* Weighted Channel Contribution Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {verdict.channel_breakdown.map((ch) => {
          const st = STATUS_STYLE[ch.status];
          return (
            <div
              key={ch.channel}
              className="rounded-2xl border border-[#1F242D] bg-[#0D0F14] p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-[10px] font-semibold tracking-wider text-[#EAB308] uppercase">
                    {ch.layer} &bull;{" "}
                    {ch.weight > 0 ? `Axis 1 Weight ${ch.weight}%` : "Axis 2 Primary Driver"}
                  </span>
                  <h4 className="mt-0.5 text-sm font-semibold text-[#F3F4F6]">
                    {ch.channel}
                  </h4>
                  <p className="text-xs text-[#8B949E]">{ch.role}</p>
                </div>
                <span
                  className={`shrink-0 rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium ${st.badge}`}
                >
                  {st.label}
                </span>
              </div>

              <div className="mt-3">
                <div className="mb-1 flex justify-between font-mono text-xs">
                  <span className="text-[#8B949E]">Channel Signal Score</span>
                  <span className="font-semibold text-[#F3F4F6]">
                    {ch.raw_score.toFixed(1)}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[#1F242D]">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${st.bar}`}
                    style={{ width: `${Math.max(4, Math.min(100, ch.raw_score))}%` }}
                  />
                </div>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-[#8B949E]">
                {ch.finding}
              </p>
            </div>
          );
        })}
      </div>

      {/* Parallel Execution Telemetry */}
      <div className="rounded-2xl border border-[#1F242D] bg-[#0D0F14] p-4">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-[#EAB308]" aria-hidden="true" />
            <h4 className="text-xs font-semibold tracking-wide text-[#F3F4F6] uppercase">
              Parallel Pipeline Latency Breakdown
            </h4>
          </div>
          <span className="font-mono text-xs text-[#EAB308]">
            Wall-Clock Total: ~{report.total_latency_ms.toFixed(0)}ms
          </span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {timings.map((t) => (
            <div key={t.label} className="rounded-xl border border-[#1F242D] bg-[#090A0D] p-3">
              <p className="text-[11px] text-[#8B949E]">{t.label}</p>
              <p className="mt-1 font-mono text-sm font-semibold text-[#F3F4F6]">
                {t.ms.toFixed(1)} ms
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Key Findings + Honest Engineering Limitations */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#1F242D] bg-[#0D0F14] p-4">
          <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold tracking-wide text-[#F3F4F6] uppercase">
            <CheckCircle2 className="h-4 w-4 text-[#10B981]" aria-hidden="true" />
            Auditable Key Findings
          </div>
          <ul className="space-y-2 text-xs leading-relaxed text-[#F3F4F6]/90">
            {verdict.key_findings.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#EAB308]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-[#F97316]/30 bg-[#F97316]/[0.06] p-4">
          <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold tracking-wide text-[#FDBA74] uppercase">
            <Scale className="h-4 w-4 text-[#F97316]" aria-hidden="true" />
            Known Forensic Boundaries &amp; Limitations
          </div>
          <p className="text-xs leading-relaxed text-[#F3F4F6]/90">
            {verdict.limitations_note}
          </p>
          <ul className="mt-3 space-y-1.5 text-xs text-[#8B949E]">
            <li className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F97316]" aria-hidden="true" />
              <span>
                <strong className="text-[#F3F4F6]">Social Media Re-Compression:</strong> Repeated WhatsApp/Instagram encoding strips EXIF and attenuates ELA &amp; FFT artifacts.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F97316]" aria-hidden="true" />
              <span>
                <strong className="text-[#F3F4F6]">Cross-Generator Generalization:</strong> Unseen generative architectures require periodic model fine-tuning.
              </span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
