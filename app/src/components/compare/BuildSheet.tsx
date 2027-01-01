// Окно сборки, как в игре: сверху ячейки (тап — выбрать, X — убрать, зажать и перетащить — поменять местами),
// снизу вкладки «Предметы», «Руны», «Бафы». Предмет из списка встаёт в выбранную ячейку.
import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Copy, Crosshair, Footprints, HeartHandshake, Shield, Skull, Sparkles, Swords, Trash2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { CALC, CALC_ITEM_BY_IMG } from "@/calc/calcData";
import { SHOP_ITEMS } from "@/calc/ItemPickerModal";
import { itemsById, runes } from "@/data/catalog";
import { GameIcon } from "@/components/GameIcon";
import { loc } from "@/i18n";

export const SLOT_NAMES = ["Ботинки", "1", "2", "3", "4", "5", "Актив"];
export const BUFFS = [
  { k: "baron", n: "Барон" },
  { k: "dragon", n: "Дракон" },
  { k: "soul", n: "Душа дракона" },
  { k: "red", n: "Красный" },
  { k: "blue", n: "Синий" },
];
const CATS = [
  { key: "defense", ru: "Танк", Icon: Shield },
  { key: "support", ru: "Поддержка", Icon: HeartHandshake },
  { key: "marksman", ru: "Стрелок", Icon: Crosshair },
  { key: "assassin", ru: "Убийца", Icon: Skull },
  { key: "warrior", ru: "Боец", Icon: Swords },
  { key: "mage", ru: "Маг", Icon: Sparkles },
  { key: "boots", ru: "Ботинки", Icon: Footprints },
];
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const RUNE_EN: Record<string, string> = Object.fromEntries(runes.map((r) => [slug(r.en), r.en]));
const POOL = SHOP_ITEMS.filter((g: any) => CALC_ITEM_BY_IMG[g.it.id]);

