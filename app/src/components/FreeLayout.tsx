// Редактор раскладки v2. Ключевая идея: НИКАКОГО прыжка при входе в режим.
// Вне режима блоки лежат обычным потоком (столбцом). При включении «Раскладки» мы замеряем,
// где каждый блок сейчас, и ставим его абсолютом на ТО ЖЕ место — визуально ничего не дёргается,
// дальше свободно двигаешь/тянешь за угол-сторону/скрываешь. Все кнопки — в одной плавучей панели,
// её саму можно перетащить, чтобы редактировать то, что под ней.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Copy, Eye, EyeOff, GripVertical, PencilRuler, Redo2, RotateCcw, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useEditMode, toggleEditMode, EDIT_ALLOWED } from "@/app/editMode";

export interface FBlock {
  id: string;
  title: string;
  node: React.ReactNode;
  w?: number;
  h?: number;
}
interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
  hidden?: boolean;
}
type Boxes = Record<string, Box>;

const MINW = 200;
const MINH = 90;
const SNAP = 8;
const snap = (n: number) => Math.round(n / SNAP) * SNAP;

const HANDLES: { dir: string; cls: string }[] = [
  { dir: "nw", cls: "left-0 top-0 -translate-x-1/2 -translate-y-1/2 cursor-nwse-resize" },
  { dir: "n", cls: "left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 cursor-ns-resize" },
  { dir: "ne", cls: "right-0 top-0 translate-x-1/2 -translate-y-1/2 cursor-nesw-resize" },
  { dir: "e", cls: "right-0 top-1/2 translate-x-1/2 -translate-y-1/2 cursor-ew-resize" },
  { dir: "se", cls: "right-0 bottom-0 translate-x-1/2 translate-y-1/2 cursor-nwse-resize" },
  { dir: "s", cls: "left-1/2 bottom-0 -translate-x-1/2 translate-y-1/2 cursor-ns-resize" },
  { dir: "sw", cls: "left-0 bottom-0 -translate-x-1/2 translate-y-1/2 cursor-nesw-resize" },
  { dir: "w", cls: "left-0 top-1/2 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize" },
];

function loadBoxes(key: string): Boxes | null {
  try {
    const r = localStorage.getItem(key);
    return r ? (JSON.parse(r) as Boxes) : null;
  } catch {
    return null;
  }
}

