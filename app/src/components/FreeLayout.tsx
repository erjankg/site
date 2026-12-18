// Свободный редактор раскладки (ФУЛЛ СВОБОДА): на ПК каждый блок можно таскать куда угодно
// и тянуть за угол/края — любой размер. Сохраняется в браузере на страницу. «Скопировать раскладку»
// даёт JSON (переносим в бой). На узком экране (телефон) блоки складываются в столбец, чтобы не разъехалось.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Copy, Eye, EyeOff, GripVertical, PencilRuler, Redo2, RotateCcw, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useEditMode, toggleEditMode } from "@/app/editMode";

// Ручки размера: по 4 угла и 4 стороны, центрированы на границе блока.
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

export interface FBlock {
  id: string;
  title: string;
  node: React.ReactNode;
  w?: number; // стартовая ширина в свободном режиме
  h?: number; // стартовая высота
}
interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
  hidden?: boolean;
}
type Boxes = Record<string, Box>;

const MINW = 240;
const MINH = 140;
const SNAP = 8;
const snap = (n: number) => Math.round(n / SNAP) * SNAP;

function defaults(blocks: FBlock[]): Boxes {
  // по умолчанию — аккуратный столбец сверху вниз (с высотами блоков), дальше двигаешь свободно.
  const b: Boxes = {};
  let y = 0;
  for (const bl of blocks) {
    const w = bl.w ?? 720;
    const h = bl.h ?? 360;
    b[bl.id] = { x: 0, y, w, h };
    y += h + 12;
  }
  return b;
}
function load(key: string, blocks: FBlock[]): Boxes {
  const def = defaults(blocks);
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return def;
    const p = JSON.parse(raw) as Boxes;
    const out: Boxes = {};
    for (const bl of blocks) out[bl.id] = p[bl.id] ?? def[bl.id];
    return out;
  } catch {
    return def;
  }
}

