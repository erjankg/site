// Общие детали вида (стили — look.css): арт чемпиона в шапке, плитки с цифрами, числа с ровными знаками, окно выбора патча.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { SPLASH_ART } from "@/data/splashArt";
import { resolveImg, useImgPack } from "@/lib/resolveImg";
import { getLang, localeOf, fmtDateISO, type Lang } from "@/i18n";

const loose = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
const ART = Object.fromEntries(Object.entries(SPLASH_ART).map(([k, v]) => [loose(k), v]));

/** Арт чемпиона внутри шапки: справа, растворяется к тексту. Нет арта — просто стекло. */
export function ChampArt({ id, className }: { id: string; className?: string }) {
  useImgPack();
  const src = resolveImg(ART[loose(id)]);
  const [bad, setBad] = useState(false);
  useEffect(() => setBad(false), [src]);
  if (!src || src === "data:," || bad) return null;
  return (
    <span aria-hidden="true" className={cn("nw-art", className)}>
      <img src={src} alt="" decoding="async" onError={() => setBad(true)} />
    </span>
  );
}

/** Число с постоянным количеством знаков: 53,40 · 7,00 — запятые в столбце стоят ровно, точка/запятая — по языку. */
export const fix = (n: number | null | undefined, d = 2, l: Lang = getLang()) =>
  n == null ? "—" : new Intl.NumberFormat(localeOf(l), { minimumFractionDigits: d, maximumFractionDigits: d }).format(n);

/** Длинное имя (Мордекайзер, Хеймердингер): CSS ужимает буквы и даёт выйти за край ячейки — имя целиком и не мельче 12. */
export const nameFit = (n: string) => {
  const w = Math.max(...n.split(" ").map((x) => x.length));
  return w > 11 ? "xlong" : w > 9 ? "long" : w > 8 ? "mid" : "";
};

/** Имя в узкой полосе драфта на телефоне: как игроки и говорят. Полное имя — в «Оценке ИИ» и в сетке. */
const SHORT: Record<string, string> = {
  "Доктор Мундо": "Мундо", "Нуну и Виллумп": "Нуну", "Аурелион Сол": "Аурелион", "Твистед Фэйт": "Твистед", "Мисс Фортуна": "Фортуна",
  "Dr. Mundo": "Mundo", "Nunu & Willump": "Nunu", "Aurelion Sol": "Aurelion", "Twisted Fate": "Twisted", "Miss Fortune": "Fortune",
};
export const shortName = (n: string) => SHORT[n] ?? n;

/** Больше 50,5 — зелёный, меньше 49,5 — красный (как в тир-листе). */
export const wrTone = (v: number) => (v > 50.5 ? "text-good" : v < 49.5 ? "text-bad" : "text-txt");

/** Полоска винрейта: середина — 50%, вправо выше, влево ниже (край — 6 пунктов). */
export function WrBar({ v }: { v: number }) {
  const p = Math.max(-1, Math.min(1, (v - 50) / 6));
  return (
    <span aria-hidden="true" className="nw-wrbar" data-up={p >= 0 ? "" : undefined}>
      <i style={{ left: `${p < 0 ? 50 + p * 50 : 50}%`, width: `${Math.abs(p) * 50}%` }} />
    </span>
  );
}

/** Плитка с цифрой: WR, пик, бан, место. */
export function Tile({ label, value, tone, sub, children }: { label: React.ReactNode; value: React.ReactNode; tone?: string; sub?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="nw-tile">
      <dt>{label}</dt>
      <dd className={cn("tnum", tone)}>
        {value}
        {sub && <small>{sub}</small>}
      </dd>
      {children}
    </div>
  );
}

export const Chev = ({ open, className }: { open?: boolean; className?: string }) => (
  <ChevronDown aria-hidden="true" className={cn("size-4 shrink-0 transition-transform duration-fast", open && "rotate-180", className)} />
);

