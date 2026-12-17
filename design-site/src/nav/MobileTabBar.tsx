// min: eS — нижний таб-бар (мобилка): Чемпионы, Предметы, [Винрейт|Статы], Тир-лист, Ещё (лист разворачивается вверх)
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils"; // min: E
import { Ellipsis as MoreIcon } from "lucide-react"; // min: L2
import { NAV_LEFT, NAV_RIGHT, NAV_TABLES, NAV_BAR_ROUTES, type NavItem } from "./navConfig"; // min: Q5, V5, Ud, Y9
import { MoreFull } from "./MoreFull";

export function MobileTabBar({ active, go }: { active: string; go: (r: string) => void }) {
  const [open, setOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  // высота таб-бара нужна, чтобы лист «Ещё» заканчивался прямо над ним (бар остаётся видимым)
  useEffect(() => {
    const el = navRef.current;
    if (!el) return;
    const set = () => document.documentElement.style.setProperty("--wr-nav-h", `${el.offsetHeight}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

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
      {open && <MoreFull active={active} go={go} close={() => setOpen(false)} />}
      <nav
        ref={navRef}
        aria-label="Разделы"
        className="topbar-veil pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line sm:hidden short:hidden"
      >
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
              <MoreIcon className="size-5" strokeWidth={1.75} />
            </span>
            Ещё
          </button>
        </div>
      </nav>
    </>
  );
}
