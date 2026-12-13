"use client";

import { Cpu, WifiOff } from "lucide-react";
import type { HealthResponse } from "@/types/forensics";
import { PixelTraceLogo } from "@/components/PixelTraceLogo";

interface HeaderProps {
  health: HealthResponse | null;
  apiError: string | null;
  onLogoClick?: () => void;
}

export function Header({ health, apiError, onLogoClick }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#1F242D] bg-[#090A0D]/88 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={onLogoClick}
          className="group flex cursor-pointer items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F59E0B]"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#1F242D] bg-[#111318] transition-colors group-hover:border-[#EAB308]/50">
            <PixelTraceLogo size={40} animated showOuterRings />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <span className="text-lg font-bold tracking-tight text-[#F3F4F6] sm:text-xl">
                PixelTrace
              </span>
              <span className="hidden rounded-full border border-[#EAB308]/35 bg-[#EAB308]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-[0.16em] text-[#EAB308] uppercase sm:inline-block">
                AI Media Forensics
              </span>
            </div>
            <p className="text-xs text-[#8B949E]">
              Four-Layer Media Forensics &mdash; Visual Evidence in Milliseconds
            </p>
          </div>
        </button>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {health ? (
            <>
              <span className="inline-flex items-center gap-2 rounded-full border border-[#10B981]/35 bg-[#10B981]/10 px-3 py-1 font-mono text-[#10B981]">
                <span className="relative flex h-2 w-2" aria-hidden="true">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#10B981] opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#10B981]" />
                </span>
                Engine Online
              </span>
              <span
                className="inline-flex items-center gap-1.5 rounded-full border border-[#1F242D] bg-[#111318] px-2.5 py-1 font-mono text-[#8B949E]"
                title={`Active vision backbone: ${health.model_id}`}
              >
                <Cpu className="h-3.5 w-3.5 text-[#EAB308]" aria-hidden="true" />
                <span className="text-[#F3F4F6]">{health.device.toUpperCase()}</span>
                &bull;
                <span className="max-w-[165px] truncate">{health.model_id}</span>
              </span>
              {health.offline_ready && (
                <span className="hidden items-center gap-1.5 rounded-full border border-[#1F242D] bg-[#111318] px-2.5 py-1 font-mono text-[#8B949E] md:inline-flex">
                  <WifiOff className="h-3.5 w-3.5 text-[#10B981]" aria-hidden="true" />
                  RAM-Only
                </span>
              )}
            </>
          ) : (
            <span className="inline-flex items-center gap-2 rounded-full border border-[#F97316]/40 bg-[#F97316]/10 px-3 py-1 font-mono text-[#F97316]">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#F97316]" aria-hidden="true" />
              {apiError ? "Engine Offline" : "Initializing Optics..."}
            </span>
          )}
        </div>
      </div>
    </header>
  );
}
