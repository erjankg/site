// Сцена карты: рисунок (MapBase) на всю отведённую площадь + приближение и сдвиг.
// Вид меняется напрямую через viewBox, без перерисовки React — поэтому щипок и сдвиг не тормозят.
// Один палец / левая кнопка — то, что решит страница (onDown → true), иначе сдвиг. Два пальца, колесо и правая кнопка — всегда карта.
// --u на <svg>: сколько единиц карты в одном «экранном» пикселе значка. Значки внутри <Pin> не растут при приближении.
import { forwardRef, memo, useImperativeHandle, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Scan } from "lucide-react";
import { cn } from "@/lib/utils";
import { MapBase } from "./MapBase";
import type { Pt } from "./mapModel";

const Base = memo(MapBase);
const MAX_ZOOM = 5;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** Размер значка: 30 px на телефоне … 40 px на большом экране (рисуются в сетке 32) */
const pinScale = (fit: number) => clamp(4.2 * fit, 30, 40) / 32;

export type StageHandle = {
  svg: SVGSVGElement | null;
  toLocal: (p: Pt) => Pt; // точка карты → px внутри сцены
  units: (px: number) => number; // px экрана → единицы карты
};

type Props = {
  children?: ReactNode;
  overlay?: ReactNode;
  className?: string;
  label: string;
  cursor?: string;
  structures?: boolean;
  camps?: boolean;
  onDown?: (p: Pt, e: React.PointerEvent) => boolean; // true — жест забирает страница
  onMove?: (p: Pt) => void;
  onUp?: (p: Pt) => void;
  onCancel?: () => void;
  onTap?: (p: Pt) => void; // нажатие, которое страница не забрала
};

