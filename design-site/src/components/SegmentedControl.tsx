// Segmented control (radiogroup with a sliding pill). min: Xe
// Bundle line 1353.
import * as React from "react";
import { cn } from "@/lib/utils"; // min: E
import { MineBadge } from "@/components/MineBadge";

export interface SegmentedOption<T extends string = string> {
  value: T;
  label?: React.ReactNode;
  icon?: React.ReactNode;
  ariaLabel?: string;
}

interface SegmentedControlProps<T extends string = string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  label?: string;
  size?: "sm" | "md";
  className?: string;
  fullWidth?: boolean;
  /** Страничные вкладки: на ПК при «Подчёркнутые» (Дизайн-полоса) рисуются подчёркнутыми — улучшение Claude №2 */
  tabs?: boolean;
}

// min: Xe
export function SegmentedControl<T extends string = string>({
  options,
  value,
  onChange,
  label,
  size = "md",
  className,
  fullWidth,
  tabs,
}: SegmentedControlProps<T>) {
  const activeIndex = Math.max(0, options.findIndex((o) => o.value === value));
  const refs = React.useRef<(HTMLButtonElement | null)[]>([]);

  const step = (delta: number) => {
    const next = (activeIndex + delta + options.length) % options.length;
    onChange(options[next].value);
    refs.current[next]?.focus();
  };

  return (
    <div
      role="radiogroup"
      aria-label={label}
      data-tabs-var={tabs ? "" : undefined}
      className={cn(
        "glass-ctl relative grid max-w-full rounded-md border border-line-strong p-1",
        fullWidth ? "w-full" : "w-max",
        className,
      )}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowDown") {
          e.preventDefault();
          step(1);
        }
        if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
          e.preventDefault();
          step(-1);
        }
      }}
    >
      {tabs && <MineBadge n={2} abs />}
      <span
        aria-hidden="true"
        className="absolute bottom-1 left-1 top-1 rounded-[calc(var(--r-md)-4px)] bg-txt shadow-raised transition-transform duration ease"
        style={{
          width: `calc((100% - 8px) / ${options.length})`,
          transform: `translateX(${activeIndex * 100}%)`,
        }}
      />
      {options.map((opt, i) => {
        const checked = i === activeIndex;
        return (
          <button
            key={opt.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={opt.ariaLabel}
            tabIndex={checked ? 0 : -1}
            onClick={() => onChange(opt.value)}
            className={cn(
              "press relative z-[1] inline-flex min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-[calc(var(--r-md)-4px)] [--press-r:calc(var(--r-md)-4px)] px-2 font-medium sm:px-3 transition-colors duration-fast focus-visible:outline-offset-0",
              size === "sm" ? "h-8 text-sm coarse:h-10" : "h-9 text-base",
              checked ? "text-txt-inv" : "text-txt-2 hover:text-txt",
            )}
          >
            {opt.icon}
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