export function BuildSheet({
  title,
  items,
  ks,
  buffs,
  onChange,
  onClose,
  onCopy,
  onRemove,
}: {
  title: string;
  items: (string | null)[];
  ks: string;
  buffs: string[];
  onChange: (p: { items?: (string | null)[]; ks?: string; buffs?: string[] }) => void;
  onClose: () => void;
  onCopy?: () => void;
  onRemove?: () => void;
}) {
  const [sel, setSel] = useState(1);
  const [tab, setTab] = useState<"items" | "runes" | "buffs">("items");
  const [cat, setCat] = useState("mage");
  const [drag, setDrag] = useState<number | null>(null);
  const timer = useRef<number>();

  const put = (id: string) => {
    const g: any = POOL.find((x: any) => x.it.id === id);
    const next = items.slice();
    let at = sel;
    if (g?.cat === "boots") at = 0;
    else if (g?.active) at = 6;
    else if (at === 0 || at === 6) at = next.findIndex((x, i) => i >= 1 && i <= 5 && !x);
    if (at < 0) at = sel >= 1 && sel <= 5 ? sel : 1;
    next[at] = id;
    onChange({ items: next });
    const free = next.findIndex((x, i) => i >= 1 && i <= 5 && !x);
    setSel(free >= 0 ? free : at);
  };
  const clear = (i: number) => {
    const next = items.slice();
    next[i] = null;
    onChange({ items: next });
    setSel(i);
  };
  const slotAt = (x: number, y: number) => {
    const el = (document.elementFromPoint(x, y) as HTMLElement | null)?.closest("[data-slot]") as HTMLElement | null;
    return el ? Number(el.dataset.slot) : null;
  };
  const down = (i: number, e: React.PointerEvent) => {
    if (!items[i]) return;
    const { clientX: x, clientY: y } = e;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setDrag(i), 280);
    void x;
    void y;
  };
  const up = (e: React.PointerEvent) => {
    window.clearTimeout(timer.current);
    if (drag !== null) {
      const to = slotAt(e.clientX, e.clientY);
      if (to !== null && to !== drag) {
        const next = items.slice();
        [next[drag], next[to]] = [next[to], next[drag]];
        onChange({ items: next });
      }
      setDrag(null);
    }
  };

  const list = POOL.filter((g: any) => g.cat === cat);

  return createPortal(
    <div data-scrim="" className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 sm:p-4" onClick={onClose} role="presentation">
      <div role="dialog" aria-label={title} data-sheet="tall" onClick={(e) => e.stopPropagation()} className="surface flex h-full w-full max-w-xl flex-col overflow-hidden sm:h-[calc(100%-2rem)] sm:rounded-xl">
        <header className="flex items-center gap-2 border-b border-line px-3 py-2">
          <b className="font-display text-lg">{title}</b>
          <span className="ml-auto flex gap-1">
            {onCopy && (
              <button type="button" aria-label="Копировать колонку" onClick={() => { onCopy(); onClose(); }} className="press glass-ctl grid size-10 place-items-center rounded-md">
                <Copy className="size-4" />
              </button>
            )}
            {onRemove && (
              <button type="button" aria-label="Убрать колонку" onClick={() => { onRemove(); onClose(); }} className="press glass-ctl grid size-10 place-items-center rounded-md">
                <Trash2 className="size-4" />
              </button>
            )}
            <button type="button" aria-label="Готово" onClick={onClose} className="press flex h-10 items-center gap-1 rounded-md bg-txt px-3 text-sm font-semibold text-txt-inv">
              <Check className="size-4" /> Готово
            </button>
          </span>
        </header>

        <div className="grid grid-cols-7 gap-1.5 border-b border-line p-3" onPointerUp={up} onPointerCancel={() => { window.clearTimeout(timer.current); setDrag(null); }}>
          {items.map((id, i) => (
            <div key={i} className="relative">
              <button
                type="button"
                data-slot={i}
                aria-label={`Ячейка ${SLOT_NAMES[i]}`}
                aria-pressed={sel === i}
                onClick={() => setSel(i)}
                onPointerDown={(e) => down(i, e)}
                className={cn(
                  "press glass-ctl grid aspect-square w-full touch-none select-none place-items-center overflow-hidden rounded-md",
                  sel === i && "ring-2 ring-txt",
                  drag === i && "scale-110 opacity-70",
                )}
              >
                {id && itemsById[id] ? <GameIcon kind="items" name={itemsById[id].en} size={40} /> : <span className="text-xs text-txt-3">{i === 0 ? "бот." : i === 6 ? "акт." : "+"}</span>}
              </button>
              {id && (
                <button type="button" aria-label="Убрать предмет" onClick={() => clear(i)} className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-bad text-white">
                  <X className="size-3" />
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-1 p-2" role="tablist">
          {[
            ["items", "Предметы"],
            ["runes", "Руны"],
            ["buffs", "Бафы"],
          ].map(([k, l]) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k as typeof tab)} className={cn("press h-10 rounded-md text-sm font-semibold", tab === k ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}>
              {l}
            </button>
          ))}
        </div>

        {tab === "items" && (
          <>
            <div className="flex gap-1 px-2 pb-2">
              {CATS.map(({ key, ru, Icon }) => (
                <button key={key} type="button" title={ru} aria-label={ru} aria-pressed={cat === key} onClick={() => setCat(key)} className={cn("press grid h-10 flex-1 place-items-center rounded-md", cat === key ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}>
                  <Icon className="size-5" />
                </button>
              ))}
            </div>
            <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-2 pb-3">
              <div className="grid grid-cols-[repeat(auto-fill,minmax(56px,1fr))] gap-2">
                {list.map(({ it }: any) => (
                  <button key={it.id} type="button" title={loc(it)} aria-label={loc(it)} onClick={() => put(it.id)} className={cn("press glass-ctl grid aspect-square place-items-center rounded-md", items.includes(it.id) && "ring-2 ring-good")}>
                    <GameIcon kind="items" name={it.en} size={44} />
                  </button>
                ))}
              </div>
              {!list.length && <p className="p-3 text-sm text-txt-3">В этой группе нет предметов, которые умеет считать расчёт.</p>}
            </div>
          </>
        )}

        {tab === "runes" && (
          <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-2 pb-3">
            <div className="grid grid-cols-[repeat(auto-fill,minmax(72px,1fr))] gap-2">
              <button type="button" onClick={() => onChange({ ks: "" })} className={cn("press glass-ctl grid aspect-square place-items-center rounded-md text-xs text-txt-2", !ks && "ring-2 ring-txt")}>
                без руны
              </button>
              {Object.entries(CALC.KEYSTONES).map(([k, v]: [string, any]) => (
                <button key={k} type="button" aria-label={v.n} onClick={() => onChange({ ks: k })} className={cn("press glass-ctl flex aspect-square flex-col items-center justify-center gap-1 rounded-md p-1", ks === k && "ring-2 ring-txt")}>
                  {RUNE_EN[v.img] ? <GameIcon kind="runes" name={RUNE_EN[v.img]} size={40} round /> : null}
                  <span className="text-xs leading-tight text-txt-2">{v.n}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {tab === "buffs" && (
          <div className="scroll-thin min-h-0 flex-1 overflow-y-auto px-2 pb-3">
            <div className="grid grid-cols-2 gap-2">
              {BUFFS.map((b) => (
                <button key={b.k} type="button" aria-pressed={buffs.includes(b.k)} onClick={() => onChange({ buffs: buffs.includes(b.k) ? buffs.filter((x) => x !== b.k) : [...buffs, b.k] })} className={cn("press h-12 rounded-md text-sm font-semibold", buffs.includes(b.k) ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}>
                  {b.n}
                </button>
              ))}
            </div>
            <p className="mt-3 text-xs text-txt-3">Бафы пока только отмечаются: в расчёт они не входят, пока нет проверенных чисел.</p>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