export const MapStage = forwardRef<StageHandle, Props>(function MapStage(
  { children, overlay, className, label, cursor, structures = true, camps = true, onDown, onMove, onUp, onCancel, onTap },
  ref,
) {
  const box = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const v = useRef({ s: 0, x: 0, y: 0, w: 0, h: 0 }); // s — px на единицу карты; x,y — левый верхний угол
  const [zoomed, setZoomed] = useState(false);

  const fit = () => Math.min(v.current.w, v.current.h) / 100;
  const axis = (pos: number, vis: number) => (vis >= 100 ? (100 - vis) / 2 : clamp(pos, 0, 100 - vis));
  const set = (s: number, x: number, y: number) => {
    const { w, h } = v.current;
    const f = fit();
    if (!f) return;
    s = clamp(s, f, f * MAX_ZOOM);
    Object.assign(v.current, { s, x: axis(x, w / s), y: axis(y, h / s) });
    const el = svg.current!;
    el.setAttribute("viewBox", `${v.current.x} ${v.current.y} ${w / s} ${h / s}`);
    el.style.setProperty("--u", String(pinScale(f) / s));
    setZoomed(s > f * 1.01);
  };
  /** Масштаб s так, чтобы точка карты m оказалась под пикселем (px, py) */
  const zoomTo = (s: number, m: Pt, px: number, py: number) => {
    const c = clamp(s, fit(), fit() * MAX_ZOOM);
    set(c, m[0] - px / c, m[1] - py / c);
  };
  const local = (cx: number, cy: number): Pt => {
    const r = box.current!.getBoundingClientRect();
    return [cx - r.left, cy - r.top];
  };
  const toMap = ([px, py]: Pt): Pt => [v.current.x + px / v.current.s, v.current.y + py / v.current.s];

  useImperativeHandle(ref, () => ({
    svg: svg.current,
    toLocal: (p) => [(p[0] - v.current.x) * v.current.s, (p[1] - v.current.y) * v.current.s],
    units: (px) => px / (v.current.s || 1),
  }));

  useLayoutEffect(() => {
    const el = box.current!;
    const measure = () => {
      const { clientWidth: w, clientHeight: h } = el;
      if (!w || !h || (w === v.current.w && h === v.current.h)) return;
      const k = v.current.s ? v.current.s / fit() : 1; // приближение сохраняем при повороте экрана
      const c: Pt = v.current.s ? toMap([v.current.w / 2, v.current.h / 2]) : [50, 50];
      Object.assign(v.current, { w, h });
      zoomTo(fit() * k, c, w / 2, h / 2);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    // Колесо приближает карту и не крутит страницу (нужен не-passive обработчик)
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const p = local(e.clientX, e.clientY);
      const step = clamp(e.deltaY * (e.deltaMode ? 30 : 1), -120, 120);
      zoomTo(v.current.s * Math.exp(-step * (e.ctrlKey ? 0.01 : 0.0015)), toMap(p), p[0], p[1]);
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => {
      ro.disconnect();
      el.removeEventListener("wheel", wheel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const ptrs = useRef(new Map<number, Pt>());
  const mode = useRef<"none" | "page" | "pan" | "pinch">("none");
  const from = useRef({ p: [0, 0] as Pt, m: [0, 0] as Pt, d: 1, s: 1, moved: false });

  const down = (e: React.PointerEvent) => {
    const p = local(e.clientX, e.clientY);
    ptrs.current.set(e.pointerId, p);
    e.currentTarget.setPointerCapture(e.pointerId);
    if (ptrs.current.size === 2) {
      if (mode.current === "page") onCancel?.(); // второй палец — это приближение, начатый штрих не нужен
      const [a, b] = [...ptrs.current.values()];
      mode.current = "pinch";
      from.current = { p, m: toMap([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]), d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, s: v.current.s, moved: true };
      return;
    }
    if (ptrs.current.size > 2) return;
    const m = toMap(p);
    from.current = { p, m, d: 1, s: v.current.s, moved: false };
    mode.current = e.button === 0 && onDown?.(m, e) ? "page" : "pan";
  };
  const move = (e: React.PointerEvent) => {
    if (!ptrs.current.has(e.pointerId)) return;
    const p = local(e.clientX, e.clientY);
    ptrs.current.set(e.pointerId, p);
    const f = from.current;
    if (mode.current === "page") onMove?.(toMap(p));
    else if (mode.current === "pinch" && ptrs.current.size >= 2) {
      const [a, b] = [...ptrs.current.values()];
      zoomTo((f.s * Math.hypot(a[0] - b[0], a[1] - b[1])) / f.d, f.m, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    } else if (mode.current === "pan") {
      if (!f.moved && Math.hypot(p[0] - f.p[0], p[1] - f.p[1]) < 6) return;
      f.moved = true;
      zoomTo(v.current.s, f.m, p[0], p[1]);
    }
  };
  const up = (e: React.PointerEvent) => {
    if (!ptrs.current.delete(e.pointerId)) return;
    const was = mode.current;
    if (was === "pinch") {
      if (!ptrs.current.size) mode.current = "none"; // оставшийся палец ничего не рисует
      return;
    }
    if (ptrs.current.size) return;
    mode.current = "none";
    const m = toMap(local(e.clientX, e.clientY));
    if (e.type === "pointercancel") was === "page" && onCancel?.();
    else if (was === "page") onUp?.(m);
    else if (!from.current.moved && e.button === 0) onTap?.(m);
  };

  return (
    <div ref={box} data-map="" className={cn("relative min-h-0 min-w-0 select-none overflow-hidden bg-[rgb(10_14_12)]", className)}>
      <svg
        ref={svg}
        role="img"
        aria-label={label}
        className="absolute inset-0 block size-full touch-none"
        style={{ cursor }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onContextMenu={(e) => e.preventDefault()}
      >
        <Base showStructures={structures} showCamps={camps} />
        {children}
      </svg>
      {overlay}
      {zoomed && (
        <button
          type="button"
          aria-label="Вся карта"
          title="Вся карта"
          onClick={() => zoomTo(fit(), [50, 50], v.current.w / 2, v.current.h / 2)}
          className="press glass-ctl absolute right-2 top-2 grid size-11 place-items-center rounded-md text-txt"
        >
          <Scan className="size-5" />
        </button>
      )}
    </div>
  );
});

/** Значок постоянного экранного размера в точке карты. Внутри рисуем в пикселях, сетка 32×32 с центром в нуле. */
export function Pin({ at, children, ...rest }: { at: Pt; children: ReactNode } & React.SVGProps<SVGGElement>) {
  return (
    <g transform={`translate(${at[0]} ${at[1]})`} {...rest}>
      <g style={{ transform: "scale(var(--u))" }}>{children}</g>
    </g>
  );
}
