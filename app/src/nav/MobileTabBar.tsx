// Телефон: «таблетка» — плавающая панель снизу на всю ширину: 4 любимых раздела + «Всё» (решение Эржана, вид «Широкая»).
// Белая «пилюля» под открытым разделом переезжает к нажатому. Панель прячется при прокрутке вниз и появляется при
// прокрутке вверх (пружинкой). «Всё» — окно с поиском и сеткой всех разделов (MoreFull.tsx), там звёздочкой
// выбираются любимые. Вкладки «Ещё» больше нет. ПК не затронут.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { LayoutGrid, Palette, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { FAV_DEFAULT, FAV_KEY, FAV_MAX, NAV_ALL, navItem } from "./navConfig";
import { MoreFull } from "./MoreFull";

// Варианты анимации появления/исчезания — в макете выбираются кнопкой с палитрой; на сайте первый
const MOCK = import.meta.env.VITE_LOCAL_IMG === "1";
const ANIMS = [
  { k: "drop", l: "Капля" },
  { k: "dive", l: "Нырок" },
  { k: "wave", l: "Волна" },
  { k: "melt", l: "Растворение" },
] as const;
type Anim = (typeof ANIMS)[number]["k"];
const ANIM_KEY = "wr-pill-anim";
const readAnim = (): Anim => {
  if (!MOCK) return "drop";
  try {
    const v = localStorage.getItem(ANIM_KEY) as Anim | null;
    if (v && ANIMS.some((x) => x.k === v)) return v;
  } catch {}
  return "drop";
};

