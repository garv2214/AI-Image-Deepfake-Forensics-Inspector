"use client";

import { useEffect, useState } from "react";

/**
 * Smoothly animates a numeric value from 0 to target using ease-out cubic easing.
 * Respects prefers-reduced-motion by returning the target immediately.
 */
export function useAnimatedNumber(target: number, durationMs = 700): number {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") {
      setDisplay(target);
      return;
    }

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion || durationMs <= 0) {
      setDisplay(target);
      return;
    }

    let rafId = 0;
    const start = performance.now();
    const initial = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(initial + (target - initial) * eased);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, durationMs]);

  return display;
}
