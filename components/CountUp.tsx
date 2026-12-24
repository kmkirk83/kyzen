"use client";
import { useEffect, useRef, useState } from "react";

/** Animated numeral. Honors prefers-reduced-motion; final value is exact. */
export function CountUp({ value, suffix = "", duration = 1100, decimals = 0, prefix = "" }: { value: number; suffix?: string; duration?: number; decimals?: number; prefix?: string }) {
  const [shown, setShown] = useState(0);
  const raf = useRef<number>(0);
  useEffect(() => {
    const reduced = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) { raf.current = requestAnimationFrame(() => setShown(value)); return () => cancelAnimationFrame(raf.current); }
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = value * (1 - Math.pow(1 - p, 3));
      setShown(decimals > 0 ? Number(eased.toFixed(decimals)) : Math.round(eased));
      if (p < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [value, duration, decimals]);
  return <span aria-label={`${prefix}${value.toFixed(decimals)}${suffix}`}>{prefix}{shown.toFixed(decimals)}{suffix}</span>;
}