export function FreeLayout({ pageKey, blocks, normal }: { pageKey: string; blocks: FBlock[]; normal?: React.ReactNode }) {
  const storeKey = `wr-free-${pageKey}`;
  const editOn = useEditMode();
  const [boxes, setBoxes] = useState<Boxes>(() => load(storeKey, blocks));
  const [copied, setCopied] = useState(false);
  const [cw, setCw] = useState(1200); // ширина холста — чтобы подрезать блоки под экран
  const [customized, setCustomized] = useState(() => {
    try {
      return localStorage.getItem(storeKey) != null;
    } catch {
      return false;
    }
  });
  const edit = editOn; // редактор доступен на любой ширине
  const [sel, setSel] = useState<string | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const drag = useRef<null | { id: string; dir: string; sx: number; sy: number; ox: number; oy: number; ow: number; oh: number }>(null);
  // Плавучая панель кнопок (её можно перетащить, чтобы редактировать то, что под ней)
  const [tbPos, setTbPos] = useState(() => ({
    x: typeof window !== "undefined" ? Math.max(8, window.innerWidth - 300) : 16,
    y: typeof window !== "undefined" ? Math.max(8, window.innerHeight - 70) : 16,
  }));
  const tbDrag = useRef<null | { sx: number; sy: number; ox: number; oy: number }>(null);

  // История для «Назад»/«Вперёд»
  const boxesRef = useRef(boxes);
  boxesRef.current = boxes;
  const hist = useRef<{ stack: Boxes[]; i: number }>({ stack: [boxes], i: 0 });
  const [, bump] = useState(0);
  const commit = (snap: Boxes) => {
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
    setCustomized(true);
    bump((n) => n + 1);
  };
  const redo = () => {
    const h = hist.current;
    if (h.i >= h.stack.length - 1) return;
    h.i++;
    setBoxes(h.stack[h.i]);
    setCustomized(true);
    bump((n) => n + 1);
  };
  const canUndo = hist.current.i > 0;
  const canRedo = hist.current.i < hist.current.stack.length - 1;

  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setCw(el.clientWidth || 1200));
    ro.observe(el);
    setCw(el.clientWidth || 1200);
    return () => ro.disconnect();
  }, [edit, customized]);

  useEffect(() => {
    if (!customized) return; // дефолт не сохраняем, чтобы не включать свободный режим без нужды
    try {
      localStorage.setItem(storeKey, JSON.stringify(boxes));
    } catch {}
  }, [storeKey, boxes, customized]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const tb = tbDrag.current;
      if (tb) {
        const nx = Math.max(4, Math.min(tb.ox + (e.clientX - tb.sx), window.innerWidth - 60));
        const ny = Math.max(4, Math.min(tb.oy + (e.clientY - tb.sy), window.innerHeight - 50));
        setTbPos({ x: nx, y: ny });
        return;
      }
      const d = drag.current;
      if (!d) return;
      const dx = e.clientX - d.sx;
      const dy = e.clientY - d.sy;
      setBoxes((b) => {
        const cur = b[d.id];
        if (!cur) return b;
        if (d.dir === "move") return { ...b, [d.id]: { ...cur, x: Math.max(0, snap(d.ox + dx)), y: Math.max(0, snap(d.oy + dy)) } };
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
        return { ...b, [d.id]: { ...cur, x: Math.max(0, snap(x)), y: Math.max(0, snap(y)), w: snap(w), h: snap(h) } };
      });
    };
    const onUp = () => {
      tbDrag.current = null;
      const was = drag.current;
      drag.current = null;
      if (was) commit(boxesRef.current); // запомнить состояние после перетаскивания/ресайза
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, []);

  const start = (id: string, dir: string) => (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setSel(id);
    setCustomized(true);
    const b = boxes[id];
    drag.current = { id, dir, sx: e.clientX, sy: e.clientY, ox: b.x, oy: b.y, ow: b.w, oh: b.h };
  };

  const visible = blocks.filter((b) => !boxes[b.id]?.hidden);
  const hidden = blocks.filter((b) => boxes[b.id]?.hidden);
  const hide = (id: string) => {
    const n = { ...boxes, [id]: { ...boxes[id], hidden: true } };
    setBoxes(n);
    setCustomized(true);
    commit(n);
  };
  const show = (id: string) => {
    const n = { ...boxes, [id]: { ...boxes[id], hidden: false } };
    setBoxes(n);
    setCustomized(true);
    commit(n);
  };
  const reset = () => {
    const d = defaults(blocks);
    setBoxes(d);
    try {
      localStorage.removeItem(storeKey);
    } catch {}
    setCustomized(false);
    hist.current = { stack: [d], i: 0 };
    bump((n) => n + 1);
  };
  const copy = () => {
    try {
      navigator.clipboard.writeText(JSON.stringify(boxes, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  };

  // позиция/размер блока, подрезанные под ширину холста (чтоб не вылезало за экран)
  const clamp = (bx: Box) => {
    const w = Math.min(bx.w, cw);
    const x = Math.max(0, Math.min(bx.x, cw - w));
    return { x, y: bx.y, w, h: bx.h };
  };
  const canvasH = Math.max(480, ...visible.map((b) => clamp(boxes[b.id]).y + clamp(boxes[b.id]).h + 16));

  // Единая плавучая панель: грип (перетащить панель), кнопка Раскладка/Готово, и в режиме — Назад/Вперёд/Копировать/Сброс.
  const rnd = "press grid size-9 place-items-center rounded-full text-txt-2 disabled:opacity-40 hover:bg-txt/10";
  const toolbar = createPortal(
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
      <button
        type="button"
        onClick={toggleEditMode}
        className={cn("press flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-bold", edit ? "bg-txt text-txt-inv" : "text-txt")}
      >
        {edit ? <Check className="size-4" /> : <PencilRuler className="size-4" />}
        {edit ? "Готово" : "Раскладка"}
      </button>
      {edit && (
        <>
          <span className="mx-0.5 h-5 w-px bg-line" />
          <button type="button" onClick={undo} disabled={!canUndo} title="Назад" className={rnd}>
            <Undo2 className="size-4" />
          </button>
          <button type="button" onClick={redo} disabled={!canRedo} title="Вперёд" className={rnd}>
            <Redo2 className="size-4" />
          </button>
          <button type="button" onClick={copy} title="Скопировать раскладку" className={rnd}>
            {copied ? <Check className="size-4 text-good" /> : <Copy className="size-4" />}
          </button>
          <button type="button" onClick={reset} title="Всё по умолчанию" className={rnd}>
            <RotateCcw className="size-4" />
          </button>
        </>
      )}
    </div>,
    document.body,
  );

  // Пока не редактируем и ничего не двигали — показываем обычную (аккуратную) раскладку + панель.
  if (!edit && !customized && normal)
    return (
      <>
        {normal}
        {toolbar}
      </>
    );

  return (
    <>
      <div
        ref={canvasRef}
        className="relative w-full"
        style={{ height: canvasH }}
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) setSel(null); // клик по пустому — снять выделение
        }}
      >
        {visible.map((b) => {
          const bx = clamp(boxes[b.id]);
          const on = sel === b.id;
          return (
            <div
              key={b.id}
              onPointerDown={edit ? start(b.id, "move") : undefined}
              className={cn(
                "absolute rounded-xl",
                edit && "cursor-move touch-none outline outline-1 outline-accent/40 hover:outline-accent/70",
                edit && on && "z-20 outline-2 outline-accent",
              )}
              style={{ left: bx.x, top: bx.y, width: bx.w, height: bx.h }}
            >
              <div className={cn("h-full overflow-auto rounded-xl scroll-thin", edit && "pointer-events-none select-none")}>{b.node}</div>

              {/* кнопка «скрыть» у выделенного */}
              {edit && on && (
                <button
                  type="button"
                  title="Скрыть"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => {
                    hide(b.id);
                    setSel(null);
                  }}
                  className="absolute right-1 top-1 z-30 grid size-6 place-items-center rounded-full bg-surface-2 text-txt-2 shadow-pop"
                >
                  <EyeOff className="size-3.5" />
                </button>
              )}

              {/* ручки размера по углам и сторонам — только у выделенного */}
              {edit &&
                on &&
                HANDLES.map((hd) => (
                  <span
                    key={hd.dir}
                    onPointerDown={start(b.id, hd.dir)}
                    className={cn("absolute z-30 size-2.5 rounded-full border border-bg bg-accent", hd.cls)}
                  />
                ))}
            </div>
          );
        })}
      </div>

      {edit && hidden.length > 0 && (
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
