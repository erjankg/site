// Item + rune catalog and lookup indexes.
// Source: index.html (v43) lines ~1628–1643.
// Raw data transcribed in full into ./raw/catalog.json (items = min `nx`, runes = min `tx`).
// NOTE: the JSON preserves manual recategorisation (`cat`, `catInferred`) — do not regenerate.
import raw from "./raw/catalog.json";

export type ItemCategory = "AD" | "AP" | "Защита" | "Поддержка" | "Ботинки" | "Чары" | "Прочее";

export type ItemStats = Partial<
  Record<
    | "ad" | "ap" | "hp" | "mp" | "armor" | "mr" | "crit" | "critDmg" | "as" | "ah" | "ms"
    | "ls" | "omni" | "hsp" | "ten" | "arPenFlat" | "arPenPct" | "mrPenFlat" | "mrPenPct" | "sv",
    number
  >
>;

export interface ItemActive {
  n: string; // name
  d: string; // description (rendered via StatText)
  cd?: number;
  ms?: number;
  shield?: number;
  demo?: boolean;
}

export interface CatalogItem {
  id: string;
  en: string;
  ru: string;
  icon: string;
  cat: ItemCategory;
  price: number | null;
  stats: ItemStats | null;
  act: ItemActive | null;
  demo: boolean;
  used: string[]; // champion ids (truncated to first 24 in source)
  usedN: number;
  catInferred?: boolean;
}

export type RuneTreeKey = "Domination" | "Precision" | "Resolve" | "Inspiration";

export interface CatalogRune {
  id: string;
  en: string;
  ru: string;
  tree: RuneTreeKey | null;
  key: boolean; // keystone
  icon: string;
  used: string[];
  usedN: number;
}

// min: m5
export const catalog = raw as { items: CatalogItem[]; runes: CatalogRune[] };

// min: va — items sorted by popularity, then ru name (in-place sort, as in build)
export const items: CatalogItem[] = catalog.items.sort(
  (e, a) => a.usedN - e.usedN || e.ru.localeCompare(a.ru, "ru"),
);

// min: on
export const runes: CatalogRune[] = catalog.runes;

// min: Mn
export const itemsById: Record<string, CatalogItem> = Object.fromEntries(items.map((e) => [e.id, e]));

// min: Bd
export const runesById: Record<string, CatalogRune> = Object.fromEntries(runes.map((e) => [e.id, e]));

// min: vm — number of builds the "used" stats were computed over
export const BUILDS_TOTAL = 140;
