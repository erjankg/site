// Нижняя панель нового меню (телефон): четыре кнопки. В варианте «Лупа внизу» посередине — круглая лупа, «шишка» над линией:
// нажал — круг раздвигается на всю ширину, кнопки уезжают за края, поле поднимается вместе с клавиатурой.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { lastPick, setLastPick } from "@/lib/navMemory";
import { useScrollHide } from "@/nav/useScrollHide";
import { GROUPS, groupOf, openPages, type Group } from "./groups";
import { FindPanel, useFinder } from "./FindPanel";
import { useKeyboard } from "./keyboard";

const H = 60; // высота линии
const UP = 16; // на сколько «шишка» выше линии
/** Контур панели: линия со скруглёнными краями и плавным бугром посередине. up = 0 — ровная. */
const shape = (w: number, up: number) => {
  const r = H / 2;
  const c = w / 2;
  const y = UP;
  const t = UP - up;
  return `M${r} ${y}L${c - 43} ${y}C${c - 28} ${y} ${c - 29} ${t} ${c} ${t}C${c + 29} ${t} ${c + 28} ${y} ${c + 43} ${y}L${w - r} ${y}C${w - r * 0.45} ${y} ${w} ${y + r * 0.45} ${w} ${y + r}C${w} ${y + r * 1.55} ${w - r * 0.45} ${y + H} ${w - r} ${y + H}L${r} ${y + H}C${r * 0.45} ${y + H} 0 ${y + r * 1.55} 0 ${y + r}C0 ${y + r * 0.45} ${r * 0.45} ${y} ${r} ${y}Z`;
};

export function Dock({ active, go, at, lens }: { active: string; go: (r: string) => void; at: number; /** лупа посередине */ lens: boolean }) {
  const hidden = useScrollHide(at);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const close = () => {
    setOpen(false);
    setQ("");
    input.current?.blur();
  };
  const finder = useFinder(q, go, close);
  const input = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLElement>(null);
  const [w, setW] = useState(() => Math.min(window.innerWidth - 24, 576));
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const upd = () => setW(el.clientWidth);
    upd();
    const ro = new ResizeObserver(upd);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useKeyboard(open);
  useEffect(() => {
    setOpen(false); // ушли на другую страницу — поиск закрыт
    setQ("");
  }, [at]);
  const g = groupOf(active);
  const d = useMemo(() => shape(w, lens && !open ? UP : 0), [w, lens, open]);

  // Кнопка раздела: вернуться на ту вкладку, где был («Мета» → «Тир-лист»); уже в этом разделе — наверх
  const tap = (x: Group) => {
    const pages = openPages(x);
    if (x === g) return go(active);
    const was = lastPick<string>(`tab:${x.key}`);
    go(was && pages.includes(was) ? was : pages[0]);
  };
  useEffect(() => void (g && setLastPick(`tab:${g.key}`, active)), [g, active]);

  const btn = (x: Group) => {
    const on = x === g;
    return (
      <button key={x.key} type="button" aria-current={on ? "page" : undefined} tabIndex={open ? -1 : undefined} onClick={() => tap(x)} className={cn("press dk-btn", on ? "text-txt-inv" : "text-txt-2")}>
        <x.icon className="size-[22px] shrink-0" strokeWidth={on ? 2.2 : 1.75} />
        <span>{x.label()}</span>
      </button>
    );
  };
  const half = GROUPS.length / 2;
  return (
    <>
      {open && (
        <>
          <div data-scrim="" data-own="" className="fixed inset-0 z-[27]" onClick={close} role="presentation" />
          <section aria-label="Поиск по сайту" className="dk-panel fd">
            <FindPanel q={q} setQ={setQ} go={go} close={close} finder={finder} cursor={-1} />
          </section>
        </>
      )}
      <span aria-hidden="true" data-show={open || !hidden} className="nw-veil" />
      <nav ref={box} aria-label="Разделы" data-dock="" data-open={open ? "" : undefined} data-show={open || !hidden} className="dk">
        <span aria-hidden="true" className="dk-glass" style={{ clipPath: `path("${d}")` }} />
        <svg aria-hidden="true" className="dk-edge" width={w} height={H + UP}>
          <defs>
            <linearGradient id="dk-g" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity=".34" />
              <stop offset=".5" stopColor="#fff" stopOpacity=".12" />
              <stop offset="1" stopColor="#fff" stopOpacity=".07" />
            </linearGradient>
          </defs>
          <path d={d} fill="none" stroke="url(#dk-g)" strokeWidth="1.5" />
        </svg>
        <div className="dk-clip">
          <div className="dk-side" data-side={lens ? "l" : undefined}>
            {GROUPS.slice(0, half).map(btn)}
          </div>
          <div className="dk-side" data-side={lens ? "r" : undefined}>
            {GROUPS.slice(half).map(btn)}
          </div>
        </div>
        {lens && (
          <form
            className="dk-find"
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              if (finder.list[0]) finder.open(finder.list[0]);
            }}
          >
            <button
              type="button"
              aria-label={open ? "Поиск" : "Поиск: чемпион, предмет, руна, раздел"}
              aria-expanded={open}
              onClick={() => {
                setOpen(true);
                input.current?.focus({ preventScroll: true }); // сразу в нажатии — иначе iPhone не покажет клавиатуру
              }}
              className="dk-lens"
            >
              <Search className="size-6" strokeWidth={2.1} />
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
            <button type="button" tabIndex={open ? 0 : -1} aria-label={q ? "Стереть" : "Закрыть поиск"} onClick={() => (q ? (setQ(""), input.current?.focus({ preventScroll: true })) : close())} className="press dk-x">
              <X className="size-5" />
            </button>
          </form>
        )}
      </nav>
    </>
  );
}
