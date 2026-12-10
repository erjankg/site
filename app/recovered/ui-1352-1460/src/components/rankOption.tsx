// Rank labels + SegmentedControl option builder. Bundle line 1451.
// min: iy (short labels), wm (long labels / aria), gc (option builder)
import type { RankKey } from "@/data/tierStats";
import type { SegmentedOption } from "./SegmentedControl";
import { RankIcon } from "./RankIcon"; // min: hc

// min: iy
export const RANK_SHORT_LABEL: Record<RankKey, string> = {
  diamond_plus: "Алмаз+",
  master_plus: "Мастер+",
  challenger: "Прет.",
  apex: "Апекс",
  all: "Все",
};

// min: wm
export const RANK_LONG_LABEL: Record<RankKey, string> = {
  diamond_plus: "Алмаз и выше",
  master_plus: "Мастер и выше",
  challenger: "Претендент",
  apex: "Апекс (высший)",
  all: "Все ранги",
};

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
        {rank.key === "all" ? <span className="hidden h-[18px] sm:hidden" /> : <RankIcon rank={rank.key} size={18} />}
        <span className={rank.key === "all" ? "text-sm" : "text-[10px] sm:text-sm"}>{RANK_SHORT_LABEL[rank.key]}</span>
      </span>
    ),
  };
}
