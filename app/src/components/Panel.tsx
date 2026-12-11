// Content panel (surface card or inset glass) with optional header. min: q. Bundle line 1448.
import * as React from "react";
import { cn } from "@/lib/utils"; // min: E

interface PanelProps {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
  inset?: boolean;
  as?: React.ElementType;
  id?: string;
}

// min: q
export function Panel({ title, subtitle, actions, children, className, inset, as: As = "section", id }: PanelProps) {
  const headingId = React.useId();
  return (
    <As
      id={id}
      data-panel={inset ? "inset" : ""}
      aria-labelledby={title ? headingId : undefined}
      className={cn(
        inset ? "glass-inset rounded-lg border border-line p-4" : "surface rounded-xl p-4 shadow-raised sm:p-5",
        className,
      )}
    >
      {(title || actions) && (
        <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {title && (
              <h2 id={headingId} className={cn("font-display font-bold", inset ? "text-md" : "text-lg")}>
                {title}
              </h2>
            )}
            {subtitle && <p className="mt-0.5 text-sm text-txt-2">{subtitle}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      {children}
    </As>
  );
}
