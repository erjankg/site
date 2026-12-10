import * as React from "react";
import { Toaster as SonnerToaster } from "sonner";
import { cn } from "@/lib/utils";

/* Пустое состояние: что не так + что сделать. */
export function EmptyState({ icon, title, hint, action }: { icon?: React.ReactNode; title: string; hint?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-line-strong px-6 py-10 text-center">
      {icon && <span className="mb-1 text-txt-3 [&_svg]:size-6">{icon}</span>}
      <p className="font-medium">{title}</p>
      {hint && <p className="max-w-sm text-sm text-txt-2">{hint}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/** Загрузка: спиннер (функциональная бесконечная анимация — разрешена). */
export function Spinner({ className, label = "Загрузка" }: { className?: string; label?: string }) {
  return (
    <span role="status" className={cn("inline-flex items-center gap-2 text-sm text-txt-2", className)}>
      <svg viewBox="0 0 24 24" className="size-4 animate-spin" aria-hidden="true">
        <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeOpacity=".2" strokeWidth="2.5" />
        <path d="M21 12a9 9 0 0 0-9-9" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      {label}
    </span>
  );
}

/** Скелет: держит ТОЧНЫЙ размер будущего контента → после загрузки ничего не прыгает. */
export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn("block rounded-sm bg-surface-3", className)} />;
}

/** Тосты: снизу справа, стопкой. Сплошная поверхность, без цвета на всём тосте. */
export function Toaster() {
  return (
    <SonnerToaster
      position="bottom-right"
      gap={8}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast: "flex w-[min(360px,calc(100vw-32px))] items-start gap-3 rounded-lg bg-pop p-4 text-base text-txt shadow-pop",
          title: "font-medium",
          description: "text-sm text-txt-2",
          actionButton: "ml-auto h-9 shrink-0 rounded-sm bg-accent px-3 text-sm font-medium text-accent-foreground",
          icon: "mt-0.5",
        },
      }}
    />
  );
}

export function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="inline-grid h-6 min-w-6 place-items-center rounded-sm border border-line-strong px-1.5 font-sans text-xs text-txt-2">{children}</kbd>;
}
