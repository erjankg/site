// min: Ed — ▲/▼/NEW badge comparing to previous tier snapshot
import { cn } from "@/lib/utils"; // min: E
import { tierDelta } from "@/data/tiers"; // min: h5

export function TierDeltaBadge({
  r: e,
  className: a,
}: {
  r: { tier: string; prevTier?: string | null; prevDate?: string };
  className?: string;
}) {
  const n = tierDelta(e);
  if (n.k === "same") return null;
  // Без прошлого снимка (prevTier пуст) значок не показываем — «NEW» был бы неправдой.
  if (n.k === "new") return null;
  const title = `${n.k === "up" ? "Поднялся" : "Упал"} с ${e.prevTier}${e.prevDate ? ` (было ${e.prevDate})` : ""}`;
  return (
    <span
      title={title}
      className={cn(
        "tnum inline-flex h-4 items-center rounded-[4px] px-1 text-xs font-bold leading-none",
        n.k === "up" ? "bg-good text-[rgb(10_20_12)]" : "bg-bad text-[rgb(46_10_8)]",
        a,
      )}
    >
      {`${n.k === "up" ? "▲" : "▼"}${n.n > 1 ? n.n : ""}`}
    </span>
  );
}
