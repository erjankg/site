// Column header sort button (inline or stacked icon-over-arrow). min: ym. Bundle line 1451.
import * as React from "react";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react"; // min: ll, dl, jg
import { cn } from "@/lib/utils"; // min: E

interface SortHeaderButtonProps {
  on: boolean;
  dir: number;
  onClick: () => void;
  title?: string;
  children?: React.ReactNode;
  stack?: boolean;
}

// min: ym
export function SortHeaderButton({ on, dir, onClick, title, children, stack }: SortHeaderButtonProps) {
  const arrow = on ? (
    dir < 0 ? (
      <ArrowDown className="size-3.5" />
    ) : (
      <ArrowUp className="size-3.5" />
    )
  ) : (
    <ChevronsUpDown className="size-3.5 opacity-40" />
  );
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={cn(
        "inline-flex h-9 coarse:h-11 items-center rounded-sm hover:text-txt",
        stack ? "flex-col justify-center gap-0" : "-mx-1 gap-1 px-1",
        on && "font-semibold text-txt",
      )}
    >
      {children}
      {stack ? <span data-arrow={on ? "on" : ""} className={cn("leading-none", !on && "opacity-0 sm:opacity-100")}>{arrow}</span> : arrow}
    </button>
  );
}
