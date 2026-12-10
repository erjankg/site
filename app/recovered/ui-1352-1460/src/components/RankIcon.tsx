// Rank emblem image. min: hc (component), oy (rank -> asset name). Bundle line 1451.
import { cn } from "@/lib/utils"; // min: E
import { RANK_ICON_URLS } from "@/data/rankIcons"; // min: B4 (EXTERNAL — embedded rank icon map, defined outside this range)
import type { RankKey } from "@/data/tierStats";

// min: oy
const RANK_ASSET: Partial<Record<RankKey, string>> = {
  diamond_plus: "Diamond",
  master_plus: "Master",
  challenger: "Challenger",
  apex: "Sovereign",
};

// min: hc
export function RankIcon({ rank, size = 18, className }: { rank: RankKey; size?: number; className?: string }) {
  const asset = RANK_ASSET[rank];
  if (!asset) return null;
  const src = RANK_ICON_URLS[rank] ?? `./icons/ranks/${asset}.webp`;
  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      className={cn("shrink-0 object-contain", className)}
      style={{ width: size, height: size }}
    />
  );
}