export function FreeLayout({ pageKey, blocks }: { pageKey: string; blocks: FBlock[]; normal?: React.ReactNode }) {
  const storeKey = `wr-free-${pageKey}`;
  const editOn = useEditMode();

  // boxes === null → блоки в обычном потоке. boxes !== null → свободный режим (абсолют).
  const [boxes, setBoxes] = useState<Boxes | null>(() => loadBoxes(storeKey));
  const touched = useRef<boolean>(loadBoxes(storeKey) != null); // трогал ли пользователь (тогда сохраняем)
  const [sel, setSel] = useState<string | null>(null);
  const [cw, setCw] = useState(1200);
  const [, bump] = useState(0);

  const canvasRef = useRef<HTMLDivElement>(null);
  const elRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const drag = useRef<null | { id: string; dir: string; sx: number; sy: number; ox: number; oy: number; ow: number; oh: number }>(null);
  const tbDrag = useRef<null | { sx: number; sy: number; ox: number; oy: number }>(null);
  const boxesRef = useRef(boxes);
  boxesRef.current = boxes;

  const [tbPos, setTbPos] = useState(() => ({
    x: typeof window !== "undefined" ? Math.max(8, window.innerWidth - 300) : 16,
    y: typeof window !== "undefined" ? Math.max(8, window.innerHeight - 70) : 16,
  }));

  // --- история (Назад/Вперёд) ---
  const hist = useRef<{ stack: Boxes[]; i: number }>({ stack: boxes ? [boxes] : [], i: boxes ? 0 : -1 });
  const pushHist = (snap: Boxes) => {
    const h = hist.current;
    h.stack = h.stack.slice(0, h.i + 1);
    h.stack.push(snap);
    h.i = h.stack.length - 1;
    bump((n) => n + 1);
  };
  const undo = () => {
    const h = hist.current;
    if (h.i <= 0) return;
    h.i--;
    setBoxes(h.stack[h.i]);
    bump((n) => n + 1);
  };
  const redo = () => {
    const h = hist.current;
    if (h.i >= h.stack.length - 1) return;
    h.i++;
    setBoxes(h.stack[h.i]);
    bump((n) => n + 1);
  };
  const canUndo = hist.current.i > 0;
  const canRedo = hist.current.i < hist.current.stack.length - 1;

  // Вход в режим без сохранённой раскладки → замерить текущие позиции блоков и встать абсолютом на то же место.
  useLayoutEffect(() => {
    if (!editOn || boxes != null) return;
    const cv = canvasRef.current;
    if (!cv) return;
    const cr = cv.getBoundingClientRect();
    const nb: Boxes = {};
    let y = 0;
    for (const b of blocks) {
      const el = elRefs.current[b.id];
      if (el) {
        const r = el.getBoundingClientRect();
        nb[b.id] = { x: snap(r.left - cr.left), y: snap(r.top - cr.top), w: snap(r.width), h: snap(r.height) };
      } else {
        nb[b.id] = { x: 0, y, w: b.w ?? 600, h: b.h ?? 280 };
        y += (b.h ?? 280) + 12;
      }
    }
    hist.current = { stack: [nb], i: 0 };
    setBoxes(nb);
  }, [editOn, boxes, blocks]);

  // Выход из режима, если ничего не трогали — вернуться в обычный поток (без следов).
  useEffect(() => {
    if (!editOn && boxes != null && !touched.current) {
      setBoxes(null);
      hist.current = { stack: [], i: -1 };
      bump((n) => n + 1);
    }
  }, [editOn, boxes]);

  // Сохраняем только если пользователь реально что-то двигал.
  useEffect(() => {
    if (!touched.current || !boxes) return;
    try {
      localStorage.setItem(storeKey, JSON.stringify(boxes));
    } catch {}
  }, [boxes, storeKey]);

  // ширина холста (чтобы подрезать блоки под экран)
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setCw(el.clientWidth || 1200));
    ro.observe(el);
    setCw(el.clientWidth || 1200);
    return () => ro.disconnect();
  }, [boxes]);

  // перетаскивание блоков и панели
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const tb = tbDrag.current;
      if (tb) {
        setTbPos({
          x: Math.max(4, Math.min(tb.ox + (e.clientX - tb.sx), window.innerWidth - 60)),
          y: Math.max(4, Math.min(tb.oy + (e.clientY - tb.sy), window.innerHeight - 50)),
        });
        return;
      }
      const d = drag.current;
      if (!d) return;
      const dx = e.clientX - d.sx;
      const dy = e.clientY - d.sy;
      setBoxes((bs) => {
        if (!bs) return bs;
        const cur = bs[d.id];
        if (!cur) return bs;
        if (d.dir === "move") return { ...bs, [d.id]: { ...cur, x: Math.max(0, snap(d.ox + dx)), y: Math.max(0, snap(d.oy + dy)) } };
        let x = d.ox,
          y = d.oy,
          w = d.ow,
          h = d.oh;
        if (d.dir.includes("e")) w = d.ow + dx;
        if (d.dir.includes("s")) h = d.oh + dy;
        if (d.dir.includes("w")) {
          w = d.ow - dx;
          x = d.ox + dx;
        }
        if (d.dir.includes("n")) {
          h = d.oh - dy;
          y = d.oy + dy;
        }
        if (w < MINW) {
          if (d.dir.includes("w")) x = d.ox + d.ow - MINW;
          w = MINW;
        }
        if (h < MINH) {
          if (d.dir.includes("n")) y = d.oy + d.oh - MINH;
          h = MINH;
        }
        return { ...bs, [d.id]: { ...cur, x: Math.max(0, snap(x)), y: Math.max(0, snap(y)), w: snap(w), h: snap(h) } };
      });
    };
    const onUp = () => {
      tbDrag.current = null;
      const was = drag.current;
      drag.current = null;
      if (was && boxesRef.current) pushHist(boxesRef.current);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, []);

  const startBlock = (id: string, dir: string) => (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    touched.current = true;
    setSel(id);
    const b = boxesRef.current?.[id];
    if (!b) return;
    drag.current = { id, dir, sx: e.clientX, sy: e.clientY, ox: b.x, oy: b.y, ow: b.w, oh: b.h };
  };

  const hide = (id: string) => {
    if (!boxes) return;
    const n = { ...boxes, [id]: { ...boxes[id], hidden: true } };
    touched.current = true;
    setBoxes(n);
    pushHist(n);
    setSel(null);
  };
  const show = (id: string) => {
    if (!boxes) return;
    const n = { ...boxes, [id]: { ...boxes[id], hidden: false } };
    touched.current = true;
    setBoxes(n);
    pushHist(n);
  };
  const reset = () => {
    touched.current = false;
    try {
      localStorage.removeItem(storeKey);
    } catch {}
    hist.current = { stack: [], i: -1 };
    setBoxes(null);
    setSel(null);
    bump((n) => n + 1);
  };
  const copy = () => {
    try {
      navigator.clipboard.writeText(JSON.stringify(boxes ?? {}, null, 2));
      bump((n) => n + 1);
    } catch {}
  };

  const clamp = (bx: Box) => {
    const w = Math.min(bx.w, cw);
    return { x: Math.max(0, Math.min(bx.x, cw - w)), y: bx.y, w, h: bx.h };
  };

  // Плавучая панель — одна, перетаскиваемая, всегда на экране.
  const rnd = "press grid size-9 place-items-center rounded-full text-txt-2 disabled:opacity-40 hover:bg-txt/10";
  const toolbar = !EDIT_ALLOWED ? null : createPortal(
    <div className="fixed z-[95] flex items-center gap-0.5 rounded-full bg-surface-2 p-1 shadow-pop" style={{ left: tbPos.x, top: tbPos.y }}>
      <span
        onPointerDown={(e) => {
          e.preventDefault();
          tbDrag.current = { sx: e.clientX, sy: e.clientY, ox: tbPos.x, oy: tbPos.y };
        }}
        title="Перетащи панель"
        className="grid size-7 cursor-move touch-none place-items-center text-txt-3"
      >
        <GripVertical className="size-4" />
      </span>
      <button type="button" onClick={toggleEditMode} className={cn("press flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-bold", editOn ? "bg-txt text-txt-inv" : "text-txt")}>
        {editOn ? <Check className="size-4" /> : <PencilRuler className="size-4" />}
        {editOn ? "Готово" : "Раскладка"}
      </button>
      {editOn && (
        <>
          <span className="mx-0.5 h-5 w-px bg-line" />
          <button type="button" onClick={undo} disabled={!canUndo} title="Назад" className={rnd}>
            <Undo2 className="size-4" />
          </button>
          <button type="button" onClick={redo} disabled={!canRedo} title="Вперёд" className={rnd}>
            <Redo2 className="size-4" />
          </button>
          <button type="button" onClick={copy} title="Скопировать раскладку" className={rnd}>
            <Copy className="size-4" />
          </button>
          <button type="button" onClick={reset} title="Всё по умолчанию" className={rnd}>
            <RotateCcw className="size-4" />
          </button>
        </>
      )}
    </div>,
    document.body,
  );

  // --- ПОТОК: boxes === null ---
  if (boxes == null) {
    return (
      <>
        <div ref={canvasRef} className="relative flex w-full flex-col gap-3">
          {blocks.map((b) => (
            <div key={b.id} ref={(el) => (elRefs.current[b.id] = el)} className="min-w-0">
              {b.node}
            </div>
          ))}
        </div>
        {toolbar}
      </>
    );
  }

  // --- СВОБОДНЫЙ РЕЖИМ: boxes !== null ---
  const visible = blocks.filter((b) => !boxes[b.id]?.hidden);
  const hidden = blocks.filter((b) => boxes[b.id]?.hidden);
  const canvasH = Math.max(320, ...visible.map((b) => clamp(boxes[b.id]).y + clamp(boxes[b.id]).h + 16));

  return (
    <>
      <div
        ref={canvasRef}
        className="relative w-full"
        style={{ height: canvasH }}
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) setSel(null);
        }}
      >
        {visible.map((b) => {
          const bx = clamp(boxes[b.id]);
          const on = sel === b.id && editOn;
          return (
            <div
              key={b.id}
              onPointerDown={editOn ? startBlock(b.id, "move") : undefined}
              className={cn("absolute rounded-xl", editOn && "cursor-move touch-none outline outline-1 outline-accent/40 hover:outline-accent/70", on && "z-20 outline-2 outline-accent")}
              style={{ left: bx.x, top: bx.y, width: bx.w, height: bx.h }}
            >
              <div className={cn("h-full overflow-auto rounded-xl scroll-thin", editOn && "pointer-events-none select-none")}>{b.node}</div>
              {on && (
                <button
                  type="button"
                  title="Скрыть"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => hide(b.id)}
                  className="absolute right-1 top-1 z-30 grid size-6 place-items-center rounded-full bg-surface-2 text-txt-2 shadow-pop"
                >
                  <EyeOff className="size-3.5" />
                </button>
              )}
              {on &&
                HANDLES.map((hd) => (
                  <span key={hd.dir} onPointerDown={startBlock(b.id, hd.dir)} className={cn("absolute z-30 size-2.5 rounded-full border border-bg bg-accent", hd.cls)} />
                ))}
            </div>
          );
        })}
      </div>

      {editOn && hidden.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-line bg-surface-2/60 p-2">
          <span className="text-xs text-txt-3">Скрытые:</span>
          {hidden.map((b) => (
            <button key={b.id} type="button" onClick={() => show(b.id)} className="press flex items-center gap-1 rounded-md glass-ctl px-2 py-1 text-xs text-txt-2">
              <Eye className="size-3.5" />
              {b.title}
            </button>
          ))}
        </div>
      )}
      {toolbar}
    </>
  );
}
