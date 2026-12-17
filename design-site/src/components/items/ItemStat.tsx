// min: w5 — one item stat line (compact in tooltip, full StatRow on item page)
import { StatIcon } from "@/components/StatIcon"; // min: cn
import { StatLine as StatRow } from "@/components/StatLine"; // min: sy
import { STAT_FORMATTERS } from "@/data/statFormatters"; // min: vt

export function ItemStat({ k: e, v: a, small: n }: { k: string; v: number; small?: boolean }) {
  const t = STAT_FORMATTERS[e];
  return n ? (
    <span className="flex items-center gap-2">
      <StatIcon stat={t.stat} size={14} />
      <span className="tnum font-semibold">{t.fmt(a)}</span>
    </span>
  ) : (
    <StatRow stat={t.stat} value={t.fmt(a)} />
  );
}
