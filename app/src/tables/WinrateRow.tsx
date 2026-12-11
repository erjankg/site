// One winrate table row. min: py. Bundle line 1451.
import { memo } from "react";
import { cn } from "@/lib/utils"; // min: E
import { ROLE_LABEL } from "@/data/roles"; // min: Ha
import { LOW_SAMPLE_PR, type WinrateRow as Row } from "@/data/winrates"; // min: yr
import { ChampLink } from "@/components/ChampLink"; // min: Zg
import { RoleTag } from "@/components/RoleTag"; // min: Z6
import { TierBadge } from "@/components/TierBadge"; // min: Qt
import { WinRateValue } from "@/components/WinRateValue"; // min: Lt
import { RatioBar } from "@/components/RatioBar"; // min: bm
import { TrendDelta } from "@/components/TrendDelta"; // min: _6
import { MD_ONLY, WINRATE_GRID } from "./winrateTableConfig"; // min: Pd, l5

// min: py
export const WinrateRow = memo(function WinrateRow({
  r,
  maxPr,
  maxBr,
  pin,
}: {
  r: Row;
  maxPr: number;
  maxBr: number;
  pin?: boolean;
}) {
  return (
    <div
      role="row"
      data-id={r.id}
      data-pin={pin ? "" : undefined}
      title={r.pr < LOW_SAMPLE_PR ? `Мало игр (пикрейт ${r.pr}%) — цифры неточные` : undefined}
      className={cn(
        WINRATE_GRID,
        "h-14 cursor-pointer border-t border-line px-2 transition-colors duration-fast sm:px-3",
        r.pr < LOW_SAMPLE_PR && "opacity-50",
      )}
    >
      <div role="cell" className="relative min-w-0">
        <ChampLink
          id={r.id}
          name={r.ru}
          sub={
            <span>
              {r.pr < LOW_SAMPLE_PR ? "мало игр" : <span className="md:hidden">{ROLE_LABEL[r.role]}</span>}
            </span>
          }
        />
      </div>
      <div role="cell" className={MD_ONLY}>
        <RoleTag role={r.role} />
      </div>
      <div role="cell" data-col="tier" className="flex items-center">
        <TierBadge tier={r.tier} size="sm" />
      </div>
      <div role="cell" data-col="wr" className="flex items-center justify-end">
        <WinRateValue value={r.wr} />
      </div>
      <div role="cell" data-col="pr" className="flex flex-col items-end justify-center gap-1">
        <span className="tnum text-sm sm:text-base">{r.pr.toFixed(1)}%</span>
        <RatioBar className="hidden sm:block" ratio={r.pr / maxPr} best={r.pr === maxPr} />
      </div>
      <div role="cell" data-col="br" className="flex flex-col items-end justify-center gap-1">
        <span className="tnum text-sm sm:text-base">{r.br.toFixed(1)}%</span>
        <RatioBar className="hidden md:block" ratio={r.br / maxBr} best={r.br === maxBr} />
      </div>
      <div role="cell" data-col="trend" className={cn(MD_ONLY, "items-center justify-end")}>
        <TrendDelta value={r.trend} srLabel="Тренд" />
      </div>
    </div>
  );
});
