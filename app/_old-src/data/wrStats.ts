/* Реальные винрейты из erjankg/site → data-pipeline/wr-stats.json (снимок Tencent).
   Здесь только чтение и приведение имён/ролей к UI. Ничего не досчитываем и не выдумываем. */
import raw from "./raw/wr-stats.json";
import baseRaw from "./raw/base-stats.json";
import { CHAMPIONS, type Role } from "./champions";

export type RankKey = "diamond_plus" | "master_plus" | "challenger" | "apex" | "all";
export const RANKS: { key: RankKey; label: string }[] = [
  { key: "diamond_plus", label: "Алмаз+" },
  { key: "master_plus", label: "Мастер+" },
  { key: "challenger", label: "Претендент" },
  { key: "apex", label: "Апекс" },
  { key: "all", label: "Все" },
];

export type Tier = "S+" | "S" | "A" | "B" | "C" | "D";

const ROLE_FROM_SRC: Record<string, Role> = { Baron: "top", Jungle: "jungle", Mid: "mid", Dragon: "adc", Support: "support" };

export interface WrRow {
  id: string;         // ddragon-ключ (для иконки и ссылки на страницу чемпа)
  ru: string;
  en: string;
  role: Role;
  tier: Tier;
  wr: number;
  pr: number;
  br: number;
  /** wrTrend из источника как есть. Единица НЕ описана в данных — уточняется. */
  trend: number;
}

const n = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
const KEY_BY_EN: Record<string, string> = Object.fromEntries(CHAMPIONS.map((c) => [n(c.id), c.id]));

interface RawRow { rank: string; name: string; nameEN: string; role: string; tier: Tier; wr: number; pr: number; br: number; wrTrend: number }

export const WR_SNAPSHOT: string = (raw as { snapshotDate: string }).snapshotDate; // "20261019"
export const WR_SNAPSHOT_LABEL = `${WR_SNAPSHOT.slice(6, 8)}.${WR_SNAPSHOT.slice(4, 6)}.${WR_SNAPSHOT.slice(0, 4)}`;

const ALL = (raw as { champions: RawRow[] }).champions;

export function wrRows(rank: RankKey): WrRow[] {
  return ALL.filter((r) => r.rank === rank).map((r) => ({
    id: KEY_BY_EN[n(r.nameEN)] ?? r.nameEN,
    ru: r.name,
    en: r.nameEN,
    role: ROLE_FROM_SRC[r.role] ?? "mid",
    tier: r.tier,
    wr: r.wr,
    pr: r.pr,
    br: r.br,
    trend: r.wrTrend,
  }));
}

/* Базовые статы: реальные база + рост за уровень (base-stats.json). */
interface RawBase { nameEN: string; HP_Base: number; HP_Growth: number; AD_Base: number; AD_Growth: number; Armor_Base: number; Armor_Growth: number; MR_Base: number; MR_Growth: number }
const BASE = (baseRaw as { champions: RawBase[] }).champions;
export function statSeries(en: string, stat: "HP" | "AD" | "Armor" | "MR"): number[] | null {
  const b = BASE.find((x) => n(x.nameEN) === n(en));
  if (!b) return null;
  const base = b[`${stat}_Base` as keyof RawBase] as number;
  const g = b[`${stat}_Growth` as keyof RawBase] as number;
  return Array.from({ length: 15 }, (_, i) => Math.round(base + g * i));
}
