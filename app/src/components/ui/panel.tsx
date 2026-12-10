import * as React from "react";
import { cn } from "@/lib/utils";

/* ЕДИНАЯ ОБЁРТКА. Любой раздел/блок сайта — Panel. Своих фонов/рамок/радиусов у фич нет.
   Постоянная панель НЕ анимирует появление (законы канона). */
export function Panel({
  title, subtitle, actions, children, className, inset, as: As = "section", id,
}: {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  /** вложенная карточка внутри панели: светлее на ступень, без тени */
  inset?: boolean;
  as?: "section" | "div" | "article" | "aside";
  id?: string;
}) {
  const headingId = React.useId();
  return (
    <As
      id={id}
      aria-labelledby={title ? headingId : undefined}
      className={cn(inset ? "rounded-lg bg-surface-2 p-4" : "surface rounded-xl p-4 shadow-raised sm:p-5", className)}
    >
      {(title || actions) && (
        <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {title && <h2 id={headingId} className={cn("font-display font-bold", inset ? "text-md" : "text-lg")}>{title}</h2>}
            {subtitle && <p className="mt-0.5 text-sm text-txt-2">{subtitle}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      {children}
    </As>
  );
}

/** Заголовок раздела страницы (над панелями). */
export function SectionHeader({ title, subtitle, actions }: { title: string; subtitle?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="font-display text-2xl font-extrabold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-base text-txt-2">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
