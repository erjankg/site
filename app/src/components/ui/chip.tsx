import * as React from "react";
import { cn } from "@/lib/utils";

/* Чип-фильтр: иконка + подпись + счётчик. Выбранный = светлая заливка (не цветная рамка).
   collapse — подпись прячется в sr-only, если контейнеру не хватает места
   (родитель с классом @container; порог 36rem). Счётчик фиксированной ширины → не прыгает. */
export function Chip({
  active, onClick, icon, children, count, collapse, title, className,
}: {
  active: boolean;
  onClick: () => void;
  icon?: React.ReactNode;
  children: React.ReactNode;
  count?: number;
  collapse?: boolean;
  title?: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      title={title}
      className={cn(
        "press inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-sm border text-base [--press-r:var(--r-sm)]",
        collapse && icon ? "w-10 px-0 @[36rem]:w-auto @[36rem]:px-3" : "px-3",
        active ? "border-transparent bg-txt text-txt-inv" : "border-line text-txt-2 hover:border-line-strong hover:text-txt",
        className
      )}
    >
      {icon}
      <span className={cn(collapse && icon && "sr-only @[36rem]:not-sr-only")}>{children}</span>
      {count !== undefined && (
        <span className={cn("tnum min-w-[2ch] text-right text-sm", collapse && icon && "hidden @[36rem]:inline", active ? "text-txt-inv opacity-60" : "text-txt-3")}>
          {count}
        </span>
      )}
    </button>
  );
}
