// Верх списка и фильтры — одни на все экраны (стили — look.css, «верх списка»).
//  • Фильтр — один ряд, приклеен к своему списку: линия, за тонкой чертой ранг.
//  • Верх стоит отдельно от списка, поэтому стекло настоящее: строки уходят под него и размываются.
//  • Телефон: листаешь вниз — фильтр уезжает, остаются названия столбцов; вверх — возвращается вместе с нижней панелью.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { t } from "@/i18n";
import { RankIcon } from "@/components/RankIcon";
import { legQClass, textOnlyRank } from "@/components/rankOption";
import { RoleIcon } from "@/components/RoleIcon";
import type { RankKey } from "@/data/tierStats";
import { LANES, RANKS } from "@/live/resolve";
import type { TRank, TRole } from "@/live/types";
import { Chev, DropList } from "./parts";

/** Ширина самого ряда, а не экрана: на ноутбуке список бывает уже, чем на планшете. */
function useRowWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(() => (typeof window === "undefined" ? 356 : Math.min(window.innerWidth - 34, 590)));
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const upd = () => setW(el.clientWidth);
    upd();
    const ro = new ResizeObserver(upd);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

const RANK_T: Record<TRank, string> = { diamond_plus: "diamond", master_plus: "master", challenger: "challenger", apex: "apex", all: "all" };
export const rankName = (k: TRank) => t("rank." + RANK_T[k]);

/** Стеклянная шапка над списком. solo — списка вплотную под ней нет (отдельная полоска фильтра); still — не липнет. */
export function ListTop({ children, head, solo, still, className }: { children?: React.ReactNode; head?: React.ReactNode; solo?: boolean; still?: boolean; className?: string }) {
  const mark = useRef<HTMLElement>(null); // метка над шапкой: ушла за верх экрана — шапка прилипла
  const box = useRef<HTMLDivElement>(null);
  const fil = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);
  const [hide, setHide] = useState(0); // на сколько уезжает вверх: высота фильтра, а если названий столбцов нет — вся шапка
  useEffect(() => {
    if (!mark.current || still) return;
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(mark.current);
    return () => io.disconnect();
  }, [still]);
  useLayoutEffect(() => {
    const upd = () => setHide(head ? fil.current?.offsetHeight ?? 0 : (box.current?.offsetHeight ?? 0) + 14);
    upd();
    const ro = new ResizeObserver(upd);
    [box.current, fil.current].forEach((x) => x && ro.observe(x));
    return () => ro.disconnect();
  }, [!head]);
  return (
    <>
      <i ref={mark} aria-hidden="true" className="nw-top-mark" />
      <div ref={box} className={cn("nw-top", className)} data-stuck={stuck ? "" : undefined} data-solo={solo ? "" : undefined} data-still={still ? "" : undefined} style={{ "--hide": `${hide}px` } as React.CSSProperties}>
        {children && (
          <div ref={fil} className="nw-top-f">
            {children}
          </div>
        )}
        {head}
      </div>
    </>
  );
}

export interface CellOption<T extends string> {
  key: T;
  node: React.ReactNode;
  /** название — для подсказки и читалок */
  title: string;
  off?: boolean;
}
/** Ячейки фильтра: выбранная белая, остальные — просто на стекле. */
export function Cells<T extends string>({ label, value, list, onPick, className }: { label: string; value: T | null; list: CellOption<T>[]; onPick: (k: T) => void; className?: string }) {
  return (
    <div role="group" aria-label={label} className={cn("nw-cells", className)}>
      {list.map((o) => (
        <button
          key={o.key}
          type="button"
          aria-pressed={value === o.key}
          aria-label={o.title}
          title={o.title}
          disabled={o.off}
          onClick={() => onPick(o.key)}
          className={cn("press", value === o.key ? "bg-txt text-txt-inv" : "text-txt-2")}
        >
          {o.node}
        </button>
      ))}
    </div>
  );
}

const RankFace = ({ k, on, name, short, size = 18 }: { k: TRank; on?: boolean; name?: boolean; short?: boolean; size?: number }) => (
  <>
    {!textOnlyRank(k) && <RankIcon rank={k as RankKey} size={size} />}
    {(name || textOnlyRank(k)) && <span className={legQClass(k, on)}>{short && (k === "all" || k === "challenger") ? t(`rank.${k}Short`) : rankName(k)}</span>}
  </>
);

