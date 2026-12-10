// Champion level slider 1..15 with tick marks. min: eo. Bundle line 1438.
// Radix Slider parts: $p = Root, ec = Track, ac = Range, nc = Thumb.
import * as SliderPrimitive from "@radix-ui/react-slider";
import { cn } from "@/lib/utils"; // min: E
import { haptic } from "@/lib/haptic"; // min: Hp (EXTERNAL — defined outside this range; called on each value change)

interface LevelSliderProps {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  label?: string;
  className?: string;
}

// min: eo
export function LevelSlider({ value, onChange, min = 1, max = 15, label = "Уровень", className }: LevelSliderProps) {
  const ticks = Array.from({ length: max - min + 1 }, (_, i) => i + min);
  return (
    <div className={cn("flex items-center gap-4", className)}>
      <span className="text-sm text-txt-2">{label}</span>
      <span className="tnum w-[2ch] text-right font-display text-xl font-bold">{value}</span>
      <div className="relative flex-1">
        <SliderPrimitive.Root
          value={[value]}
          min={min}
          max={max}
          step={1}
          onValueChange={(v) => {
            if (v[0] !== value) haptic();
            onChange(v[0]);
          }}
          aria-label={label}
          className="relative flex h-11 w-full touch-none select-none items-center"
        >
          <SliderPrimitive.Track className="relative h-1.5 w-full grow overflow-hidden rounded-pill bg-surface-3">
            <SliderPrimitive.Range className="absolute h-full bg-accent" />
          </SliderPrimitive.Track>
          <SliderPrimitive.Thumb className="block size-5 rounded-pill border-2 border-accent bg-bg shadow-raised transition-shadow duration-fast hover:shadow-[0_0_0_6px_rgb(var(--accent)/0.15)] focus-visible:outline-offset-4" />
        </SliderPrimitive.Root>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[10px] top-[30px] flex justify-between"
        >
          {ticks.map((t) => (
            <span key={t} className={cn("h-1 w-px", t <= value ? "bg-txt-3" : "bg-line-strong")} />
          ))}
        </div>
      </div>
    </div>
  );
}
