// Lookups built right after the patch modal: calc champs by normalized key, items by EN name,
// champion-details alias, lane normalisation.
// Source: index.html tool-lines 1709 (end) – 1711 (start).
import { calcData } from "./calcChampions"; // min: wl
import { items } from "@/data/catalog"; // min: va (sorted items)
import { championDetails } from "@/data/championDetails"; // min: fc

// min: Dx — calc champion by dd lowercased, letters only ("chogath", "velkoz" …)
export const CALC_BY_KEY = Object.fromEntries(
  calcData.champs.map((e) => [e.dd.toLowerCase().replace(/[^a-z]/g, ""), e]),
);

// min: Nx — catalog item by EN name
export const ITEM_BY_EN = Object.fromEntries(items.map((e) => [e.en, e]));

// min: Gx — alias of fc (per-champion details: guide, abilities, lean, qual, tags, counters …)
export const CHAMP_DETAILS = championDetails;

// min: Lx
const LANE_MAP: Record<string, string> = {
  top: "top",
  baron: "top",
  jungle: "jungle",
  mid: "mid",
  adc: "adc",
  dragon: "adc",
  bot: "adc",
  support: "support",
};

// min: Em — "Baron"/"Dragon"/"Bot"… → role key
export const normalizeLane = (e: string) => LANE_MAP[e.toLowerCase()];

// min: Hx — RU role name (as in guides) → role key
export const ROLE_BY_RU: Record<string, string> = {
  Топ: "top",
  Лес: "jungle",
  Мид: "mid",
  Дракон: "adc",
  АДК: "adc",
  Саппорт: "support",
  Поддержка: "support",
};
