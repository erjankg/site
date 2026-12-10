// Skeleton placeholder block. min: ey. Bundle line 1449.
import { cn } from "@/lib/utils"; // min: E

// min: ey
export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn("block rounded-sm bg-surface-3", className)} />;
}
