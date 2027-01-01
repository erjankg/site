// One row of the base-stats table; best value in column highlighted. min: gy. Bundle line 1451.
import { memo } from "react";
import { cn } from "@/lib/utils"; // min: E
import { formatStat, type BaseStatKey, type ChampBaseStats } from "@/data/champBaseStats";
import { ChampLink } from "@/components/ChampLink"; // min: Zg
import { STATS_COLUMNS, STATS_GRID, statsGridStyle } from "./statsTableConfig"; // min: si, u5
import { loc } from "@/i18n";

// min: gy
export const StatsRow = memo(function StatsRow({
  r,
  lvl,
  best,
  pin,
  at,
  approx,
  n = 10,
  wide = true,
}: {
  n?: number;
  wide?: boolean;
  r: ChampBaseStats;
  lvl: number;
  best: Partial<Record<BaseStatKey, number>>;
  pin?: boolean;
  at: (c: ChampBaseStats, key: BaseStatKey, lvl: number) => number;
  approx: (id: string, key: BaseStatKey) => boolean;
}) {
  return (
    <div
      role="row"
      data-stat-row=""
      data-id={r.id}
      data-pin={pin ? "" : undefined}
      style={statsGridStyle(n, wide)}
      className={cn(STATS_GRID, "h-14 cursor-pointer border-t border-line px-2 transition-colors duration-fast sm:px-3")}
    >
      <div role="cell" className="relative min-w-0">
        {/* имя и иконка — на страницу чемпиона, сразу на «Статы»; числа — подсказка про рост */}
        <ChampLink id={r.id} name={loc(r)} href={`#champion-${r.id}:stats`} />
      </div>
      {STATS_COLUMNS.map((col, i) => {
        const v = at(r, col.key, lvl);
        const isBest = best[col.key] !== undefined && Math.abs(v - best[col.key]!) < 1e-9;
        return (
          <div
            key={col.key}
            data-col={col.key}
            role="cell"
            className={cn(
              "tnum items-center justify-center text-sm sm:text-base",
              i < n ? "flex" : "hidden",
              isBest ? "font-semibold text-good" : "text-txt",
            )}
          >
            {approx(r.id, col.key) && !Number.isNaN(v) && <span className="mr-px text-txt-3">≈</span>}
            {formatStat(col.key, v)}
          </div>
        );
      })}
    </div>
  );
});
