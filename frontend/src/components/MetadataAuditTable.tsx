"use client";

import { Camera, FileWarning, Sparkles, ShieldCheck, Info } from "lucide-react";
import type { MetadataEntry, MetadataReport } from "@/types/forensics";

interface MetadataAuditTableProps {
  metadata: MetadataReport;
}

// Strict semantic colors: Authentic (#10B981), Tampered/AI (#F43F5E), Editing/Stripped (#F97316)
const SIG_BADGE: Record<
  MetadataEntry["significance"],
  { label: string; classes: string }
> = {
  authentic_signal: {
    label: "Hardware / Auth Signal",
    classes: "border-[#10B981]/35 bg-[#10B981]/10 text-[#6EE7B7]",
  },
  editing_flag: {
    label: "Editing Footprint",
    classes: "border-[#F97316]/40 bg-[#F97316]/12 text-[#FDBA74]",
  },
  ai_signature: {
    label: "AI Generator Tag",
    classes: "border-[#F43F5E]/40 bg-[#F43F5E]/15 text-[#FDA4AF]",
  },
  neutral: {
    label: "Contextual / Neutral",
    classes: "border-[#1F242D] bg-[#090A0D] text-[#8B949E]",
  },
};

export function MetadataAuditTable({ metadata }: MetadataAuditTableProps) {
  return (
    <div className="space-y-4">
      {/* Top Provenance Badges */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#1F242D] bg-[#0D0F14] p-3.5">
          <div className="flex items-center gap-2 text-xs text-[#8B949E]">
            <Camera className="h-3.5 w-3.5 text-[#EAB308]" aria-hidden="true" />
            Camera Hardware
          </div>
          <p className="mt-1 truncate text-sm font-semibold text-[#F3F4F6]">
            {metadata.camera_make_model || "None / Stripped"}
          </p>
        </div>

        <div className="rounded-xl border border-[#1F242D] bg-[#0D0F14] p-3.5">
          <div className="flex items-center gap-2 text-xs text-[#8B949E]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
            C2PA Credentials
          </div>
          <p className="mt-1 text-sm font-semibold text-[#F3F4F6]">
            {metadata.has_c2pa_credentials ? "Header Marker (Unverified)" : "Not Embedded"}
          </p>
        </div>

        <div className="rounded-xl border border-[#1F242D] bg-[#0D0F14] p-3.5">
          <div className="flex items-center gap-2 text-xs text-[#8B949E]">
            <FileWarning className="h-3.5 w-3.5 text-[#F97316]" aria-hidden="true" />
            Editing Suite Tag
          </div>
          <p className="mt-1 truncate text-sm font-semibold text-[#F3F4F6]">
            {metadata.editing_software_detected || "None Detected"}
          </p>
        </div>

        <div className="rounded-xl border border-[#1F242D] bg-[#0D0F14] p-3.5">
          <div className="flex items-center gap-2 text-xs text-[#8B949E]">
            <Sparkles className="h-3.5 w-3.5 text-[#F43F5E]" aria-hidden="true" />
            AI Generator Metadata
          </div>
          <p className="mt-1 truncate text-sm font-semibold text-[#F3F4F6]">
            {metadata.ai_generator_detected || "None Detected"}
          </p>
        </div>
      </div>

      {/* Provenance Summary Banner */}
      <div className="flex items-start gap-2.5 rounded-xl border border-[#1F242D] bg-[#0D0F14] p-3.5 text-xs text-[#F3F4F6]/90">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#EAB308]" aria-hidden="true" />
        <p>{metadata.provenance_summary}</p>
      </div>

      {/* Accessible Responsive Container-Query Table */}
      <div
        tabIndex={0}
        role="region"
        aria-labelledby="metadata-audit-caption"
        className="forensic-table-wrapper forensic-scroller"
      >
        <table className="forensic-table">
          <caption id="metadata-audit-caption" className="sr-only">
            Layer 1 EXIF, XMP, PNG chunk, and C2PA provenance audit entries
          </caption>
          <thead>
            <tr>
              <th scope="col">Metadata Tag</th>
              <th scope="col">Extracted Value</th>
              <th scope="col">Category</th>
              <th scope="col">Forensic Signal</th>
            </tr>
          </thead>
          <tbody>
            {metadata.entries.map((entry, idx) => {
              const badge = SIG_BADGE[entry.significance];
              return (
                <tr key={`${entry.tag}-${idx}`}>
                  <th scope="row">{entry.tag}</th>
                  <td className="break-words font-mono text-xs text-[#F3F4F6]">
                    {entry.value}
                  </td>
                  <td className="capitalize text-[#8B949E]">{entry.category}</td>
                  <td>
                    <span
                      className={`inline-block rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium ${badge.classes}`}
                    >
                      {badge.label}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
