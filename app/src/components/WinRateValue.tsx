// Bundle line 1449.
import { cn } from "@/lib/utils"; // min: E
import { fix } from "@/look/parts";

// Winrate % colored good/bad around 50% (±0.5). min: Lt
export function WinRateValue({ value, className, digits = 1 }: { value: number; className?: string; digits?: number }) {
  const color = value > 50.5 ? "text-good" : value < 49.5 ? "text-bad" : "text-txt";
  return (
    <span className={cn("tnum font-semibold", color, className)}>
      {fix(value, digits)}%
    </span>
  );
}
