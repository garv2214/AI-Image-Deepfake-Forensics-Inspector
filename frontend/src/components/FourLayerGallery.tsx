"use client";

import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { Maximize2, X } from "lucide-react";
import type { AnalysisResponse } from "@/types/forensics";

interface FourLayerGalleryProps {
  report: AnalysisResponse;
}

interface GalleryCard {
  badge: string;
  title: string;
  plainNote: string;
  metric: string;
  src: string;
  caption: string;
}

export function FourLayerGallery({ report }: FourLayerGalleryProps) {
  const [zoomed, setZoomed] = useState<GalleryCard | null>(null);

  useEffect(() => {
    if (!zoomed) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoomed(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoomed]);

  const cards: GalleryCard[] = [
    {
      badge: "INPUT",
      title: "Original Photo",
      plainNote: "Your reference image held only in temporary memory.",
      metric: `${report.image_info.width}×${report.image_info.height} ${report.image_info.format}`,
      src: report.original_image_b64,
      caption: "EXIF-oriented reference frame held strictly in RAM for visual auditing.",
    },
    {
      badge: "LAYER 03 • AI FOCUS",
      title: "AI Visual Heatmap (Grad-CAM)",
      plainNote: "Warm red/yellow spots show what convinced the AI detector most.",
      metric: `${(report.layer3_deep_learning.synthetic_probability * 100).toFixed(1)}% AI • ${report.layer3_deep_learning.latency_ms}ms`,
      src: report.layer3_deep_learning.gradcam_overlay_b64,
      caption: report.layer3_deep_learning.interpretation,
    },
    {
      badge: "LAYER 02A • EDIT CHECK",
      title: "Cut-and-Paste Heatmap (ELA)",
      plainNote: "Sharply brighter patches can indicate pasted or Photoshopped objects.",
      metric: `Peak ${report.layer2_ela.hotspot_z_score}σ • Gain ${report.layer2_ela.amplification_factor}×`,
      src: report.layer2_ela.ela_heatmap_b64,
      caption: report.layer2_ela.interpretation,
    },
    {
      badge: "LAYER 02B • HIDDEN GRID",
      title: "Frequency Pattern Map (2D FFT)",
      plainNote: "Symmetric bright dots away from the center expose AI upscaling grids.",
      metric: `Grid Peak ${report.layer2_fft.periodic_peak_score.toFixed(2)} • Slope ${report.layer2_fft.spectral_slope.toFixed(2)}`,
      src: report.layer2_fft.fft_spectrum_b64,
      caption: report.layer2_fft.interpretation,
    },
  ];

  return (
    <>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {cards.map((card, idx) => (
          <article
            key={card.title}
            style={{ "--stagger-delay": `${idx * 65}ms` } as CSSProperties}
            className="animate-fade-up interactive-card flex flex-col overflow-hidden rounded-2xl border border-[#1F242D] bg-[#0D0F14] hover:border-[#EAB308]/45"
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#1F242D] px-4 py-2.5">
              <div>
                <span className="font-mono text-[10px] font-semibold tracking-wider text-[#EAB308] uppercase">
                  {card.badge}
                </span>
                <h4 className="text-sm font-semibold text-[#F3F4F6]">{card.title}</h4>
              </div>
              <span className="rounded-md border border-[#1F242D] bg-[#090A0D] px-2 py-0.5 font-mono text-[11px] text-[#8B949E]">
                {card.metric}
              </span>
            </div>

            {/* Pure neutral obsidian (#090A0D) viewport */}
            <button
              type="button"
              onClick={() => setZoomed(card)}
              className="obsidian-viewport group relative flex h-64 w-full cursor-zoom-in items-center justify-center p-2 focus-visible:outline-2 focus-visible:outline-[#F59E0B]"
              aria-label={`Zoom into ${card.title}`}
            >
              <img
                src={card.src}
                alt={card.title}
                className="max-h-full max-w-full rounded-lg object-contain transition-transform duration-300 group-hover:scale-[1.03]"
              />
              <span className="pointer-events-none absolute right-3 bottom-3 inline-flex items-center gap-1 rounded-lg border border-[#EAB308]/40 bg-[#090A0D]/90 px-2 py-1 text-[11px] font-medium text-[#EAB308] opacity-0 transition group-hover:opacity-100">
                <Maximize2 className="h-3 w-3" aria-hidden="true" />
                Enlarge
              </span>
            </button>

            <div className="space-y-1.5 border-t border-[#1F242D] bg-[#111318] px-4 py-3 text-xs leading-relaxed">
              <p className="font-medium text-[#F3F4F6]">{card.plainNote}</p>
              <p className="text-[11px] text-[#8B949E]">{card.caption}</p>
            </div>
          </article>
        ))}
      </div>

      {/* Pure Obsidian Zoom Lightbox */}
      {zoomed && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={zoomed.title}
          onClick={() => setZoomed(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#090A0D]/92 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-fade-up max-h-[92vh] w-full max-w-4xl overflow-hidden rounded-2xl border border-[#1F242D] bg-[#111318] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#1F242D] px-5 py-3.5">
              <div>
                <span className="font-mono text-[10px] font-semibold tracking-wider text-[#EAB308] uppercase">
                  {zoomed.badge} &bull; {zoomed.metric}
                </span>
                <h4 className="text-base font-bold text-[#F3F4F6]">{zoomed.title}</h4>
              </div>
              <button
                type="button"
                onClick={() => setZoomed(null)}
                aria-label="Close zoomed preview"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#1F242D] bg-[#090A0D] text-[#8B949E] transition hover:border-[#EAB308] hover:text-[#F3F4F6]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="obsidian-viewport flex max-h-[65vh] items-center justify-center p-4">
              <img
                src={zoomed.src}
                alt={zoomed.title}
                className="max-h-[60vh] max-w-full rounded-lg object-contain"
              />
            </div>

            <div className="space-y-1 border-t border-[#1F242D] px-5 py-3.5 text-xs">
              <p className="font-medium text-[#F3F4F6]">{zoomed.plainNote}</p>
              <p className="text-[#8B949E]">{zoomed.caption}</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
