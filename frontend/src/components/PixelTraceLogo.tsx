"use client";

import { useId } from "react";

interface PixelTraceLogoProps {
  size?: number;
  animated?: boolean;
  showOuterRings?: boolean;
  className?: string;
}

/**
 * PixelTrace brand mark — luminous 4-pointed golden reticle star with obsidian
 * center aperture, concentric solid & dashed optical HUD rings, and axis ticks.
 */
export function PixelTraceLogo({
  size = 42,
  animated = true,
  showOuterRings = true,
  className = "",
}: PixelTraceLogoProps) {
  const uid = useId().replace(/:/g, "");
  const gradId = `pt-star-grad-${uid}`;
  const haloId = `pt-halo-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <radialGradient id={haloId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#EAB308" stopOpacity="0.34" />
          <stop offset="55%" stopColor="#EAB308" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#EAB308" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={gradId} x1="28" y1="22" x2="92" y2="98" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#EAB308" />
        </linearGradient>
      </defs>

      {/* Warm optical halo */}
      <circle cx="60" cy="60" r="54" fill={`url(#${haloId})`} />

      {showOuterRings && (
        <>
          {/* Outer solid hairline HUD ring + cardinal ticks */}
          <g className={animated ? "animate-spin-slow" : undefined}>
            <circle
              cx="60"
              cy="60"
              r="52"
              stroke="#EAB308"
              strokeOpacity="0.32"
              strokeWidth="1"
            />
            <line x1="60" y1="2" x2="60" y2="10" stroke="#EAB308" strokeOpacity="0.48" strokeWidth="1.1" />
            <line x1="60" y1="110" x2="60" y2="118" stroke="#EAB308" strokeOpacity="0.48" strokeWidth="1.1" />
            <line x1="2" y1="60" x2="10" y2="60" stroke="#EAB308" strokeOpacity="0.48" strokeWidth="1.1" />
            <line x1="110" y1="60" x2="118" y2="60" stroke="#EAB308" strokeOpacity="0.48" strokeWidth="1.1" />
          </g>

          {/* Inner dashed concentric reticle ring */}
          <circle
            cx="60"
            cy="60"
            r="38"
            stroke="#EAB308"
            strokeOpacity="0.42"
            strokeWidth="1"
            strokeDasharray="3.5 4.5"
            className={animated ? "animate-spin-slow-reverse" : undefined}
          />
        </>
      )}

      {/* Subtle inner luminous aperture circle */}
      <circle
        cx="60"
        cy="60"
        r="24"
        stroke="#EAB308"
        strokeOpacity="0.36"
        strokeWidth="1"
        fill="#EAB308"
        fillOpacity="0.06"
      />

      {/* Signature 4-pointed golden diamond star */}
      <path
        d="M60 27 C62.4 45.5 74.5 57.6 93 60 C74.5 62.4 62.4 74.5 60 93 C57.6 74.5 45.5 62.4 27 60 C45.5 57.6 57.6 45.5 60 27 Z"
        fill={`url(#${gradId})`}
      />

      {/* Crisp obsidian center pixel dot */}
      <circle cx="60" cy="60" r="3.6" fill="#090A0D" />
    </svg>
  );
}
