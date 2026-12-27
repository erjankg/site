// "icon · value · name" stat line. min: sy. Bundle line 1451.
import * as React from "react";
import { cn } from "@/lib/utils"; // min: E
import { STAT_BY_KEY, STAT_TEXT_CLASS } from "@/data/statCatalog"; // min: mc, i5
import { StatIcon } from "./StatIcon"; // min: cn
import { loc } from "@/i18n";

// min: sy
export function StatLine({ stat, value }: { stat: string; value: React.ReactNode }) {
  const def = STAT_BY_KEY[stat];
  return (
    <div className="flex items-center gap-3">
      <StatIcon stat={stat} />
      <span className={cn("tnum w-14 font-semibold", STAT_TEXT_CLASS[def?.color ?? ""])}>{value}</span>
      <span className="text-base">{loc(def)}</span>
    </div>
  );
}
