// Каталог предметов и рун — из ЖИВЫХ данных (ночной робот, Tencent) + переводы описаний ru/en.
// raw/catalog.json генерирует scripts/gen-catalog.mjs (выкладка запускает его перед сборкой). Руками не править.
import raw from "./raw/catalog.json";

export type ItemCategory = "AD" | "AP" | "Защита" | "Поддержка" | "Ботинки" | "Чары" | "Прочее";

export type ItemStats = Partial<
  Record<
    | "ad" | "ap" | "hp" | "mp" | "armor" | "mr" | "crit" | "critDmg" | "as" | "ah" | "ms" | "msPct"
    | "ls" | "omni" | "hsp" | "ten" | "arPenFlat" | "arPenPct" | "mrPenFlat" | "mrPenPct" | "sv" | "hpRegenPct" | "mpRegenPct",
    number
  >
>;

export interface ItemActive {
  n: string;
  d: string;
  cd?: number;
  ms?: number;
  shield?: number;
  demo?: boolean;
}

// Описание по абзацам на двух языках
export interface Desc {
  ru: string[];
  en: string[];
}

export interface CatalogItem {
  id: string; // id Tencent (как в builds.json)
  en: string;
  ru: string;
  icon: string;
  cat: ItemCategory;
  tier?: string; // basic | epic | legendary
  price: number | null;
  stats: ItemStats | null;
  from?: string[];
  into?: string[];
  desc: Desc;
  act: ItemActive | null;
  demo: boolean;
  used: string[]; // ключи чемпионов (первые 24)
  usedN: number;
  catInferred?: boolean;
}

export type RuneTreeKey = "Domination" | "Precision" | "Resolve" | "Sorcery";

export interface CatalogRune {
  id: string;
  en: string;
  ru: string;
  tree: RuneTreeKey | null; // у ключевых рун ветки нет
  key: boolean; // ключевая
  row: number; // ряд в ветке как в игре (0..2); -1 — вне рядов
  order: number;
  icon: string;
  short: { ru: string; en: string } | null;
  desc: Desc;
  used: string[];
  usedN: number;
}

export const catalog = raw as unknown as { patch: string; builds: number; items: CatalogItem[]; runes: CatalogRune[] };

// по популярности в сборках, затем по названию
export const items: CatalogItem[] = catalog.items;
export const runes: CatalogRune[] = catalog.runes;
export const itemsById: Record<string, CatalogItem> = Object.fromEntries(items.map((e) => [e.id, e]));
export const runesById: Record<string, CatalogRune> = Object.fromEntries(runes.map((e) => [e.id, e]));

// сколько сборок (чемпион × линия × ранг) в builds.json
export const BUILDS_TOTAL = catalog.builds;
