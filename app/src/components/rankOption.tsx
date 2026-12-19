// Rank labels + SegmentedControl option builder. Bundle line 1451.
// min: iy (short labels), wm (long labels / aria), gc (option builder)
import { type RankKey } from "@/data/tierStats";
import { type SegmentedOption } from "./SegmentedControl";
import { RankIcon } from "./RankIcon"; // min: hc
import { cn } from "@/lib/utils";

// min: iy
export const RANK_SHORT_LABEL: Record<RankKey, string> = {
  diamond_plus: "Алмаз+",
  master_plus: "Мастер+",
  challenger: "Прет.",
  apex: "Leg Q",
  all: "Все",
};

// min: wm
export const RANK_LONG_LABEL: Record<RankKey, string> = {
  diamond_plus: "Алмаз и выше",
  master_plus: "Мастер и выше",
  challenger: "Претендент",
  apex: "Leg Q (легендарная очередь)",
  all: "Все ранги",
};

// «Leg Q» (легендарная очередь, ключ apex) везде пишется кроваво-красным. На выбранной (светлой) кнопке — темнее, чтобы читалось.
export const legQClass = (key: string, active?: boolean) => (key === "apex" ? (active ? "text-[#8e2430]" : "text-[#c2454f]") : "");
// Без иконки (подпись видна и на телефоне): «Все» и «Leg Q»
export const textOnlyRank = (key: string) => key === "all" || key === "apex";

// min: gc
export function rankOption(rank: { key: RankKey; label: string }): SegmentedOption<RankKey> {
  return {
    value: rank.key,
    ariaLabel: RANK_LONG_LABEL[rank.key],
    label: (
      <span
        title={RANK_LONG_LABEL[rank.key]}
        className="flex flex-col items-center gap-0.5 leading-none sm:flex-row sm:gap-1.5"
      >
        {textOnlyRank(rank.key) ? <span className="hidden h-[18px] sm:hidden" /> : <RankIcon rank={rank.key} size={18} />}
        {/* телефон: только иконка ранга (подпись — для экранных читалок); «Все» без иконки — текстом */}
        <span className={cn(textOnlyRank(rank.key) ? "text-sm font-semibold" : "sr-only sm:not-sr-only sm:text-sm", legQClass(rank.key))}>{RANK_SHORT_LABEL[rank.key]}</span>
      </span>
    ),
  };
}
