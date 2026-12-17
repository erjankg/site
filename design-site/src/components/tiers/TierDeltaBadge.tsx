// min: Ed — ▲/▼/NEW badge comparing to previous tier snapshot
import { cn } from "@/lib/utils"; // min: E
import { tierDelta } from "@/data/tiers"; // min: h5
import { PREV_SNAPSHOT_LABEL as PREV_DATE } from "@/data/winrates"; // min: _s

export function TierDeltaBadge({
  r: e,
  className: a,
}: {
  r: { tier: string; prevTier?: string | null };
  className?: string;
}) {
  const n = tierDelta(e);
  if (n.k === "same") return null;
  const title =
    n.k === "new"
      ? `Новый в тир-листе (с ${PREV_DATE})`
      : `${n.k === "up" ? "Поднялся" : "Упал"} с ${e.prevTier} (снимок ${PREV_DATE})`;
  return (
    <span
      title={title}
      className={cn(
        "tnum inline-flex h-4 items-center rounded-[4px] px-1 text-[10px] font-bold leading-none",
        n.k === "up" ? "bg-good text-[rgb(10_20_12)]" : n.k === "down" ? "bg-bad text-white" : "bg-blue text-white",
        a,
      )}
    >
      {n.k === "new" ? "NEW" : `${n.k === "up" ? "▲" : "▼"}${n.n > 1 ? n.n : ""}`}
    </span>
  );
}
