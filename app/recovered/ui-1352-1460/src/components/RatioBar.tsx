// Bundle line 1449.
import { cn } from "@/lib/utils"; // min: E

// Thin ratio bar (min 4%). min: bm
export function RatioBar({ ratio, best, className }: { ratio: number; best?: boolean; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("block h-0.5 w-14 overflow-hidden rounded-pill bg-surface-3", className)}
    >
      <span
        className={cn("block h-full rounded-pill", best ? "bg-accent" : "bg-txt-3/60")}
        style={{ width: `${Math.max(4, Math.round(ratio * 100))}%` }}
      />
    </span>
  );
}
