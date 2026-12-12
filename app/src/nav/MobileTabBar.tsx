// min: eS — нижний таб-бар (мобилка): Чемпионы, Предметы, [Винрейт|Статы], Тир-лист, Ещё (лист разворачивается вверх)
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils"; // min: E
import { Ellipsis as MoreIcon } from "lucide-react"; // min: L2
import { NAV_LEFT, NAV_RIGHT, NAV_TABLES, NAV_BAR_ROUTES, type NavItem } from "./navConfig"; // min: Q5, V5, Ud, Y9
import { MoreSheet } from "./MoreSheet"; // min: Z9
import { MoreFull, MoreVariantPicker, useMoreVariant } from "./MoreFull";
import { LayoutGrid } from "lucide-react";

export function MobileTabBar({ active, go }: { active: string; go: (r: string) => void }) {
  const [open, setOpen] = useState(false);
  const mv = useMoreVariant();
  const full = mv.v !== "sheet";

  // Внешнее открытие листа: window.dispatchEvent(new Event("wr-more-open"))
  useEffect(() => {
    const p = () => setOpen(true);
    window.addEventListener("wr-more-open", p);
    return () => window.removeEventListener("wr-more-open", p);
  }, []);
  useEffect(() => {
    if (!open) return;
    const p = (c: KeyboardEvent) => c.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", p);
    return () => document.removeEventListener("keydown", p);
  }, [open]);

  const inMore = !NAV_BAR_ROUTES.includes(active);
  const base = "press group flex h-14 min-w-0 flex-col items-center justify-center gap-0.5 rounded-md text-[11px]";
  const iconBox = () => "grid h-6 place-items-center";
  const state = (on: boolean) =>
    on ? "bg-[rgb(255_255_255/0.12)] text-txt" : "text-txt-3 hover:bg-[rgb(255_255_255/0.05)] hover:text-txt-2";
  const tab = ([route, label, Icon]: NavItem) => (
    <button
      key={route}
      type="button"
      aria-current={active === route ? "page" : undefined}
      onClick={() => {
        setOpen(false);
        go(route);
      }}
      className={cn(base, "transition-colors", state(active === route))}
    >
      <span className={iconBox()}>
        <Icon className="size-5" strokeWidth={active === route ? 2.2 : 1.75} />
      </span>
      <span className="max-w-full truncate">{label}</span>
    </button>
  );

  return (
    <>
      <MoreVariantPicker m={mv} />
      {open && full && <MoreFull variant={mv.v as "full" | "tools"} active={active} go={go} close={() => setOpen(false)} pad={mv.done !== "1"} />}
      {open && !full && <div className="fixed inset-0 z-[25] bg-black/40 sm:hidden short:hidden" onClick={() => setOpen(false)} />}
      <nav
        aria-label="Разделы"
        className="topbar-veil pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line sm:hidden short:hidden"
      >
        {open && !full && (
          <div className="wr-sheet-in max-h-[calc(100dvh-120px)] overflow-y-auto overscroll-contain border-b border-line px-3 pb-3 pt-2">
            <div className="mx-auto mb-2 h-1 w-10 rounded-pill bg-line-strong" aria-hidden="true" />
            <MoreSheet active={active} go={go} close={() => setOpen(false)} />
          </div>
        )}
        <div className="grid grid-cols-[1fr_1fr_2.1fr_1fr_1fr] items-center gap-0.5 px-1.5 py-1.5">
          {NAV_LEFT.map(tab)}
          <div
            role="group"
            aria-label="Таблицы чемпионов"
            className="glass-ctl mx-0.5 grid h-14 grid-cols-2 overflow-hidden rounded-lg p-1"
          >
            {NAV_TABLES.map(([route, label, Icon], u) => {
              const on = active === route;
              return (
                <button
                  key={route}
                  type="button"
                  aria-current={on ? "page" : undefined}
                  onClick={() => {
                    setOpen(false);
                    go(route);
                  }}
                  className={cn(
                    "press relative flex min-w-0 flex-col items-center justify-center gap-0.5 rounded-md text-[11px] transition-colors",
                    on ? "bg-txt text-txt-inv" : "text-txt-2 hover:bg-[rgb(255_255_255/0.06)]",
                    u === 0 &&
                      !on &&
                      active !== NAV_TABLES[1][0] &&
                      "after:absolute after:right-0 after:top-2.5 after:h-7 after:w-px after:bg-line-strong",
                  )}
                >
                  <Icon className="size-5" strokeWidth={on ? 2.2 : 1.75} />
                  <span className="max-w-full truncate">{label}</span>
                </button>
              );
            })}
          </div>
          {NAV_RIGHT.map(tab)}
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((p) => !p)}
            className={cn(base, "transition-colors", state(open || inMore))}
          >
            <span className={iconBox()}>
              {mv.v === "tools" ? <LayoutGrid className="size-5" strokeWidth={1.75} /> : <MoreIcon className="size-5" strokeWidth={1.75} />}
            </span>
            {mv.v === "tools" ? "Инструм." : "Ещё"}
          </button>
        </div>
      </nav>
    </>
  );
}
