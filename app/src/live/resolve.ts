// Разрешение id Tencent → имя/иконка/slug и подписи линий. См. DATA-BRIEF.md раздел 4.
import type { Role } from "@/data/roles";
import type { MapEntry, TencentMap, TRank, TRole } from "./types";
import { loc } from "@/i18n";

// Линии: порядок и подписи как в приложении Tencent.
export const LANES: { key: TRole; label: string; role: Role }[] = [
  { key: "Baron", label: "Топ", role: "top" },
  { key: "Jungle", label: "Лес", role: "jungle" },
  { key: "Mid", label: "Мид", role: "mid" },
  { key: "Dragon", label: "АДК", role: "adc" },
  { key: "Support", label: "Сапп", role: "support" },
];
export const LANE_LABEL: Record<TRole, string> = Object.fromEntries(LANES.map((l) => [l.key, l.label])) as Record<TRole, string>;
export const LANE_ROLE: Record<TRole, Role> = Object.fromEntries(LANES.map((l) => [l.key, l.role])) as Record<TRole, Role>;

export const RANKS: { key: TRank; label: string }[] = [
  { key: "diamond_plus", label: "Алмаз+" },
  { key: "master_plus", label: "Мастер+" },
  { key: "challenger", label: "Претендент+" },
  { key: "apex", label: "Leg Q" },
  { key: "all", label: "Все ранги" },
];
export const RANK_LABEL: Record<TRank, string> = Object.fromEntries(RANKS.map((r) => [r.key, r.label])) as Record<TRank, string>;

// Имя на текущем языке (ru → en в русском, en → ru в остальных), иначе cn.
export const nameOf = (e: MapEntry | undefined, fallback = "—") => loc(e) || e?.cn || fallback;
// Иконка: наша, иначе Tencent.
export const iconOf = (e: MapEntry | undefined) => e?.ourIcon || e?.icon || "";

export const heroName = (map: TencentMap | undefined, id: string) => nameOf(map?.heroes[id], id);
export const itemOf = (map: TencentMap | undefined, id: string) => map?.items[id];
export const runeOf = (map: TencentMap | undefined, id: string) => map?.runes[id];
export const spellOf = (map: TencentMap | undefined, id: string) => map?.spells[id];

// Дата данных «данные от DD.MM.YYYY» из "YYYY-MM-DD".
export const dataDate = (iso: string | undefined) => {
  if (!iso) return "";
  const m = /(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return m ? `${m[3]}.${m[2]}.${m[1]}` : iso;
};
