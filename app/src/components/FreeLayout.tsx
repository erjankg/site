// Свободный редактор раскладки (ФУЛЛ СВОБОДА): на ПК каждый блок можно таскать куда угодно
// и тянуть за угол/края — любой размер. Сохраняется в браузере на страницу. «Скопировать раскладку»
// даёт JSON (переносим в бой). На узком экране (телефон) блоки складываются в столбец, чтобы не разъехалось.
import { useEffect, useRef, useState } from "react";
import { Check, Copy, Eye, EyeOff, Move, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { useEditMode } from "@/app/editMode";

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
  const [wide, setWide] = useState(true);
  const [customized, setCustomized] = useState(() => {
    try {
      return localStorage.getItem(storeKey) != null;
    } catch {
      return false;
    }
  });
  const edit = editOn && wide;
  const canvasRef = useRef<HTMLDivElement>(null);
  const drag = useRef<null | { id: string; mode: "move" | "resize"; sx: number; sy: number; ox: number; oy: number; ow: number; oh: number }>(null);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  useEffect(() => {
    if (!customized) return; // дефолт не сохраняем, чтобы не включать свободный режим без нужды
    try {
      localStorage.setItem(storeKey, JSON.stringify(boxes));
    } catch {}
  }, [storeKey, boxes, customized]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const d = drag.current;
      if (!d) return;
      const dx = e.clientX - d.sx;
      const dy = e.clientY - d.sy;
      setBoxes((b) => {
        const cur = b[d.id];
        if (!cur) return b;
        if (d.mode === "move") return { ...b, [d.id]: { ...cur, x: Math.max(0, snap(d.ox + dx)), y: Math.max(0, snap(d.oy + dy)) } };
        return { ...b, [d.id]: { ...cur, w: Math.max(MINW, snap(d.ow + dx)), h: Math.max(MINH, snap(d.oh + dy)) } };
      });
    };
    const onUp = () => (drag.current = null);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, []);

  const start = (id: string, mode: "move" | "resize") => (e: React.PointerEvent) => {
    e.preventDefault();
    setCustomized(true);
    const b = boxes[id];
    drag.current = { id, mode, sx: e.clientX, sy: e.clientY, ox: b.x, oy: b.y, ow: b.w, oh: b.h };
  };

  const visible = blocks.filter((b) => !boxes[b.id]?.hidden);
  const hidden = blocks.filter((b) => boxes[b.id]?.hidden);
  const hide = (id: string) => setBoxes((b) => ({ ...b, [id]: { ...b[id], hidden: true } }));
  const show = (id: string) => setBoxes((b) => ({ ...b, [id]: { ...b[id], hidden: false } }));
  const reset = () => {
    setBoxes(defaults(blocks));
    try {
      localStorage.removeItem(storeKey);
    } catch {}
    setCustomized(false);
  };
  const copy = () => {
    try {
      navigator.clipboard.writeText(JSON.stringify(boxes, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  };

  // высота холста
  const canvasH = Math.max(560, ...visible.map((b) => (boxes[b.id]?.y ?? 0) + (boxes[b.id]?.h ?? 0) + 16));

  // Узкий экран (телефон/планшет) — обычная раскладка (свободный режим только на ПК).
  if (!wide) {
    if (normal) return <>{normal}</>;
    return (
      <div className="flex flex-col gap-3">
        {visible.map((b) => (
          <div key={b.id} className="min-w-0">
            {b.node}
          </div>
        ))}
      </div>
    );
  }

  // Пока не редактируем и ничего не двигали — показываем обычную (аккуратную) раскладку.
  if (!edit && !customized && normal) return <>{normal}</>;

  return (
    <>
      {edit && (
        <div className="mb-2 flex items-center gap-2 rounded-lg border border-gold/40 bg-gold/10 px-3 py-1.5 text-xs text-txt-2">
          <span className="font-semibold text-gold">Раскладка:</span>
          <span>тяни за шапку — двигать, за угол — размер.</span>
          <button type="button" onClick={copy} className="press ml-auto flex items-center gap-1 rounded-md bg-surface-2 px-2 py-1 font-semibold">
            {copied ? <Check className="size-3.5 text-good" /> : <Copy className="size-3.5" />}
            {copied ? "Скопировано" : "Скопировать"}
          </button>
          <button type="button" onClick={reset} title="Сбросить" className="press flex items-center gap-1 rounded-md bg-surface-2 px-2 py-1">
            <RotateCcw className="size-3.5" />
          </button>
        </div>
      )}
      <div ref={canvasRef} className="relative w-full" style={{ height: canvasH }}>
        {visible.map((b) => {
          const bx = boxes[b.id];
          return (
            <div
              key={b.id}
              className={cn("absolute overflow-hidden rounded-xl", edit && "outline-dashed outline-1 outline-line-strong")}
              style={{ left: bx.x, top: bx.y, width: bx.w, height: bx.h }}
            >
              {edit && (
                <div
                  onPointerDown={start(b.id, "move")}
                  className="flex cursor-grab touch-none items-center gap-1 bg-surface-2 px-2 py-1 active:cursor-grabbing"
                >
                  <Move className="size-4 text-txt-3" />
                  <span className="flex-1 truncate text-xs font-semibold">{b.title}</span>
                  <span className="tnum mr-1 text-[10px] text-txt-3">
                    {bx.w}×{bx.h}
                  </span>
                  <button type="button" title="Скрыть" onClick={() => hide(b.id)} className="press grid size-6 place-items-center rounded text-txt-2 hover:bg-txt/10">
                    <EyeOff className="size-3.5" />
                  </button>
                </div>
              )}
              <div className={cn("h-full overflow-auto scroll-thin", edit && "pointer-events-none select-none")}>{b.node}</div>
              {edit && (
                <div
                  onPointerDown={start(b.id, "resize")}
                  title="Тяни — размер"
                  className="absolute bottom-0 right-0 z-10 size-5 cursor-nwse-resize touch-none rounded-tl bg-txt/70"
                  style={{ clipPath: "polygon(100% 0, 100% 100%, 0 100%)" }}
                />
              )}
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
    </>
  );
}
