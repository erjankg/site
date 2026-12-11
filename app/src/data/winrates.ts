// Ranks list + per-rank winrate rows derived from the Tencent snapshot. Bundle line 1432.
import { CHAMPIONS } from "@/data/champions"; // min: ma
import { type Role } from "@/data/roles";
import { prevSnapshot, tierSnapshot, wrHistory, type RankKey, type Tier } from "./tierStats"; // min: m3, _g, A3

// min: Cr
export const RANKS: { key: RankKey; label: string }[] = [
  { key: "diamond_plus", label: "Алмаз+" },
  { key: "master_plus", label: "Мастер+" },
  { key: "challenger", label: "Претендент" },
  { key: "apex", label: "Апекс" },
  { key: "all", label: "Все" },
];

// Source role -> app role. min: w3
const SOURCE_ROLE_TO_ROLE: Record<string, Role> = {
  Baron: "top",
  Jungle: "jungle",
  Mid: "mid",
  Dragon: "adc",
  Support: "support",
};

// min: $g
const idKey = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
// min: k3
const ID_BY_KEY: Record<string, string> = Object.fromEntries(CHAMPIONS.map((c) => [idKey(c.id), c.id]));

// min: a0
const snapshotDate = tierSnapshot.snapshotDate;
// "DD.MM.YYYY". min: Dr
export const SNAPSHOT_DATE_LABEL = `${snapshotDate.slice(6, 8)}.${snapshotDate.slice(4, 6)}.${snapshotDate.slice(0, 4)}`;

// min: y3
const rows = tierSnapshot.champions;
// min: ur
const prev = prevSnapshot;
// min: eA
const history = wrHistory;

// Unused expression left in the bundle (result discarded).
history.dates.map((d) => `${d.slice(6, 8)}.${d.slice(4, 6)}`);

// "DD.MM" of the previous snapshot. min: _s
export const PREV_SNAPSHOT_LABEL = `${prev.date.slice(6, 8)}.${prev.date.slice(4, 6)}`;

export interface WinrateRow {
  id: string;
  ru: string;
  en: string;
  role: Role;
  tier: Tier;
  wr: number;
  pr: number;
  br: number;
  trend: number;
  prevTier: Tier | null;
  prevWr: number | null;
  prevPr: number | null;
  prevBr: number | null;
  hist: (number | null)[];
}

// min: po
export function getWinrateRows(rank: RankKey): WinrateRow[] {
  return rows
    .filter((r) => r.rank === rank)
    .map((r) => {
      const key = `${r.heroId}|${r.rank}|${r.role}`;
      return {
        id: ID_BY_KEY[idKey(r.nameEN)] ?? r.nameEN,
        ru: r.name,
        en: r.nameEN,
        role: SOURCE_ROLE_TO_ROLE[r.role] ?? "mid",
        tier: r.tier,
        wr: r.wr,
        pr: r.pr,
        br: r.br,
        trend: r.wrTrend,
        prevTier: prev.rows[key]?.[0] ?? null,
        prevWr: prev.rows[key]?.[1] ?? null,
        prevPr: prev.rows[key]?.[2] ?? null,
        prevBr: prev.rows[key]?.[3] ?? null,
        hist: history.rows[key] ?? [],
      };
    });
}

// Pick rate (%) below which a row is flagged "мало игр". min: yr
export const LOW_SAMPLE_PR = 0.5;
