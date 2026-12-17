// Bundle line 1449.
import { ArrowDown, ArrowUp, Minus } from "lucide-react"; // min: ll, dl, Op
import { cn } from "@/lib/utils"; // min: E

// Signed delta with arrow. Uses U+2212 minus. min: _6
export function TrendDelta({
  value,
  unit = "",
  className,
  srLabel,
}: {
  value: number;
  unit?: string;
  className?: string;
  srLabel?: string;
}) {
  const Icon = value > 0 ? ArrowUp : value < 0 ? ArrowDown : Minus;
  const color = value > 0 ? "text-good" : value < 0 ? "text-bad" : "text-txt-3";
  const text = `${value > 0 ? "+" : value < 0 ? "−" : ""}${Math.abs(value)}${unit}`;
  return (
    <span
      className={cn("tnum inline-flex items-center gap-0.5 text-sm font-medium", color, className)}
      aria-label={srLabel ? `${srLabel}: ${text}` : undefined}
    >
      <Icon aria-hidden="true" className="size-3.5" strokeWidth={2.4} />
      {text}
    </span>
  );
}
