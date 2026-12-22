// Toggle chip (aria-pressed) with optional icon + count; collapses to icon-only below @[36rem].
// min: Ad. Bundle lines 1434–1435.
import * as React from "react";
import { cn } from "@/lib/utils"; // min: E

interface FilterChipProps {
  active?: boolean;
  onClick?: () => void;
  icon?: React.ReactNode;
  children?: React.ReactNode;
  count?: number;
  collapse?: boolean;
  /** Подпись только для читалок: видно иконку и число. */
  iconOnly?: boolean;
  title?: string;
  className?: string;
}

// min: Ad
export function FilterChip({ active, onClick, icon, children, count, collapse, iconOnly, title, className }: FilterChipProps) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      title={title}
      className={cn(
        "press inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-sm border text-base [--press-r:var(--r-sm)]",
        iconOnly ? "px-2.5" : collapse && icon ? "w-10 px-0 @[36rem]:w-auto @[36rem]:px-3" : "px-3",
        active ? "border-transparent bg-txt text-txt-inv" : "glass-ctl border-line-strong text-txt-2 hover:text-txt",
        className,
      )}
    >
      {icon}
      <span className={cn(iconOnly ? "sr-only" : collapse && icon && "sr-only @[36rem]:not-sr-only")}>{children}</span>
      {count !== undefined && (
        <span
          className={cn(
            "tnum min-w-[2ch] text-right text-sm",
            collapse && icon && "hidden @[36rem]:inline",
            active ? "text-txt-inv opacity-60" : "text-txt-3",
          )}
        >
          {count}
        </span>
      )}
    </button>
  );
}