/** Окно выбора плиткой вместо системного списка: «Все патчи», темы «Истории карты». */
export function PickSheet({
  title,
  list,
  value,
  onPick,
  onClose,
  more,
  cols = "grid-cols-3 sm:grid-cols-4",
}: {
  title: string;
  /** face — иконка слева: тогда это строки во всю ширину, а не плитки */
  list: { key: string; label: string; sub?: string; face?: React.ReactNode; cls?: string }[];
  value: string;
  onPick: (k: string) => void;
  onClose: () => void;
  more?: React.ReactNode;
  cols?: string;
}) {
  return createPortal(
    <div data-scrim="" className="fixed inset-0 z-[80] flex items-center justify-center p-4" onClick={onClose}>
      <div role="dialog" aria-label={title} data-sheet="auto" onClick={(e) => e.stopPropagation()} className="surface scroll-thin flex max-h-[86dvh] w-full max-w-lg flex-col gap-3 overflow-y-auto rounded-xl p-4">
        <div className="flex items-center gap-2">
          <h2 className="min-w-0 flex-1 truncate font-display text-lg font-bold">{title}</h2>
          <button type="button" aria-label="Закрыть" onClick={onClose} className="press glass-ctl grid size-11 shrink-0 place-items-center rounded-md sm:size-10">
            <X className="size-5" />
          </button>
        </div>
        <div className={cn("grid gap-1.5", cols)}>
          {list.map((p) => (
            <button
              key={p.key}
              type="button"
              aria-pressed={p.key === value}
              onClick={() => {
                onPick(p.key);
                onClose();
              }}
              className={cn(
                "press flex min-w-0 rounded-md leading-tight",
                cols === "grid-cols-1" ? "h-[52px] items-center gap-3 px-3.5" : "h-12 flex-col items-center justify-center px-1",
                p.key === value ? "bg-txt text-txt-inv" : "glass-ctl text-txt",
              )}
            >
              {cols === "grid-cols-1" && <span aria-hidden="true" className="grid w-7 shrink-0 place-items-center">{p.face}</span>}
              <span className={cn("font-semibold", cols === "grid-cols-1" ? "text-base" : "text-sm", p.cls)}>{p.label}</span>
              {p.sub && <span className="text-xs opacity-60">{p.sub}</span>}
            </button>
          ))}
        </div>
        {more}
      </div>
    </div>,
    document.body,
  );
}
/** Выпадающий список прямо под кнопкой — для маленького выбора (ранги): у пальца, а не окном снизу, страница вокруг чёткая.
 *  Закрывается сам: выбрал, нажал мимо, «Назад», Esc или начал листать. */
export function DropList({
  label,
  at,
  list,
  value,
  onPick,
  onClose,
}: {
  label: string;
  /** кнопка, под которой открываемся */
  at: HTMLElement;
  list: { key: string; title: string; node: React.ReactNode }[];
  value: string;
  onPick: (k: string) => void;
  onClose: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number; width: number; up: boolean } | null>(null);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const b = at.getBoundingClientRect();
    const w = Math.max(64, b.width); // край в край с кнопкой: список — её продолжение
    const h = el.offsetHeight;
    const up = b.bottom + 6 + h > window.innerHeight - 8 && b.top - 6 - h >= 8; // снизу не помещается — открываем вверх
    setPos({
      width: w,
      left: Math.max(8, Math.min(window.innerWidth - w - 8, b.left + b.width / 2 - w / 2)),
      top: up ? b.top - 6 - h : Math.max(8, Math.min(window.innerHeight - h - 8, b.bottom + 6)),
      up,
    });
    // с клавиатуры: закрылся — фокус снова на кнопке
    return () => {
      if (el.contains(document.activeElement)) at.focus({ preventScroll: true });
    };
  }, [at]);
  const ready = !!pos;
  useEffect(() => {
    if (ready) box.current?.focus({ preventScroll: true }); // сам список, а не строка: иначе вокруг неё белая рамка
  }, [ready]);
  useEffect(() => {
    window.addEventListener("scroll", onClose, { passive: true, capture: true });
    window.addEventListener("resize", onClose);
    return () => {
      window.removeEventListener("scroll", onClose, { capture: true });
      window.removeEventListener("resize", onClose);
    };
  }, [onClose]);
  const step = (e: React.KeyboardEvent) => {
    if (e.key === "Tab") return onClose();
    const d = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const all = Array.from(box.current?.querySelectorAll<HTMLElement>("[role=option]") ?? []);
    const i = all.findIndex((x) => x === document.activeElement);
    const from = i < 0 ? all.findIndex((x) => x.getAttribute("aria-selected") === "true") : i;
    all[(from + d + all.length) % all.length]?.focus({ preventScroll: true });
  };
  return createPortal(
    // прозрачный слой: нажатие мимо закрывает список и не попадает в строку под ним
    <div data-back="" className="fixed inset-0 z-[84]" onClick={onClose} role="presentation">
      <div
        ref={box}
        role="listbox"
        tabIndex={-1}
        aria-label={label}
        data-up={pos?.up ? "" : undefined}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={step}
        className="nw-drop"
        style={pos ? { left: pos.left, top: pos.top, width: pos.width } : { visibility: "hidden" }}
      >
        {list.map((o) => (
          <button
            key={o.key}
            type="button"
            role="option"
            aria-selected={o.key === value}
            aria-label={o.title}
            title={o.title}
            onClick={() => {
              onPick(o.key);
              onClose();
            }}
            className={cn("press", o.key === value ? "bg-txt text-txt-inv" : "text-txt")}
          >
            {o.node}
          </button>
        ))}
      </div>
    </div>,
    document.body,
  );
}

