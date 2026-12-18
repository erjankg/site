// Типы реальных данных Wild Rift (Tencent) с CDN. См. DATA-BRIEF.md.

// Линии Tencent (как в файлах данных). В UI показываем русскими подписями (LANE_LABEL).
export type TRole = "Baron" | "Jungle" | "Mid" | "Dragon" | "Support";
export type TRank = "all" | "diamond_plus" | "master_plus" | "challenger" | "apex";
export type TTier = "S+" | "S" | "A" | "B" | "C" | "D";

export interface RatingRow {
  heroId: string;
  role: TRole;
  rank: TRank;
  wr: number | null;
  pr: number | null;
  br: number | null;
  tier: TTier | null;
  wrRank: number | null;
  prRank: number | null;
  wrTrend: number; // сдвиг мест за сутки: +вверх / −вниз / 0
  prevTier?: TTier | null; // тир на прошлую дату (prevDate); null — ещё нет данных
}
export interface RatingsFile {
  updated: string;
  date: string;
  prevDate?: string | null;
  count: number;
  rows: RatingRow[];
}

export interface IndexChampion {
  heroId: string;
  nameEN: string;
  nameRU: string | null;
  roles: TRole[];
  file: string;
}
export interface IndexFile {
  updated: string;
  sourceDates: Record<string, string>;
  count: number;
  champions: IndexChampion[];
}

export interface MapEntry {
  en: string;
  ru: string | null;
  cn: string;
  slug?: string;
  ourIcon?: string;
  icon?: string;
  price?: number;
  conf?: "high" | "medium" | "low" | "none";
  inCatalog?: boolean;
  path?: string;
}
export interface TencentMap {
  items: Record<string, MapEntry>;
  runes: Record<string, MapEntry>;
  spells: Record<string, MapEntry>;
  heroes: Record<string, MapEntry>;
}

export interface CoreRow {
  items: string[];
  wr: number;
  wrRank: number;
  pr: number;
  prRank: number;
}
export interface BootRow {
  item: string;
  wr: number;
  wrRank: number;
  pr: number;
  prRank: number;
}
export interface RuneRow {
  runes: string[];
  wr: number;
  wrRank: number;
  pr: number;
  prRank: number;
}
export interface SpellRow {
  spells: string[];
  wr: number;
  wrRank: number;
  pr: number;
  prRank: number;
}
export interface MatchupRow {
  heroId: string;
  wr: number;
  wrRank: number;
  pr: number;
  prRank: number;
}
export interface Recommended {
  core: (CoreRow & { lowSample?: boolean }) | null;
  boots: (BootRow & { lowSample?: boolean }) | null;
  runes: (RuneRow & { lowSample?: boolean }) | null;
  spells: (SpellRow & { lowSample?: boolean }) | null;
}
export interface HeroRankData {
  wr: number | null;
  pr: number | null;
  br: number | null;
  tier: TTier | null;
  wrTrend?: number;
  wrRank?: number | null;
  prRank?: number | null;
  matchups?: MatchupRow[];
  core?: CoreRow[];
  boots?: BootRow[];
  runes?: RuneRow[];
  spells?: SpellRow[];
  recommended?: Recommended;
  missing?: string[];
  notInRating?: boolean;
}
export interface HeroRole {
  role: TRole;
  ranks: Partial<Record<TRank, HeroRankData>>;
}
export interface RankCompareSeries {
  series: { rank: TRank; wr: number | null; pr: number | null; br: number | null }[];
  apexVsDiamond?: { wr: number | null; pr: number | null; br: number | null };
}
export interface ProBuild {
  id: string;
  title: string | null;
  author: string | null;
  authorIcon: string | null;
  desc: string | null;
  items: string[];
  runes: string[];
  spells: string[];
}
export interface HeroFile {
  heroId: string;
  nameEN: string;
  nameCN: string;
  fetchedAt: string;
  sources: Record<string, string>;
  roles: HeroRole[];
  rankCompare: Record<string, RankCompareSeries>;
  partners: MatchupRow[];
  proBuilds: ProBuild[];
}

// builds.json: лучшая сборка для тир-листа. Ключ "heroId|role|rank" (для rank=all сборок нет → diamond_plus).
export interface TierBuild {
  items: string[] | null;
  boots: string | null;
  keystone: string | null;
  spells: string[] | null;
  wr: number | null;
  pr: number | null;
}
export interface BuildsFile {
  updated: string;
  date: string;
  count: number;
  builds: Record<string, TierBuild | null>;
}
