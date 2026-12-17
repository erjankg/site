// Generated data: src/data/generated/base-stats.json (scripts/build-data.mjs from data-pipeline/base-stats.json).
import baseStatsJson from "./generated/base-stats.json";
// Champion base stats table (Wild Rift). Bundle lines 1419–1432.

export interface BaseStatsRecord {
  Champion: string; // display name, e.g. "Au. Sol"
  nameEN: string; // e.g. "AurelionSol", "MonkeyKing"
  heroId: string; // e.g. "10002"
  AD_Base: number;
  AD_Growth: number;
  HP_Base: number;
  HP_Growth: number;
  Mana_Base: number;
  Mana_Growth: number;
  Armor_Base: number;
  Armor_Growth: number;
  MR_Base: number;
  MR_Growth: number;
  Range_Base: number;
  Range_Growth: number;
  AS_Base: number; // e.g. .651
  AS_Growth: number; // percent per level
  MS_Base: number;
  HPRegen_Base: number;
  HPRegen_Growth: number;
  MPRegen_Base: number;
  MPRegen_Growth: number;
  Resource: "Mana" | "Energy" | "None" | (string & {});
  Is_Top: 0 | 1;
  Is_Jungle: 0 | 1;
  Is_Mid: 0 | 1;
  Is_Adc: 0 | 1;
  Is_Support: 0 | 1;
}

// DATA: base stats, alphabetical Aatrox..Zyra, array of BaseStatsRecord,
// bundle lines 1419 (starts "f3=[{Champion:\"Aatrox\"") – 1432 (ends "...Zyra...}],b3=").
// min: f3
export const BASE_STATS = baseStatsJson.champions as BaseStatsRecord[];

// min: b3
export const baseStatsData = { champions: BASE_STATS };
