// Маленькие кнопки карты и доски: видимая часть 36 px, зона нажатия 44 px. Выбранная — белая, остальные — стекло.
import * as Slider from "@radix-ui/react-slider";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Страница-сцена: весь экран минус нижнее меню телефона */
export const STAGE_PAGE = "grid w-full h-[calc(100dvh-var(--wr-nav-h,69px))] sm:h-dvh short:h-dvh overflow-hidden";

const face = (on?: boolean) => (on ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2 group-hover:text-txt");

export function IconCtl({ icon: Icon, label, hint, on, off, className, onClick }: { icon: LucideIcon; label: string; hint?: string; on?: boolean; off?: boolean; className?: string; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} aria-pressed={on} aria-disabled={off || undefined} title={hint ?? label} onClick={() => !off && onClick()} className={cn("group grid h-11 min-w-11 place-items-center", className)}>
      <span className={cn("press grid size-9 place-items-center rounded-md", face(on), off && "text-txt-3 group-hover:text-txt-3")}>
        <Icon className="size-[18px]" />
      </span>
    </button>
  );
}

export function TextCtl({ top, label, on, onClick }: { top: string; label: string; on?: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={cn("press group flex h-11 min-w-0 flex-col items-center justify-center rounded-md leading-tight", face(on))}>
      <span className="tnum text-[11px]">{top}</span>
      <span className="max-w-full truncate text-xs font-semibold">{label}</span>
    </button>
  );
}

export function TimeSlider({ value, max, step, text, onChange }: { value: number; max: number; step: number; text: string; onChange: (v: number) => void }) {
  return (
    <Slider.Root value={[value]} max={max} step={step} onValueChange={(v) => onChange(v[0])} className="relative flex h-11 min-w-0 flex-1 touch-none select-none items-center">
      <Slider.Track className="relative h-1.5 w-full overflow-hidden rounded-pill bg-surface-3">
        <Slider.Range className="absolute h-full bg-accent" />
      </Slider.Track>
      <Slider.Thumb aria-label="Минута игры" aria-valuetext={text} className="block size-5 rounded-pill border-2 border-accent bg-bg coarse:size-6" />
    </Slider.Root>
  );
}
