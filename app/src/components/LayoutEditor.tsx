// Редактор раскладки блоков (для Эржана). Включаешь «✎ Раскладка» — каждый блок можно:
//  • перетащить за ручку (поменять порядок),
//  • менять ширину −/+ (1–3 колонки на ПК),
//  • скрыть/вернуть.
// Раскладка хранится в браузере на каждую страницу. Кнопка «Скопировать раскладку» даёт JSON —
// по нему переносим выбранное в боевую вёрстку. На телефоне всё в один столбец (ширина игнорируется).
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowDown, ArrowUp, Check, Copy, Eye, EyeOff, GripVertical, Minus, Plus, PencilRuler, RotateCcw, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { EDIT_ALLOWED } from "@/app/editMode";

export interface LBlock {
  id: string;
  title: string;
  node: React.ReactNode;
}
interface Layout {
  order: string[];
  width: Record<string, number>; // 1..3
  hidden: string[];
}

const SPAN: Record<number, string> = { 1: "lg:col-span-1", 2: "lg:col-span-2", 3: "lg:col-span-3" };

function load(key: string, blocks: LBlock[]): Layout {
  const def: Layout = { order: blocks.map((b) => b.id), width: Object.fromEntries(blocks.map((b) => [b.id, 1])), hidden: [] };
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return def;
    const p = JSON.parse(raw) as Partial<Layout>;
    // слить с актуальным списком блоков (новые добавить, исчезнувшие убрать)
    const ids = new Set(blocks.map((b) => b.id));
    const order = [...(p.order ?? []).filter((id) => ids.has(id)), ...blocks.map((b) => b.id).filter((id) => !(p.order ?? []).includes(id))];
    const width: Record<string, number> = {};
    for (const b of blocks) width[b.id] = Math.min(3, Math.max(1, p.width?.[b.id] ?? 1));
    const hidden = (p.hidden ?? []).filter((id) => ids.has(id));
    return { order, width, hidden };
  } catch {
    return def;
  }
}

export function LayoutEditor({ pageKey, blocks }: { pageKey: string; blocks: LBlock[] }) {
  const storeKey = `wr-layout-${pageKey}`;
  const [edit, setEdit] = useState(false);
  const [lay, setLay] = useState<Layout>(() => load(storeKey, blocks));
  const [drag, setDrag] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(storeKey, JSON.stringify(lay));
    } catch {}
  }, [storeKey, lay]);

  const byId = useMemo(() => Object.fromEntries(blocks.map((b) => [b.id, b])), [blocks]);
  const visible = lay.order.filter((id) => !lay.hidden.includes(id));
  const hiddenBlocks = lay.order.filter((id) => lay.hidden.includes(id));

  const move = (id: string, dir: -1 | 1) => {
    setLay((l) => {
      const o = [...l.order];
      const i = o.indexOf(id);
      const j = i + dir;
      if (j < 0 || j >= o.length) return l;
      [o[i], o[j]] = [o[j], o[i]];
      return { ...l, order: o };
    });
  };
  const dropBefore = (targetId: string) => {
    if (!drag || drag === targetId) return;
    setLay((l) => {
      const o = l.order.filter((x) => x !== drag);
      const idx = o.indexOf(targetId);
      o.splice(idx, 0, drag);
      return { ...l, order: o };
    });
    setDrag(null);
  };
  const setWidth = (id: string, d: -1 | 1) => setLay((l) => ({ ...l, width: { ...l.width, [id]: Math.min(3, Math.max(1, (l.width[id] ?? 1) + d)) } }));
  const hide = (id: string) => setLay((l) => ({ ...l, hidden: [...l.hidden, id] }));
  const show = (id: string) => setLay((l) => ({ ...l, hidden: l.hidden.filter((x) => x !== id) }));
  const reset = () => setLay(load("___none___", blocks));
  const copy = () => {
    try {
      navigator.clipboard.writeText(JSON.stringify(lay, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  };

  return (
    <>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        {visible.map((id) => {
          const b = byId[id];
          if (!b) return null;
          const w = lay.width[id] ?? 1;
          return (
            <div
              key={id}
              className={cn("min-w-0 col-span-1", SPAN[w], edit && "rounded-xl outline-dashed outline-1 outline-line-strong", drag === id && "opacity-40")}
              style={{ order: 0 }}
            >
              {edit && (
                <div
                  draggable
                  onDragStart={() => setDrag(id)}
                  onDragEnd={() => setDrag(null)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => dropBefore(id)}
                  className="mb-1.5 flex cursor-grab items-center gap-1 rounded-md bg-surface-2 px-2 py-1 active:cursor-grabbing"
                >
                  <GripVertical className="size-4 text-txt-3" />
                  <span className="flex-1 truncate text-xs font-semibold">{b.title}</span>
                  <span className="tnum mr-1 text-[10px] text-txt-3">{w}/3</span>
                  <IconBtn title="Уже" onClick={() => setWidth(id, -1)}><Minus className="size-3.5" /></IconBtn>
                  <IconBtn title="Шире" onClick={() => setWidth(id, 1)}><Plus className="size-3.5" /></IconBtn>
                  <IconBtn title="Выше" onClick={() => move(id, -1)}><ArrowUp className="size-3.5" /></IconBtn>
                  <IconBtn title="Ниже" onClick={() => move(id, 1)}><ArrowDown className="size-3.5" /></IconBtn>
                  <IconBtn title="Скрыть" onClick={() => hide(id)}><EyeOff className="size-3.5" /></IconBtn>
                </div>
              )}
              <div className={cn(edit && "pointer-events-none select-none")}>{b.node}</div>
            </div>
          );
        })}
      </div>

      {edit && hiddenBlocks.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-line bg-surface-2/60 p-2">
          <span className="text-xs text-txt-3">Скрытые:</span>
          {hiddenBlocks.map((id) => (
            <button key={id} type="button" onClick={() => show(id)} className="press flex items-center gap-1 rounded-md glass-ctl px-2 py-1 text-xs text-txt-2">
              <Eye className="size-3.5" />
              {byId[id]?.title}
            </button>
          ))}
        </div>
      )}

      {/* Плавающая панель редактора */}
      {EDIT_ALLOWED && createPortal(
        <div className="fixed bottom-4 right-4 z-[90] flex items-center gap-1.5">
          {edit && (
            <>
              <button type="button" onClick={copy} className="press flex h-10 items-center gap-1.5 rounded-full bg-surface-2 px-3 text-xs font-semibold shadow-pop">
                {copied ? <Check className="size-4 text-good" /> : <Copy className="size-4" />}
                {copied ? "Скопировано" : "Раскладка"}
              </button>
              <button type="button" onClick={reset} title="Сбросить" className="press flex size-10 items-center justify-center rounded-full bg-surface-2 shadow-pop">
                <RotateCcw className="size-4 text-txt-2" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setEdit((v) => !v)}
            className={cn("press flex h-10 items-center gap-1.5 rounded-full px-3 text-xs font-bold shadow-pop", edit ? "bg-txt text-txt-inv" : "bg-surface-2 text-txt")}
          >
            {edit ? <X className="size-4" /> : <PencilRuler className="size-4" />}
            {edit ? "Готово" : "Раскладка"}
          </button>
        </div>,
        document.body,
      )}
    </>
  );
}

function IconBtn({ children, onClick, title }: { children: React.ReactNode; onClick: () => void; title: string }) {
  return (
    <button type="button" title={title} onClick={onClick} className="press grid size-6 place-items-center rounded text-txt-2 hover:bg-txt/10">
      {children}
    </button>
  );
}
