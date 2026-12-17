// Source: index.html lines ~942–947.
// Mg/Tg = clsx (library, inlined); U4…f2/$4 = tailwind-merge v2 default config (library, inlined); b2 = twMerge.
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

// min: E
export function cn(...e: ClassValue[]) {
  return twMerge(clsx(e));
}

// min: w2 — ?debug in URL enables render counters on window.__renders
export const DEBUG = typeof window !== "undefined" && new URLSearchParams(window.location.search).has("debug");
// min: k2
export const renderCounters: Record<string, number> = {};
if (DEBUG) (window as unknown as { __renders: typeof renderCounters }).__renders = renderCounters;
