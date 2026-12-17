// Generic labeled slider (label · value · track). min: Gi. Bundle line 1438.
import * as SliderPrimitive from "@radix-ui/react-slider"; // $p / ec / ac / nc
import { cn } from "@/lib/utils"; // min: E
import { hapticTick as haptic } from "@/lib/press-fx"; // min: Hp

interface LabeledSliderProps {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  label?: string;
  className?: string;
}

// min: Gi
export function LabeledSlider({ value, onChange, min = 0, max = 100, step = 1, label, className }: LabeledSliderProps) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <span className="min-w-0 shrink-0 text-sm text-txt-2">{label}</span>
      <span className="tnum w-[4ch] shrink-0 text-right font-display text-lg font-bold">{value}</span>
      <SliderPrimitive.Root
        value={[value]}
        min={min}
        max={max}
        step={step}
        onValueChange={(v) => {
          if (v[0] !== value) haptic();
          onChange(v[0]);
        }}
        aria-label={label}
        className="relative flex h-11 min-w-0 flex-1 touch-none select-none items-center"
      >
        <SliderPrimitive.Track className="relative h-1.5 w-full grow overflow-hidden rounded-pill bg-surface-3">
          <SliderPrimitive.Range className="absolute h-full bg-accent" />
        </SliderPrimitive.Track>
        <SliderPrimitive.Thumb className="block size-5 rounded-pill border-2 border-accent bg-bg shadow-raised transition-shadow duration-fast hover:shadow-[0_0_0_6px_rgb(var(--accent)/0.15)] focus-visible:outline-offset-4 coarse:size-6" />
      </SliderPrimitive.Root>
    </div>
  );
}
