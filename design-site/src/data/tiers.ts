// min: Ht
export const TIERS = ["S+", "S", "A", "B", "C", "D"] as const;
export type Tier = (typeof TIERS)[number];

// min: h5 — movement vs previous snapshot
export function tierDelta(e: { tier: string; prevTier?: string | null }): {
  k: "new" | "up" | "down" | "same";
  n: number;
} {
  if (!e.prevTier) return { k: "new", n: 0 };
  const a = TIERS.indexOf(e.prevTier as Tier) - TIERS.indexOf(e.tier as Tier);
  return { k: a > 0 ? "up" : a < 0 ? "down" : "same", n: Math.abs(a) };
}