/** «Точно?» перед тем, что нельзя вернуть. Белая кнопка — оставить как есть, стереть — стеклянная красная. */
export function ConfirmSheet({ title, text, yes, no, onYes, onClose }: { title: string; text: string; yes: string; no: string; onYes: () => void; onClose: () => void }) {
  return createPortal(
    <div data-scrim="" className="fixed inset-0 z-[80] flex items-center justify-center p-4" onClick={onClose} role="presentation">
      <div role="alertdialog" aria-modal="true" aria-label={title} data-sheet="auto" onClick={(e) => e.stopPropagation()} className="surface flex w-full max-w-md flex-col gap-4 rounded-xl p-5">
        <div className="flex flex-col gap-1.5">
          <h2 className="font-display text-xl font-extrabold leading-tight">{title}</h2>
          <p className="text-sm text-txt-2">{text}</p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              onYes();
              onClose();
            }}
            className="press glass-ctl h-12 rounded-md px-3 text-sm font-bold text-bad"
          >
            {yes}
          </button>
          <button type="button" autoFocus onClick={onClose} className="press h-12 rounded-md bg-txt px-3 text-sm font-bold text-txt-inv">
            {no}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export const patchTiles = (list: { patch: string; date?: string }[]) => list.map((p) => ({ key: p.patch, label: p.patch, sub: p.date ? fmtDateISO(p.date) : undefined }));

/** Ширина блока меньше px? Меряем сам блок, а не экран: на ноутбуке карточка чемпа бывает теснее, чем на планшете. */
export function useNarrow<T extends HTMLElement>(px: number) {
  const ref = useRef<T>(null);
  const [narrow, setNarrow] = useState(() => typeof window !== "undefined" && window.innerWidth < px);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const upd = () => setNarrow(el.clientWidth < px);
    upd();
    const ro = new ResizeObserver(upd);
    ro.observe(el);
    return () => ro.disconnect();
  }, [px]);
  return [ref, narrow] as const;
}

/** Ряд патчей: сколько влезает по ширине самого ряда — кнопками, остальные — в окне. Выбранный старый патч тоже виден кнопкой. */
export function PatchRow({
  list,
  value,
  onPick,
  current,
  title,
  button,
  hasMore = false,
  more,
}: {
  list: { patch: string; date?: string }[];
  value: string;
  onPick: (patch: string) => void;
  current?: string; // текущий патч — зелёная точка
  title: string; // заголовок окна
  button: React.ReactNode; // надпись кнопки, которая его открывает
  hasMore?: boolean; // кнопка нужна, даже если все патчи влезли
  more?: React.ReactNode; // низ окна: «Искать в более старых»
}) {
  const row = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(3);
  const [open, setOpen] = useState(false);
  useLayoutEffect(() => {
    const el = row.current;
    if (!el) return;
    const upd = () => setFit(Math.max(2, Math.min(8, Math.floor((el.clientWidth - (el.clientWidth < 420 ? 84 : 116)) / 92))));
    upd();
    const ro = new ResizeObserver(upd);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const at = list.findIndex((p) => p.patch === value);
  const shown = (i: number) => (at < fit ? i < fit : i < fit - 1 || i === at);
  if (!list.length && !hasMore) return null; // показывать нечего — без пустой полоски
  return (
    // обёртка меряет доступное место, сам лоток — по содержимому
    <div ref={row} className="min-w-0">
      <div data-tray="patches">
        {list.filter((_, i) => shown(i)).map((p) => (
          <button
            key={p.patch}
            type="button"
            aria-pressed={p.patch === value}
            onClick={() => onPick(p.patch)}
            className={cn("press flex min-w-0 flex-col items-center justify-center leading-tight", p.patch === value ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}
          >
            <span className="flex items-center gap-1 text-sm font-semibold">
              {p.patch}
              {p.patch === current && <span title="Текущий" className="size-1.5 rounded-full bg-good" />}
            </span>
            {p.date && <span className="text-xs opacity-70">{fmtDateISO(p.date)}</span>}
          </button>
        ))}
        {(list.length > fit || hasMore) && (
          <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" className="press glass-ctl flex shrink-0 items-center justify-center gap-0.5 text-[13px] font-semibold text-txt-2">
            {button}
            <Chev />
          </button>
        )}
      </div>
      {open && <PickSheet title={title} list={patchTiles(list)} value={value} onPick={onPick} onClose={() => setOpen(false)} more={more} />}
    </div>
  );
}
