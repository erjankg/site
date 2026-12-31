import type { DragEvent, ReactNode } from "react";
import { cn } from "@/lib/utils"; // min: E
import { TierBadge } from "@/components/TierBadge"; // min: Qt

// min: bc
export function TierRows({ children }: { children: ReactNode }) {
  return <div className="flex flex-col">{children}</div>;
}

// min: wc
export function TierRow({
  tier,
  count,
  children,
  onDrop,
  dropOn,
}: {
  tier: string; // tier or "pool"
  count?: number;
  children: ReactNode;
  onDrop?: (e: DragEvent<HTMLDivElement>) => void;
  dropOn?: boolean;
}) {
  return (
    <div
      onDragOver={onDrop ? (o) => o.preventDefault() : undefined}
      onDrop={onDrop}
      data-tier-row={count === 0 ? "empty" : ""}
      className={cn(
        "flex items-start gap-3 border-t border-line py-3 first:border-t-0 first:pt-0 sm:gap-4",
        dropOn && "rounded-md bg-surface-2",
      )}
    >
      <div className="flex w-10 shrink-0 flex-col items-center gap-1 pt-2 sm:w-12">
        {tier === "pool" ? <span className="text-xs text-txt-3">пул</span> : <TierBadge tier={tier} />}
        {count !== undefined && <span className="tnum text-xs text-txt-3">{count}</span>}
      </div>
      <div data-tier-items="" className="flex min-h-[64px] min-w-0 flex-1 flex-wrap gap-2">{children}</div>
    </div>
  );
}