const readFav = (): string[] => {
  try {
    const v = JSON.parse(localStorage.getItem(FAV_KEY) || "null");
    if (Array.isArray(v)) return v.filter((r) => NAV_ALL.some((i) => i[0] === r)).slice(0, FAV_MAX);
  } catch {}
  return FAV_DEFAULT.filter((r) => NAV_ALL.some((i) => i[0] === r));
};
export function MobileTabBar({ active, go }: { active: string; go: (r: string) => void }) {
  const [open, setOpen] = useState(false);
  const [fav, setFav] = useState<string[]>(readFav);
  const [hidden, setHidden] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const btns = useRef<Record<string, HTMLButtonElement | null>>({});
  const [ind, setInd] = useState<{ x: number; w: number } | null>(null);

  const toggleFav = useCallback((r: string) => {
    setFav((f) => {
      const next = f.includes(r) ? f.filter((x) => x !== r) : f.length < FAV_MAX ? [...f, r] : f;
      try {
        localStorage.setItem(FAV_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  // Белая пилюля: под открытым разделом, или под «Всё», если открыто окно или раздел не в панели
  const target = open ? "__all" : fav.includes(active) ? active : "__all";
  const [geo, setGeo] = useState<Record<string, { dx: number; rank: number; i: number }>>({});
  const [anim, setAnim] = useState<Anim>(readAnim);
  const measure = useCallback(() => {
    const el = btns.current[target];
    const nav = navRef.current;
    if (!el || !nav) return setInd(null);
    setInd({ x: el.offsetLeft, w: el.offsetWidth });
    // для сжатия: насколько каждая кнопка сдвинута от центра и какая она по счёту от центра
    const mid = nav.clientWidth / 2;
    const rows = Object.entries(btns.current)
      .filter(([, b]) => b)
      .map(([k, b]) => [k, mid - (b!.offsetLeft + b!.offsetWidth / 2)] as const);
    const order = [...rows].sort((a, b) => Math.abs(a[1]) - Math.abs(b[1])).map(([k]) => k);
    const ltr = [...rows].sort((a, b) => b[1] - a[1]).map(([k]) => k); // слева направо
    setGeo(Object.fromEntries(rows.map(([k, dx]) => [k, { dx, rank: order.indexOf(k), i: ltr.indexOf(k) }])));
  }, [target]);
  // Пилюля «перетекает»: по пути растягивается на обе кнопки, потом стягивается на новую (как капля)
  const indEl = useRef<HTMLSpanElement>(null);
  const prevInd = useRef<{ x: number; w: number } | null>(null);
  useLayoutEffect(() => {
    const p = prevInd.current;
    prevInd.current = ind;
    const el = indEl.current;
    if (!el || !p || !ind || (p.x === ind.x && p.w === ind.w) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const left = Math.min(p.x, ind.x);
    const span = Math.max(p.x + p.w, ind.x + ind.w) - left;
    el.animate(
      [
        { transform: `translateX(${p.x}px) scaleY(1)`, width: `${p.w}px` },
        { transform: `translateX(${left}px) scaleY(.82)`, width: `${span}px`, offset: 0.42 },
        { transform: `translateX(${ind.x}px) scaleY(1.04)`, width: `${ind.w}px`, offset: 0.8 },
        { transform: `translateX(${ind.x}px) scaleY(1)`, width: `${ind.w}px` },
      ],
      { duration: 560, easing: "cubic-bezier(.3,.7,.2,1)" },
    );
  }, [ind]);
  useLayoutEffect(measure, [measure, fav]);
  useEffect(() => {
    // ширина кнопок меняется вместе с экраном — следим за ними
    const ro = new ResizeObserver(measure);
    Object.values(btns.current).forEach((b) => b && ro.observe(b));
    return () => ro.disconnect();
  }, [measure, fav]);

  // Высота места под таблеткой — для экранов во весь рост (карта)
  useEffect(() => {
    const el = navRef.current;
    if (!el) return;
    const set = () => document.documentElement.style.setProperty("--wr-nav-h", `${el.offsetHeight + 12}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Прячем при прокрутке вниз, показываем при прокрутке вверх и у самого верха.
  // Слушаем всё сразу: прокрутку окна и любых больших прокручиваемых блоков, а ещё движение пальца и колёсико —
  // так панель реагирует, даже если страницу крутит не окно (например, сайт открыт внутри другой страницы/превью).
  useEffect(() => {
    const pos = new WeakMap<EventTarget, number>();
    let raf = 0;
    const dir = (d: number, y: number) => {
      if (y < 60 && y >= 0) return setHidden(false);
      if (d > 0) setHidden(true);
      else if (d < 0) setHidden(false);
    };
    const onScroll = (e: Event) => {
      const t = e.target;
      const el = t === document || t === window ? document.scrollingElement || document.documentElement : (t as HTMLElement);
      if (!(el instanceof HTMLElement) || el.clientHeight < window.innerHeight * 0.5) return; // мелкие списки внутри страницы не считаем
      const y = el.scrollTop;
      const last = pos.get(el) ?? y;
      const d = y - last;
      if (Math.abs(d) < 8 && y >= 60) return;
      pos.set(el, y);
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => dir(d, y));
    };
    let ty: number | null = null;
    // screenY, а не clientY: если страницу крутит внешняя рамка, clientY стоит на месте, а screenY — нет
    const ts = (e: TouchEvent) => (ty = e.touches[0]?.screenY ?? null);
    const tm = (e: TouchEvent) => {
      const y = e.touches[0]?.screenY;
      if (ty == null || y == null) return;
      const d = ty - y; // палец вверх = листаем вниз
      if (Math.abs(d) < 14) return;
      ty = y;
      dir(d, -1);
    };
    const wh = (e: WheelEvent) => Math.abs(e.deltaY) > 4 && dir(e.deltaY, -1);
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    window.addEventListener("touchstart", ts, { passive: true });
    window.addEventListener("touchmove", tm, { passive: true });
    window.addEventListener("wheel", wh, { passive: true });
    return () => {
      document.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("touchstart", ts);
      window.removeEventListener("touchmove", tm);
      window.removeEventListener("wheel", wh);
      cancelAnimationFrame(raf);
    };
  }, []);
  useEffect(() => setHidden(false), [active]);

  // Внешнее открытие окна: window.dispatchEvent(new Event("wr-more-open"))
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

  // Первый кадр — спрятана, потом раскрывается той же анимацией, что и при прокрутке вверх
  const [booted, setBooted] = useState(false);
  useEffect(() => {
    const r = requestAnimationFrame(() => requestAnimationFrame(() => setBooted(true)));
    return () => cancelAnimationFrame(r);
  }, []);
  const show = booted && (open || !hidden);
  const maxRank = Math.max(0, ...Object.values(geo).map((g) => g.rank));
  const item = (k: string): React.CSSProperties =>
    ({ "--dx": `${geo[k]?.dx ?? 0}px`, "--rank": geo[k]?.rank ?? 0, "--maxr": maxRank, "--i": geo[k]?.i ?? 0 }) as React.CSSProperties;
  const btnBase = "press relative z-[1] flex h-12 items-center justify-center rounded-full font-medium outline-none focus-visible:ring-2 focus-visible:ring-txt/40";
  const tone = (on: boolean) => (on ? "text-txt-inv" : "text-txt-2");
  return (
    <>
      {MOCK && (
        <AnimPicker
          v={anim}
          set={(v) => {
            setAnim(v);
            try {
              localStorage.setItem(ANIM_KEY, v);
            } catch {}
            // показать сразу: спрятать и вернуть
            setHidden(true);
            setTimeout(() => setHidden(false), 900);
          }}
        />
      )}
      {open && <MoreFull active={active} go={go} close={() => setOpen(false)} fav={fav} toggleFav={toggleFav} />}
      <nav
        ref={navRef}
        aria-label="Разделы"
        data-show={show}
        data-anim={anim}
        className="wr-pill fixed inset-x-3 bottom-[max(12px,env(safe-area-inset-bottom))] z-30 flex items-center gap-1 rounded-full p-1.5 sm:hidden short:hidden"
      >
        {/* переезжающая белая пилюля */}
        {ind && (
          <span aria-hidden="true" className="wr-pill-item pointer-events-none absolute inset-0" style={item(target)}>
            <span ref={indEl} className="wr-pill-ind absolute left-0 top-1.5 h-12 rounded-full bg-txt" style={{ transform: `translateX(${ind.x}px)`, width: ind.w }} />
          </span>
        )}
        {fav.map((r) => {
          const it = navItem(r);
          if (!it) return null;
          const [, label, Icon] = it;
          const on = target === r;
          return (
            <button
              key={r}
              ref={(el) => (btns.current[r] = el)}
              type="button"
              aria-current={active === r ? "page" : undefined}
              aria-label={label}
              onClick={() => {
                setOpen(false);
                go(r);
              }}
              style={item(r)}
              className={cn(btnBase, tone(on), "wr-pill-item min-w-0 flex-1 flex-col gap-0.5 text-[10px]")}
            >
              <Icon key={on ? "on" : "off"} className={cn("size-5 shrink-0", on && "wr-pill-pop")} strokeWidth={on ? 2.2 : 1.75} />
              <span className="max-w-full truncate px-0.5">{label}</span>
            </button>
          );
        })}
        <span className="wr-pill-item mx-0.5 h-7 w-px shrink-0 bg-line-strong" aria-hidden="true" style={item("__all")} />
        <button
          ref={(el) => (btns.current["__all"] = el)}
          type="button"
          aria-expanded={open}
          aria-label={open ? "Закрыть все разделы" : "Все разделы и поиск"}
          onClick={() => setOpen((p) => !p)}
          style={item("__all")}
          className={cn(btnBase, tone(target === "__all"), "wr-pill-item w-[60px] shrink-0 flex-col gap-0.5 text-[10px]")}
        >
          <span className="relative grid size-5 place-items-center">
            <LayoutGrid className={cn("wr-pill-swap absolute size-5", open && "off")} strokeWidth={1.75} />
            <X className={cn("wr-pill-swap absolute size-5", !open && "off")} strokeWidth={2} />
          </span>
          {open ? "Закрыть" : "Всё"}
        </button>
      </nav>
    </>
  );
}

// Только макет: выбор анимации (кнопка с палитрой сверху справа). После выбора панель сама прячется и появляется.
function AnimPicker({ v, set }: { v: Anim; set: (v: Anim) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="fixed right-2 top-[max(8px,env(safe-area-inset-top))] z-[45] flex items-center gap-1 sm:hidden">
      {open && (
        <div className="glass-ctl flex gap-1 rounded-full p-1 shadow-pop">
          {ANIMS.map((x) => (
            <button key={x.k} type="button" onClick={() => set(x.k)} className={cn("press h-8 rounded-full px-2.5 text-xs font-semibold", v === x.k ? "bg-txt text-txt-inv" : "text-txt-2")}>
              {x.l}
            </button>
          ))}
        </div>
      )}
      <button type="button" onClick={() => setOpen((o) => !o)} aria-label="Анимация панели (макет)" title="Анимация панели (макет)" className="press glass-ctl grid size-9 place-items-center rounded-full text-gold shadow-pop">
        <Palette className="size-4" />
      </button>
    </div>
  );
}
