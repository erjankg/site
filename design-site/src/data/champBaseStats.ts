// Normalized base stats per champion + level-scaling formulas. Bundle line 1451.
// min: c5, uy, On, my, km, Bt, hy
import { CHAMPIONS, CHAMPION_BY_ID } from "@/data/champions"; // min: ma, Se
import { type Role } from "@/data/roles";
import { baseStatsData } from "./baseStats"; // min: b3

export type BaseStatKey = "hp" | "ad" | "armor" | "mr" | "mana" | "as" | "range" | "ms" | (string & {});

export interface ChampBaseStats {
  id: string;
  ru: string;
  en: string;
  roles: Role[];
  res: string;
  base: Record<BaseStatKey, number>;
  grow: Record<BaseStatKey, number>;
}

// min: c5
const idKey = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
// min: uy
const ID_BY_KEY: Record<string, string> = Object.fromEntries(CHAMPIONS.map((c) => [idKey(c.id), c.id]));

// min: On
export const CHAMP_BASE_STATS: ChampBaseStats[] = baseStatsData.champions.map((e) => {
  const id = ID_BY_KEY[idKey(e.nameEN)] ?? e.nameEN;
  const roles = (
    [
      ["top", e.Is_Top],
      ["jungle", e.Is_Jungle],
      ["mid", e.Is_Mid],
      ["adc", e.Is_Adc],
      ["support", e.Is_Support],
    ] as [Role, number][]
  )
    .filter(([, on]) => on)
    .map(([r]) => r);
  return {
    id,
    ru: CHAMPION_BY_ID[id]?.ru ?? e.Champion,
    en: e.nameEN,
    roles,
    res: e.Resource,
    base: {
      hp: e.HP_Base,
      ad: e.AD_Base,
      armor: e.Armor_Base,
      mr: e.MR_Base,
      mana: e.Resource === "Mana" ? e.Mana_Base : NaN,
      as: e.AS_Base,
      range: e.Range_Base,
      ms: e.MS_Base,
      hpregen: e.HPRegen_Base,
      mpregen: e.Resource === "Mana" ? e.MPRegen_Base : NaN,
    },
    grow: {
      hp: e.HP_Growth,
      ad: e.AD_Growth,
      armor: e.Armor_Growth,
      mr: e.MR_Growth,
      mana: e.Resource === "Mana" ? e.Mana_Growth : 0,
      as: e.AS_Growth,
      range: 0,
      ms: 0,
      hpregen: e.HPRegen_Growth,
      mpregen: e.Resource === "Mana" ? e.MPRegen_Growth : 0,
    },
  };
});

// min: my
export const CHAMP_BASE_BY_ID: Record<string, ChampBaseStats> = Object.fromEntries(
  CHAMP_BASE_STATS.map((c) => [c.id, c]),
);

// LoL growth multiplier for level n. min: km
const growthFactor = (lvl: number) => (lvl - 1) * (0.7025 + 0.0175 * (lvl - 1));

// Stat value at level. AS grows as % of base. min: Bt
export function statAtLevel(c: ChampBaseStats, key: BaseStatKey, lvl: number): number {
  return key === "as"
    ? c.base.as * (1 + (c.grow.as / 100) * growthFactor(lvl))
    : c.base[key] + c.grow[key] * growthFactor(lvl);
}

// min: hy
export const formatStat = (key: BaseStatKey, v: number) =>
  Number.isNaN(v) ? "—" : key === "as" ? v.toFixed(3) : key === "hpregen" || key === "mpregen" ? v.toFixed(1) : Math.round(v).toString();
