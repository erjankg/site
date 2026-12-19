// Верхняя навигация ПК (≥600px): логотип, основные разделы, «Ещё ▾», поиск (Ctrl K и "/"), патч/данные.
// Варианты: "top" — одна полоса; "two" — вторая строка с разделами группы «Инструменты».
// Улучшение Claude №1 (см. src/lib/mine.ts).
import { useEffect, useRef, useState } from "react";
import { ChevronDown, CircleUser } from "lucide-react";
import { cn } from "@/lib/utils"; // min: E
import { useDataDateLabel } from "@/live/tierRows";
import { SearchField as SearchInput } from "@/components/SearchField"; // min: Jt
import { SearchHits, useSiteSearch } from "@/app/TopBar";
import { MineBadge } from "@/app/lab";
import { SECTIONS } from "./sections";
import { MORE_FOOTER } from "./navConfig";
import { isHidden } from "./hidden";

const byKey = (k: string) => SECTIONS.find((s) => s.key === k)!;
// Основные ссылки (первые ~6) — реальные маршруты из SECTIONS
const PRIMARY = ["champions", "winrate", "stats", "items", "runes", "tiers"].map(byKey);
// Скрытые разделы (nav/hidden.ts) в SECTIONS отсутствуют → byKey даёт undefined, такие убираем.
const MORE = [
  ...["calc", "draft", "map", "patch", "tournaments"].map(byKey),
  byKey("coach"),
  byKey("users"),
  ...(isHidden("profile") ? [] : [{ key: "profile", label: "Профиль", icon: CircleUser }]),
].filter(Boolean);
// Вариант «две строки»: верхняя строка — главные разделы, вторая — группа «Инструменты»
const TWO_TOP = ["champions", "winrate", "stats", "tiers"].map(byKey);
const TWO_TOOLS = SECTIONS.filter((s) => s.group === "tools");
const TWO_MORE = [
  byKey("patch"),
  byKey("tournaments"),
  byKey("users"),
  ...(isHidden("profile") ? [] : [{ key: "profile", label: "Профиль", icon: CircleUser }]),
].filter(Boolean);

export function TopNav({ active, go, two }: { active: string; go: (r: string) => void; two: boolean }) {
  const DATA_DATE = useDataDateLabel() || "—";
  const { query, setQuery, inputRef, hits } = useSiteSearch();
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        btn.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  useEffect(() => setOpen(false), [active]);

  const primary = two ? TWO_TOP : PRIMARY;
  const more = two ? TWO_MORE : MORE;
  const toolsActive = TWO_TOOLS.some((s) => s.key === active);
  const moreActive = more.some((s) => s.key === active) || (!two && active === "sitemap");

  const link = (s: { key: string; label: string; icon?: unknown }, hideBelowMd = false) => (
    <a
      key={s.key}
      href={`#${s.key}`}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        go(s.key);
      }}
      aria-current={active === s.key ? "page" : undefined}
      className={cn("wr-nav-link press", hideBelowMd && "wr-hide-md")}
    >
      {s.label}
    </a>
  );

  return (
    <header data-wr-topnav="" className="wr-topnav hidden sm:block short:hidden">
      <div className="wr-topnav-row">
        <a
          href="#winrate"
          onClick={(e) => {
            e.preventDefault();
            go("winrate");
          }}
          className="press flex shrink-0 items-center gap-2 rounded-md pr-1"
          aria-label="PRO-WILDRIFT — на главную"
        >
          <span
            aria-hidden="true"
            className="grid size-7 shrink-0 place-items-center rounded-sm bg-txt font-display text-sm font-extrabold text-txt-inv"
          >
            P
          </span>
          <span className="hidden whitespace-nowrap font-display font-extrabold tracking-tight lg:inline">PRO-WILDRIFT</span>
        </a>
        <nav aria-label="Разделы" className="flex min-w-0 items-center gap-0.5">
          {primary.map((s, i) => link(s, !two && i >= 3))}
          {two && (
            <span className="wr-nav-link wr-nav-static" data-active={toolsActive || undefined}>
              Инструменты
            </span>
          )}
          <div ref={wrap} className="relative">
            <button
              ref={btn}
              type="button"
              aria-haspopup="menu"
              aria-expanded={open}
              onClick={() => setOpen((o) => !o)}
              data-active={moreActive || undefined}
              className="wr-nav-link press"
            >
              Ещё
              <ChevronDown aria-hidden="true" className={cn("size-4 transition-transform duration-fast", open && "rotate-180")} />
            </button>
            {open && (
              <div role="menu" aria-label="Ещё" className="wr-glass-pop absolute left-0 top-full z-40 mt-2 w-60 rounded-lg p-1.5">
                {!two &&
                  PRIMARY.slice(3).map((s) => (
                    <a
                      key={s.key}
                      role="menuitem"
                      href={`#${s.key}`}
                      aria-current={active === s.key ? "page" : undefined}
                      className="wr-menu-item wr-only-narrow"
                      onClick={() => setOpen(false)}
                    >
                      <s.icon aria-hidden="true" className="size-4 shrink-0" />
                      {s.label}
                    </a>
                  ))}
                {more.map((s) => (
                  <a
                    key={s.key}
                    role="menuitem"
                    href={`#${s.key}`}
                    aria-current={active === s.key ? "page" : undefined}
                    className="wr-menu-item"
                    onClick={() => setOpen(false)}
                  >
                    <s.icon aria-hidden="true" className="size-4 shrink-0" />
                    {s.label}
                  </a>
                ))}
                <div className="my-1 border-t border-line" />
                {MORE_FOOTER.map(([k, label, Icon]) => (
                  <a key={k} role="menuitem" href={`#${k}`} aria-current={active === k ? "page" : undefined} className="wr-menu-item" onClick={() => setOpen(false)}>
                    <Icon aria-hidden="true" className="size-4 shrink-0" />
                    {label}
                  </a>
                ))}
              </div>
            )}
          </div>
        </nav>
        <MineBadge n={1} className="shrink-0" />
        <div className="relative ml-auto flex min-w-0 flex-1 items-center justify-end gap-3">
          <a href="#sitemap" className="hidden whitespace-nowrap text-sm text-txt-3 hover:text-txt lg:block">
            Патч 7.3f<span className="hidden xl:inline"> · данные {DATA_DATE}</span>
          </a>
          <div className="relative w-full min-w-[140px] max-w-[300px]">
            <SearchInput
              ref={inputRef}
              label="Поиск по сайту"
              placeholder="Чемпион, предмет, руна…"
              value={query}
              onValueChange={setQuery}
              shortcut="Ctrl K"
              className="[&_input]:h-10"
            />
            <SearchHits
              hits={hits}
              go={go}
              inputRef={inputRef}
              setQuery={setQuery}
              className="wr-glass-pop absolute right-0 top-full z-40 mt-2 flex w-[min(360px,90vw)] flex-col gap-0.5 rounded-lg p-2"
            />
          </div>
        </div>
      </div>
      {two && (
        <div className="wr-topnav-row wr-topnav-row2">
          <nav aria-label="Инструменты" className="flex min-w-0 items-center gap-0.5 overflow-x-auto">
            {TWO_TOOLS.map((s) => (
              <a
                key={s.key}
                href={`#${s.key}`}
                onClick={(e) => {
                  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                  e.preventDefault();
                  go(s.key);
                }}
                aria-current={active === s.key ? "page" : undefined}
                className="wr-nav-link wr-nav-sub press"
              >
                <s.icon aria-hidden="true" className="size-4 shrink-0" />
                {s.label}
              </a>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}
