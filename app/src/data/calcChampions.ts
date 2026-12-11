// Generated data: src/data/generated/calc-champions.json (scripts/build-data.mjs).
import calcJson from "./generated/calc-champions.json";
// Damage-calc champion data (wild rift, per-champion base stats + ability formulas).
// Source: index.html tool-lines 1652 (starts right after RunePage `vx`) … 1708 (ends `src:"real"}]`).
// min: xx (date), Sx (array), wl (wrapper)

export type DmgType = "phys" | "magic" | "true" | null;

/** One damage component; `more` = additional hits/parts on the same rank. */
export interface CalcRank {
  base: number;
  ad: number; // × total AD
  bad: number; // × bonus AD
  ap: number;
  thp: number; // × target max HP
  ohp: number; // × own HP
  tcur?: number; // × target current HP (read by formulas, not seen in samples)
  tmiss?: number; // × target missing HP
  flat?: number;
  flatLabel?: string;
  approx?: 0 | 1;
  more?: Array<Omit<CalcRank, "more"> & { dt: DmgType }>;
}

export interface CalcAbility {
  k: "P" | "Q" | "W" | "E" | "R";
  name: string; // EN
  ru: string;
  dt: DmgType;
  cd: number[];
  ranks: CalcRank[];
  ct?: "MP" | "Resource" | string; // cost type
  mp?: number[]; // cost per rank
  onHit?: 1;
  /** misc effects per rank, e.g. msSlow, msBonus, asBonus, shield, critDmg, manaRestore, duration */
  fx?: Record<string, number[]>;
  /** crowd control per rank, e.g. charm, stun, root */
  cc?: Record<string, number[]>;
  // flags read by Td(): applyOnHit, canCrit, aoe (not seen in samples)
  applyOnHit?: boolean;
  canCrit?: boolean;
  aoe?: boolean;
}

export interface CalcChampion {
  dd: string; // ddragon key, e.g. "Aatrox"
  id: string; // WR id, e.g. "10002"
  ru: string;
  en: string;
  rng: number;
  roles: string[]; // "Top" | "Jungle" | "Mid" | "ADC" | "Support"
  ad_b: number; ad_g: number;
  hp_b: number; hp_g: number;
  ar_b: number; ar_g: number;
  mr_b: number; mr_g: number;
  mp_b: number; mp_g: number;
  res: "Mana" | "Energy" | "Fury" | "Rage" | "None" | string;
  hpr_b: number; hpr_g: number;
  mpr_b: number; mpr_g: number;
  as_b: number; as_g: number;
  ms: number;
  meta: { tier: string; wr: number; pr: number; role: string }; // role: "Baron" | "Jungle" | "Mid" | "Dragon" | "Support"
  abils: CalcAbility[];
  src: "real" | string;
}

// min: xx
export const CALC_WR_DATE: string = calcJson.wrDate; // v43: "20261019"

// min: Sx
// DATA: damage-calc champion array, index.html tool-lines 1652–1708
// (Aatrox "10002" … Zyra "10063", alphabetical by dd; e.g. Yunara has placeholder names "P"/"Q"/"W" and ru "").
export const CALC_CHAMPIONS = calcJson.champs as unknown as CalcChampion[];

// min: wl
export const calcData = { wrDate: CALC_WR_DATE, champs: CALC_CHAMPIONS };
