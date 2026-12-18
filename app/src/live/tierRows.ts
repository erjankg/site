// Строки рейтинга для тир-листа «Мета» и сетки «Чемпионы» — из живого ratings.json + index.json
// (вместо вшитых data/winrates.ts и data/tierStats.ts). Тир берём как есть из ratings.json: сами не переворачиваем.
import { useMemo } from "react";
import type { Role } from "@/data/roles";
import { useIndex, useRatings } from "./hooks";
import { LANE_ROLE, dataDate } from "./resolve";
import type { TRank, TTier } from "./types";

export interface LiveTierRow {
  id: string; // ключ чемпиона в приложении = nameEN (иконки, ссылка #champion-<nameEN>)
  heroId: string;
  ru: string;
  en: string;
  role: Role;
  tier: TTier;
  wr: number;
  pr: number;
  br: number;
  trend: number;
  // Прошлого снимка в ratings.json нет — значок «поднялся/упал» не показываем (prevTier = tier).
  prevTier: TTier;
}

// Пикрейт (%) ниже которого строка помечается «мало игр».
export const LOW_SAMPLE_PR = 0.5;

export function useLiveTierRows(rank: TRank) {
  const ratings = useRatings();
  const index = useIndex();
  const rows = useMemo<LiveTierRow[]>(() => {
    if (!ratings.data || !index.data) return [];
    const byId = new Map(index.data.champions.map((c) => [c.heroId, c]));
    const out: LiveTierRow[] = [];
    for (const r of ratings.data.rows) {
      if (r.rank !== rank || r.tier == null || r.wr == null) continue;
      const c = byId.get(r.heroId);
      if (!c) continue;
      out.push({
        id: c.nameEN,
        heroId: r.heroId,
        ru: c.nameRU || c.nameEN,
        en: c.nameEN,
        role: LANE_ROLE[r.role],
        tier: r.tier,
        wr: r.wr,
        pr: r.pr ?? 0,
        br: r.br ?? 0,
        trend: r.wrTrend,
        prevTier: r.tier,
      });
    }
    return out;
  }, [ratings.data, index.data, rank]);
  return {
    rows,
    loading: ratings.loading || index.loading,
    error: ratings.error || index.error,
    date: dataDate(ratings.data?.date),
  };
}

// «данные DD.MM.YYYY» для шапок.
export function useDataDateLabel() {
  const r = useRatings();
  return dataDate(r.data?.date);
}
