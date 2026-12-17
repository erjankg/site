// Generated data: src/data/generated/tier-stats.json (scripts/build-data.mjs from data-pipeline/wr-stats*).
import tierStatsJson from "./generated/tier-stats.json";
// Tencent tier/winrate snapshots (current + previous + history). Bundle lines 1363–1419.
// Large literals NOT transcribed — see DATA markers.

export type RankKey = "diamond_plus" | "master_plus" | "challenger" | "apex" | "all" | (string & {});
export type SourceRole = "Baron" | "Jungle" | "Mid" | "Dragon" | "Support";
export type Tier = "S+" | "S" | "A" | "B" | "C" | "D" | (string & {});

export interface TierStatRow {
  rankSlice: string; // "0".."4"  (0=diamond_plus, 1=master_plus, 2=challenger, 3=apex, 4=all)
  rank: RankKey;
  heroId: string; // e.g. "10064"
  name: string; // RU name, e.g. "Раммус"
  nameEN: string; // e.g. "Rammus"
  nameCN: string; // e.g. "拉莫斯"
  role: SourceRole;
  tier: Tier;
  wr: number;
  pr: number;
  br: number;
  wrTrend: number;
  date: string; // "20261019"
}

// min: d3
export const SNAPSHOT_DATE: string = tierStatsJson.snapshotDate; // v43: "20261019"

// DATA: current tier stats snapshot, array of TierStatRow sorted by wr desc,
// bundle lines 1363 (starts right after sonner's Toaster) – 1401 (ends "...}],_g=").
// min: p3
export const TIER_STATS: TierStatRow[] = tierStatsJson.champions as TierStatRow[];

// min: _g
export const tierSnapshot = { snapshotDate: SNAPSHOT_DATE, champions: TIER_STATS };

// min: c3
export const PREV_SNAPSHOT_DATE: string = tierStatsJson.prev.date; // v43: "20260726"

// DATA: previous snapshot rows keyed "heroId|rank|SourceRole" -> [tier, wr, pr, br],
// bundle lines 1401–1410 (ends "...},m3=").
// min: u3
export const PREV_ROWS = tierStatsJson.prev.rows as unknown as Record<string, [Tier, number, number, number]>;

// min: m3
export const prevSnapshot = { date: PREV_SNAPSHOT_DATE, rows: PREV_ROWS };

// min: h3
export const HISTORY_DATES: string[] = tierStatsJson.history.dates; // v43: ["20260609", "20260726", "20261019"]

// DATA: winrate history keyed "heroId|rank|SourceRole" -> [wr@20260609, wr@20260726, wr@20261019] (null = no data),
// bundle lines 1410–1419 (ends "...},A3=").
// min: g3
export const HISTORY_ROWS = tierStatsJson.history.rows as Record<string, (number | null)[]>;

// min: A3
export const wrHistory = { dates: HISTORY_DATES, rows: HISTORY_ROWS };
