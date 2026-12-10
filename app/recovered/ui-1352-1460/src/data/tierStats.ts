// Tencent tier/winrate snapshots (current + previous + history). Bundle lines 1363–1419.
// Large literals NOT transcribed — see DATA markers.

export type RankKey = "diamond_plus" | "master_plus" | "challenger" | "apex" | "all";
export type SourceRole = "Baron" | "Jungle" | "Mid" | "Dragon" | "Support";
export type Tier = "S+" | "S" | "A" | "B" | "C" | "D";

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
export const SNAPSHOT_DATE = "20261019";

// DATA: current tier stats snapshot, array of TierStatRow sorted by wr desc,
// bundle lines 1363 (starts right after sonner's Toaster) – 1401 (ends "...}],_g=").
// min: p3
export declare const TIER_STATS: TierStatRow[];

// min: _g
export const tierSnapshot = { snapshotDate: SNAPSHOT_DATE, champions: TIER_STATS };

// min: c3
export const PREV_SNAPSHOT_DATE = "20260726";

// DATA: previous snapshot rows keyed "heroId|rank|SourceRole" -> [tier, wr, pr, br],
// bundle lines 1401–1410 (ends "...},m3=").
// min: u3
export declare const PREV_ROWS: Record<string, [Tier, number, number, number]>;

// min: m3
export const prevSnapshot = { date: PREV_SNAPSHOT_DATE, rows: PREV_ROWS };

// min: h3
export const HISTORY_DATES = ["20260609", "20260726", "20261019"];

// DATA: winrate history keyed "heroId|rank|SourceRole" -> [wr@20260609, wr@20260726, wr@20261019] (null = no data),
// bundle lines 1410–1419 (ends "...},A3=").
// min: g3
export declare const HISTORY_ROWS: Record<string, (number | null)[]>;

// min: A3
export const wrHistory = { dates: HISTORY_DATES, rows: HISTORY_ROWS };
