"use client";

import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { PixelTraceLogo } from "@/components/PixelTraceLogo";

interface PixelTraceIntroProps {
  onComplete: () => void;
}

/**
 * Full-viewport (100vw × 100vh) edge-to-edge Obsidian & Gold HUD opening sequence.
 * No boxed container — optical waveforms, blueprint grid, scan beam, and HUD reticles
 * span the entire screen before seamlessly dissolving into the PixelTrace workspace.
 */
export function PixelTraceIntro({ onComplete }: PixelTraceIntroProps) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) {
      onComplete();
      return;
    }

    const fadeTimer = window.setTimeout(() => setExiting(true), 1950);
    const doneTimer = window.setTimeout(() => onComplete(), 2500);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        setExiting(true);
        window.setTimeout(onComplete, 240);
      }
    };
    window.addEventListener("keydown", onKey);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
      window.removeEventListener("keydown", onKey);
    };
  }, [onComplete]);

  const handleSkip = () => {
    setExiting(true);
    window.setTimeout(onComplete, 240);
  };

  return (
    <div
      role="presentation"
      onClick={handleSkip}
      className={`fixed inset-0 z-50 flex h-screen w-screen cursor-pointer flex-col items-center justify-center overflow-hidden bg-[#090A0D] transition-all duration-500 ease-out ${
        exiting ? "pointer-events-none scale-[1.04] opacity-0" : "opacity-100"
      }`}
    >
      {/* Full-Viewport Architectural Blueprint Grid + Warm Optical Core Glow */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(circle at 50% 47%, rgba(234, 179, 8, 0.16) 0%, rgba(234, 179, 8, 0.04) 28%, transparent 62%), linear-gradient(to right, rgba(31, 36, 45, 0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(31, 36, 45, 0.45) 1px, transparent 1px)",
          backgroundSize: "100% 100%, 52px 52px, 52px 52px",
        }}
      />

      {/* Full-Screen Single Optical Scan Beam */}
      <div
        aria-hidden="true"
        className="animate-intro-full-scan pointer-events-none absolute right-0 left-0 h-[2px] bg-gradient-to-r from-transparent via-[#EAB308] to-transparent shadow-[0_0_24px_4px_rgba(234,179,8,0.45)]"
      />

      {/* Edge-to-Edge Sweeping Golden Optical Waveforms (Full Viewport Width) */}
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox="0 0 1600 900"
        preserveAspectRatio="none"
        fill="none"
        aria-hidden="true"
      >
        {/* Subtle full-screen axis crosshairs */}
        <line x1="0" y1="430" x2="1600" y2="430" stroke="#1F242D" strokeOpacity="0.65" strokeWidth="1" />
        <line x1="800" y1="0" x2="800" y2="900" stroke="#1F242D" strokeOpacity="0.65" strokeWidth="1" />

        {/* Converging golden harmonic curves */}
        <path
          d="M-40 240 C310 225, 530 410, 800 430 C1070 450, 1290 225, 1640 240"
          stroke="#EAB308"
          strokeOpacity="0.45"
          strokeWidth="1.4"
          className="animate-intro-wave"
          style={{ "--wave-delay": "0ms" } as CSSProperties}
        />
        <path
          d="M-40 620 C310 635, 530 450, 800 430 C1070 410, 1290 635, 1640 620"
          stroke="#EAB308"
          strokeOpacity="0.38"
          strokeWidth="1.3"
          className="animate-intro-wave"
          style={{ "--wave-delay": "90ms" } as CSSProperties}
        />
        <path
          d="M-40 355 C340 340, 560 430, 800 430 C1040 430, 1260 340, 1640 355"
          stroke="#F59E0B"
          strokeOpacity="0.24"
          strokeWidth="1"
          className="animate-intro-wave"
          style={{ "--wave-delay": "160ms" } as CSSProperties}
        />
        <path
          d="M-40 505 C340 520, 560 430, 800 430 C1040 430, 1260 520, 1640 505"
          stroke="#F59E0B"
          strokeOpacity="0.2"
          strokeWidth="1"
          className="animate-intro-wave"
          style={{ "--wave-delay": "220ms" } as CSSProperties}
        />
        {/* Golden micro-telemetry nodes distributed across full viewport */}
        <circle cx="230" cy="260" r="3.2" fill="#FACC15" fillOpacity="0.85" />
        <circle cx="470" cy="378" r="2.2" fill="#EAB308" fillOpacity="0.7" />
        <circle cx="320" cy="615" r="2.5" fill="#EAB308" fillOpacity="0.65" />
        <circle cx="1350" cy="612" r="3.2" fill="#FACC15" fillOpacity="0.85" />
        <circle cx="1160" cy="340" r="2.2" fill="#EAB308" fillOpacity="0.7" />
        <circle cx="1290" cy="258" r="2.5" fill="#EAB308" fillOpacity="0.6" />
      </svg>

      {/* Expanding Concentric Optical Pulse Ripples */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div
          className="animate-intro-ripple h-48 w-48 rounded-full border border-[#EAB308]/40"
          style={{ "--ripple-delay": "180ms" } as CSSProperties}
        />
        <div
          className="animate-intro-ripple absolute h-48 w-48 rounded-full border border-[#EAB308]/25"
          style={{ "--ripple-delay": "520ms" } as CSSProperties}
        />
      </div>

      {/* Viewport-Edge Outer Corner Reticles (pinned to screen corners, NOT a boxed card) */}
      <div className="animate-intro-bracket pointer-events-none absolute top-6 left-6 h-7 w-7 border-t-2 border-l-2 border-[#EAB308]/55 sm:top-8 sm:left-8" />
      <div className="animate-intro-bracket pointer-events-none absolute top-6 right-6 h-7 w-7 border-t-2 border-r-2 border-[#EAB308]/55 sm:top-8 sm:right-8" />
      <div className="animate-intro-bracket pointer-events-none absolute bottom-6 left-6 h-7 w-7 border-b-2 border-l-2 border-[#EAB308]/55 sm:bottom-8 sm:left-8" />
      <div className="animate-intro-bracket pointer-events-none absolute right-6 bottom-6 h-7 w-7 border-r-2 border-b-2 border-[#EAB308]/55 sm:right-8 sm:bottom-8" />

      {/* Top Edge Viewport HUD Telemetry */}
      <div className="pointer-events-none absolute top-7 right-16 left-16 flex items-center justify-between font-mono text-[10px] tracking-[0.22em] text-[#8B949E]/80 uppercase sm:top-9 sm:right-20 sm:left-20 sm:text-[11px]">
        <span>SYS // PIXELTRACE</span>
        <span className="hidden sm:inline">EXIF &bull; ELA &bull; 2D FFT &bull; GRAD-CAM</span>
      </div>

      {/* Unboxed Centerpiece Brand Reveal directly on Full Canvas */}
      <div className="relative z-10 flex flex-col items-center px-6 text-center">
        <p
          className="animate-intro-text mb-7 font-mono text-xs font-medium tracking-[0.42em] text-[#8B949E] uppercase sm:text-sm"
          style={{ "--text-delay": "140ms", "--target-tracking": "0.42em" } as CSSProperties}
        >
          Four-Layer Media Verification
        </p>

        <div className="animate-intro-star relative mb-6 flex items-center justify-center">
          <PixelTraceLogo size={172} animated showOuterRings />
        </div>

        <h1
          className="animate-intro-text text-5xl font-bold tracking-tight text-[#F3F4F6] sm:text-7xl"
          style={{ "--text-delay": "360ms", "--target-tracking": "-0.025em" } as CSSProperties}
        >
          PixelTrace
        </h1>

        <p
          className="animate-intro-text mt-3 font-mono text-xs tracking-[0.38em] text-[#8B949E] uppercase sm:text-sm"
          style={{ "--text-delay": "500ms", "--target-tracking": "0.38em" } as CSSProperties}
        >
          AI Media Forensics
        </p>
      </div>

      {/* Bottom Edge Viewport Telemetry & Full-Width Golden Progress Sweep */}
      <div className="pointer-events-none absolute right-16 bottom-7 left-16 flex items-center justify-between font-mono text-[11px] text-[#8B949E] sm:right-20 sm:bottom-9 sm:left-20">
        <span>Every pixel verified in ~180ms.</span>
        <span className="text-[#EAB308]/85">Click anywhere to skip</span>
      </div>

      <div className="pointer-events-none absolute right-0 bottom-0 left-0 h-[2px] bg-[#1F242D]">
        <div className="animate-intro-progress h-full w-full bg-gradient-to-r from-[#EAB308] via-[#FEF08A] to-[#F59E0B]" />
      </div>
    </div>
  );
}