/** Ранг: есть место — все на виду (иконки), тесно — одна кнопка с названием, по нажатию прямо под ней выпадают иконки. */
export function RankPick({ value, onPick, keys, compact, named, short }: { value: TRank; onPick: (k: TRank) => void; keys?: TRank[]; compact: boolean; named: boolean; short?: boolean }) {
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => setOpen(false), []);
  const list = RANKS.map((r) => r.key).filter((k) => !keys || keys.includes(k));
  if (!compact)
    return <Cells label="Ранг" className="nw-cells-fit" value={value} onPick={onPick} list={list.map((k) => ({ key: k, title: rankName(k), node: <RankFace k={k} on={k === value} short={short} /> }))} />;
  return (
    <>
      <button ref={btn} type="button" aria-haspopup="listbox" aria-expanded={open} aria-label={`Ранг: ${rankName(value)}`} onClick={() => setOpen(true)} data-named={named ? "" : undefined} className="press nw-rank">
        <RankFace k={value} name={named} short={!named || value === "challenger"} />
        <Chev open={open} className="!size-3.5 shrink-0 opacity-70" />
      </button>
      {open && btn.current && (
        <DropList
          label="Ранг"
          at={btn.current}
          list={list.map((k) => ({ key: k, title: rankName(k), node: <RankFace k={k} on={k === value} short size={26} /> }))}
          value={value}
          onPick={(k) => onPick(k as TRank)}
          onClose={close}
        />
      )}
    </>
  );
}

/** Ряд «линия | ранг». lanes — какие линии показать (по умолчанию все), off — на каких нажать нельзя, words — с названием линии. */
export function LaneRankRow({
  lane,
  onLane,
  count,
  off,
  lanes,
  words,
  rank,
  onRank,
  ranks,
  full,
}: {
  lane: TRole | null;
  onLane: (l: TRole) => void;
  count?: Record<string, number>;
  off?: (l: TRole) => boolean;
  lanes?: TRole[];
  words?: boolean;
  rank?: TRank;
  onRank?: (r: TRank) => void;
  ranks?: TRank[];
  /** полоска по ширине содержимого (ПК) — места хватает, мерить нечего */
  full?: boolean;
}) {
  const [row, own] = useRowWidth();
  const w = full ? 999 : own;
  // до 480 — ранг одной кнопкой (до 350 — без названия), до 560 — ранги на виду, но плотнее
  const tight = w < 480;
  const list = LANES.filter((l) => !lanes || lanes.includes(l.key));
  return (
    <div ref={row} className="min-w-0">
      <div className="nw-row" data-tight={tight ? "" : undefined} data-mid={!tight && w < 560 ? "" : undefined}>
        {list.length > 1 && (
          <Cells
            label="Линия"
            value={lane}
            onPick={onLane}
            list={list.map((l) => ({
              key: l.key,
              title: t("role." + l.role),
              off: off?.(l.key),
              node: (
                <>
                  <RoleIcon role={l.role} className="size-4 shrink-0" />
                  {words && <span>{t("role." + l.role)}</span>}
                  {count?.[l.key] !== undefined && <span className="nw-n">{count[l.key]}</span>}
                </>
              ),
            }))}
          />
        )}
        {rank && onRank && (
          <>
            {list.length > 1 && <i aria-hidden="true" className="nw-sep" />}
            <RankPick value={rank} onPick={onRank} keys={ranks} compact={tight && list.length > 1} named={w >= 350} short={w < 560} />
          </>
        )}
      </div>
    </div>
  );
}

/** Поиск и фильтр в один ряд. Тесно — поиск спрятан за лупой: нажал — поле на весь ряд, крестик возвращает фильтр. children получает ширину ряда; без них — просто поле. */
export function SearchRow({ q, onQ, placeholder, label, children }: { q: string; onQ: (v: string) => void; placeholder: string; label: string; children?: (w: number) => React.ReactNode }) {
  const [row, w] = useRowWidth();
  const tight = !!children && w < 560;
  const [open, setOpen] = useState(false);
  const input = (
    <label className="nw-search">
      <Search aria-hidden="true" className="size-4 shrink-0" />
      <input
        autoFocus={tight}
        type="text"
        enterKeyHint="search"
        autoComplete="off"
        value={q}
        onChange={(e) => onQ(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== "Escape") return;
          e.stopPropagation();
          onQ("");
          setOpen(false);
        }}
        placeholder={placeholder}
        aria-label={label}
      />
      {(tight || q) && (
        <button
          type="button"
          aria-label="Закрыть поиск"
          onClick={() => {
            onQ("");
            setOpen(false);
          }}
          className="press"
        >
          <X className="size-4" />
        </button>
      )}
    </label>
  );
  return (
    <div ref={row} className="min-w-0">
      <div className="nw-row" data-tight={tight ? "" : undefined}>
        {tight ? (
          open || q ? (
            input
          ) : (
            <>
              <button type="button" aria-label={label} title={label} onClick={() => setOpen(true)} className="press nw-icon">
                <Search className="size-[18px]" />
              </button>
              <i aria-hidden="true" className="nw-sep" />
              {children(w)}
            </>
          )
        ) : (
          <>
            {input}
            {children && <i aria-hidden="true" className="nw-sep" />}
            {children?.(w)}
          </>
        )}
      </div>
    </div>
  );
}
