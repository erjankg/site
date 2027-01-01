// Верх страницы в новом меню (телефон): соседние разделы крупными вкладками вместо заголовка, справа — профиль.
// Вкладки переключаются нажатием и свайпом. В варианте «Лупа сверху» рядом с профилем — лупа: поле раздвигается на весь ряд.
import { useEffect, useRef, useState, type RefObject } from "react";
import { CircleUser, Search, X } from "lucide-react";
import { PickSheet } from "@/look/parts";
import { groupOf, MINE, openPages, OWNER, pageName } from "./groups";
import { FindPanel, useFinder } from "./FindPanel";
import { useKeyboard } from "./keyboard";
import { useSwipe } from "./swipe";

export function TopRow({ active, go, lens, page }: { active: string; go: (r: string) => void; /** лупа сверху */ lens: boolean; /** что двигать свайпом */ page: RefObject<HTMLElement> }) {
  const g = groupOf(active);
  const pages = g ? openPages(g) : [];
  useSwipe(page, pages, active, go);
  const [me, setMe] = useState(false);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const close = () => {
    setOpen(false);
    setQ("");
    input.current?.blur();
  };
  const finder = useFinder(q, go, close);
  useKeyboard(open);
  const box = useRef<HTMLDivElement>(null);
  const [top, setTop] = useState(0);
  useEffect(() => {
    if (open) setTop(box.current?.getBoundingClientRect().bottom ?? 0);
  }, [open]);
  const mine = [...MINE.map((m) => ({ key: m.key, Icon: m.icon })), ...OWNER.map((o) => ({ key: o[0], Icon: o[2] }))];
  return (
    <>
      {open && (
        <>
          <div data-scrim="" data-own="" className="fixed inset-0 z-[27]" onClick={close} role="presentation" />
          <section aria-label="Поиск по сайту" className="fd tt-panel" style={{ ["--tt" as string]: `${Math.round(top) + 8}px` }}>
            <FindPanel q={q} setQ={setQ} go={go} close={close} finder={finder} cursor={-1} />
          </section>
        </>
      )}
      <div ref={box} className="tt" data-open={open ? "" : undefined}>
        <div role="tablist" aria-label={g?.label()} className="tt-tabs">
          {pages.map((p) => (
            <button key={p} type="button" role="tab" aria-selected={p === active} tabIndex={open ? -1 : undefined} onClick={() => go(p)} className="tt-tab">
              {pageName(p)}
            </button>
          ))}
        </div>
        {lens && (
          <form
            className="tt-find"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              if (finder.list[0]) finder.open(finder.list[0]);
            }}
          >
            <button
              type="button"
              aria-label="Поиск: чемпион, предмет, руна, раздел"
              aria-expanded={open}
              onClick={() => {
                setOpen(true);
                input.current?.focus({ preventScroll: true });
              }}
              className="tt-lens"
            >
              <Search className="size-5" strokeWidth={2.1} />
            </button>
            <input
              ref={input}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onFocus={() => setOpen(true)}
              tabIndex={open ? 0 : -1}
              type="text"
              inputMode="search"
              enterKeyHint="search"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              placeholder="Найти чемпиона, предмет…"
              aria-label="Поиск по сайту"
            />
            <button type="button" tabIndex={open ? 0 : -1} aria-label={q ? "Стереть" : "Закрыть поиск"} onClick={() => (q ? (setQ(""), input.current?.focus({ preventScroll: true })) : close())} className="press tt-x">
              <X className="size-5" />
            </button>
          </form>
        )}
        <button type="button" aria-label="Профиль, пользователи, настройки" aria-haspopup="dialog" tabIndex={open ? -1 : undefined} onClick={() => setMe(true)} className="press tt-me">
          <CircleUser className="size-[22px]" strokeWidth={1.75} />
        </button>
      </div>
      {me && (
        <PickSheet
          title="Профиль и сайт"
          cols="grid-cols-1"
          value={active}
          list={mine.map(({ key, Icon }) => ({ key, label: pageName(key), face: <Icon className="size-[22px]" strokeWidth={1.75} /> }))}
          onPick={go}
          onClose={() => setMe(false)}
        />
      )}
    </>
  );
}
