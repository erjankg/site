import * as React from "react";
import { cn } from "@/lib/utils";

/* Сегменты со скользящей пилюлей (вкладки-виды, ранги, стороны).
   Ширины сегментов РАВНЫЕ (grid), пилюля едет transform-ом → ничего не пересчитывается
   и соседние элементы не двигаются. Стрелки ←/→ переключают (как радио-группа). */
export interface SegmentOption<T extends string> { value: T; label: React.ReactNode; icon?: React.ReactNode; ariaLabel?: string }

export function Segmented<T extends string>({
  options, value, onChange, label, size = "md", className, fullWidth,
}: {
  options: SegmentOption<T>[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  size?: "sm" | "md";
  className?: string;
  fullWidth?: boolean;
}) {
  const idx = Math.max(0, options.findIndex((o) => o.value === value));
  const refs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const move = (d: number) => {
    const next = (idx + d + options.length) % options.length;
    onChange(options[next].value);
    refs.current[next]?.focus();
  };
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn(
        "relative grid max-w-full rounded-md bg-surface-3 p-1",
        fullWidth ? "w-full" : "w-max",
        className
      )}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); move(1); }
        if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); move(-1); }
      }}
    >
      <span
        aria-hidden="true"
        className="absolute bottom-1 left-1 top-1 rounded-[calc(var(--r-md)-4px)] bg-surface-1 shadow-raised transition-transform duration ease"
        style={{ width: `calc((100% - 8px) / ${options.length})`, transform: `translateX(${idx * 100}%)` }}
      />
      {options.map((o, i) => {
        const on = i === idx;
        return (
          <button
            key={o.value}
            ref={(el) => { refs.current[i] = el; }}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={o.ariaLabel}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={cn(
              "relative z-[1] inline-flex min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-[calc(var(--r-md)-4px)] px-2 font-medium sm:px-3 transition-colors duration-fast focus-visible:outline-offset-0",
              size === "sm" ? "h-8 text-sm coarse:h-10" : "h-9 text-base",
              on ? "text-txt" : "text-txt-2 hover:text-txt"
            )}
          >
            {o.icon}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
