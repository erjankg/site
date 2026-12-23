// Page/section header: H1 + subtitle, actions and meta on the right. min: wa. Bundle line 1448.
import * as React from "react";

interface SectionHeaderProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  meta?: React.ReactNode;
}

// min: wa
export function SectionHeader({ title, subtitle, actions, meta }: SectionHeaderProps) {
  return (
    <div data-sh="" className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
      <div data-sh-text="" className="min-w-0">
        <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>
        {false && subtitle && (
          <p data-sh-sub="" className="mt-1 text-base text-txt-2">
            {subtitle}
          </p>
        )}
      </div>
      {(actions || meta) && (
        <div data-sh-act="" className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-2">
          {actions}
          {false && meta && <span className="tnum ml-auto shrink-0 text-xs text-txt-3">{meta}</span>}
        </div>
      )}
    </div>
  );
}
