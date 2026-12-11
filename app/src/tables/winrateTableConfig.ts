// Winrate table config. Bundle line 1451.
// min: ly (tier sort weight), dy (sortable columns), l5 (row grid classes), Pd (md-only cell class)
import { type Tier } from "@/data/tierStats";

// min: ly
export const TIER_ORDER: Record<Tier, number> = { "S+": 6, S: 5, A: 4, B: 3, C: 2, D: 1 };

export type WinrateSortKey = "tier" | "wr" | "pr" | "br" | "trend";

// min: dy
export const WINRATE_COLUMNS: { key: WinrateSortKey; label: string; short?: string; title?: string }[] = [
  { key: "tier", label: "Тир" },
  { key: "wr", label: "Винрейт", short: "WR" },
  { key: "pr", label: "Пикрейт", short: "Пик" },
  { key: "br", label: "Банрейт", short: "Бан" },
  { key: "trend", label: "Тренд", title: "wrTrend из источника — единица в данных не описана" },
];

// min: l5
export const WINRATE_GRID =
  "grid grid-cols-[minmax(0,1fr)_30px_52px_46px_46px] sm:grid-cols-[minmax(0,1fr)_40px_repeat(3,minmax(56px,84px))] md:grid-cols-[minmax(150px,2fr)_minmax(84px,1fr)_48px_repeat(3,minmax(72px,1fr))_minmax(56px,0.8fr)] items-center gap-x-1.5 sm:gap-x-3";

// min: Pd
export const MD_ONLY = "hidden md:flex";
