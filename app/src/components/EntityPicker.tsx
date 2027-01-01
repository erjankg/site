// Выбор чемпиона / предмета / руны. Правило сайта: НИКОГДА не выпадающий текстовый список.
// Нажал на поле → открывается окно (на телефоне — на весь экран) с иконками и фильтром → выбрал → окно закрылось.
import { soft } from "@/lib/soft";
import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { ChampAvatar } from "@/components/ChampAvatar";
import { GameIcon } from "@/components/GameIcon";
import { RoleIcon } from "@/components/RoleIcon";
import { items as catalogItems, runes as catalogRunes } from "@/data/catalog";
import { ITEM_CATEGORY_TABS } from "@/data/itemCategories";
import { RUNE_TREES } from "@/data/runeTrees";
import { useIndex } from "@/live/hooks";
import { LANES } from "@/live/resolve";
import { normalizeSearch } from "@/lib/normalizeSearch";
import { nameFit } from "@/look/parts";
import { t, loc } from "@/i18n";

export type PickKind = "champion" | "item" | "rune";
type Opt = { id: string; name: string; en: string; groups: string[] };

function useOptions(kind: PickKind, ids?: string[]): { opts: Opt[]; filters: { key: string; label: React.ReactNode; title: string }[] } {
  const index = useIndex();
  return useMemo(() => {
    if (kind === "champion") {
      const list = (index.data?.champions ?? []).filter((c) => !ids || ids.includes(c.heroId));
      return {
        opts: list.map((c) => ({ id: c.heroId, name: c.nameRU || c.nameEN, en: c.nameEN, groups: c.roles })),
        filters: LANES.map((l) => ({ key: l.key, label: <RoleIcon role={l.role} className="size-4" />, title: t("role." + l.role) })),
      };
    }
    if (kind === "item")
      return {
        opts: catalogItems.filter((i) => !ids || ids.includes(i.id)).map((i) => ({ id: i.id, name: loc(i), en: i.en, groups: [i.cat] })),
        filters: ITEM_CATEGORY_TABS.map((c) => ({ key: c.key, label: c.short, title: c.label })),
      };
    return {
      opts: catalogRunes.filter((r) => !ids || ids.includes(r.id)).map((r) => ({ id: r.id, name: loc(r), en: r.en, groups: [r.key ? "key" : r.tree ?? ""] })),
      filters: [{ key: "key", label: "Ключевые", title: "Ключевые руны" }, ...RUNE_TREES.map((tr) => ({ key: tr.key, label: loc(tr), title: loc(tr) }))],
    };
  }, [kind, index.data, ids]);
}

/** Поле выбора: показывает выбранное (иконка + имя); по нажатию — окно-выбиралка. */
export function EntityPicker({
  kind,
  value,
  onChange,
  label,
  ids,
  mark,
}: {
  kind: PickKind;
  value: string | null;
  onChange: (id: string) => void;
  label: string;
  ids?: string[]; // ограничить список (например, теми, по кому есть данные)
  mark?: (id: string) => boolean; // точка «менялся в последнем патче»
}) {
  const [open, setOpen] = useState(false);
  const { opts, filters } = useOptions(kind, ids);
  const cur = opts.find((o) => o.id === value);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="press glass-ctl flex h-12 min-w-0 items-center gap-2.5 rounded-md px-3 text-left">
        <span className="shrink-0 text-sm text-txt-3">{label}</span>
        <span className="ml-auto flex min-w-0 items-center gap-2">
          {cur && <Icon kind={kind} o={cur} size={28} />}
          <span className="min-w-0 truncate text-sm font-semibold">{cur?.name ?? "Выбрать"}</span>
          <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-txt-3" />
        </span>
      </button>
      {/* в body: поле бывает внутри стеклянного окна, а там «на весь экран» — это размер самого окна */}
      {open &&
        createPortal(
          <PickerSheet
            kind={kind}
            title={label}
            opts={opts}
            filters={filters}
            value={value}
            mark={mark}
            onClose={() => setOpen(false)}
            onPick={(id) => {
              onChange(id);
              setOpen(false);
            }}
          />,
          document.body,
        )}
    </>
  );
}

/** То же окно без поля: открывает сама страница (например, по нажатию на фишку). onClear — кнопка «Убрать». */
export function EntityPickerDialog({ kind, title, value, ids, onPick, onClose, onClear }: { kind: PickKind; title: string; value: string | null; ids?: string[]; onPick: (id: string) => void; onClose: () => void; onClear?: () => void }) {
  const { opts, filters } = useOptions(kind, ids);
  return createPortal(<PickerSheet kind={kind} title={title} opts={opts} filters={filters} value={value} onClose={onClose} onPick={onPick} onClear={onClear} />, document.body);
}

function Icon({ kind, o, size }: { kind: PickKind; o: Opt; size: number }) {
  if (kind === "champion") return <ChampAvatar id={o.en} size={size} />;
  return <GameIcon kind={kind === "item" ? "items" : "runes"} name={o.en} size={size} round={kind === "rune"} />;
}

function PickerSheet({
  kind,
  title,
  opts,
  filters,
  value,
  mark,
  onClose,
  onPick,
  onClear,
}: {
  kind: PickKind;
  title: string;
  opts: Opt[];
  filters: { key: string; label: React.ReactNode; title: string }[];
  value: string | null;
  mark?: (id: string) => boolean;
  onClose: () => void;
  onPick: (id: string) => void;
  onClear?: () => void;
}) {
  const [f, setF] = useState<string | null>(null);
  const [q, setQ] = useState(""); // поиск по имени (рус/англ)
  const list = useMemo(() => {
    const n = normalizeSearch(q);
    return opts
      .filter((o) => (n ? normalizeSearch(o.name).includes(n) || normalizeSearch(o.en).includes(n) : !f || o.groups.includes(f)))
      .sort((a, b) => a.name.localeCompare(b.name, "ru"));
  }, [opts, f, q]);
  return (
    <div data-scrim="" className="fixed inset-0 z-[75] flex items-stretch justify-center bg-black/60 sm:items-center sm:p-6" onClick={onClose}>
      {/* Высота окна постоянная (не зависит от длины списка) — при смене фильтра оно не прыгает */}
      <div
        role="dialog"
        aria-label={title}
        data-sheet="tall"
        onClick={(e) => e.stopPropagation()}
        className="surface pb-safe flex h-[100dvh] w-full flex-col gap-3 border border-line-strong p-3 shadow-pop sm:h-[min(86dvh,760px)] sm:max-w-3xl sm:rounded-xl sm:p-4"
      >
        <div className="flex items-center gap-2">
          <h2 className="min-w-0 flex-1 truncate font-display text-lg font-bold">{title}</h2>
          {onClear && (
            <button type="button" onClick={onClear} className="press glass-ctl h-11 rounded-md px-3 text-sm font-semibold text-txt-2 sm:h-9">
              Убрать
            </button>
          )}
          <button type="button" aria-label="Закрыть" onClick={onClose} className="press glass-ctl grid size-11 shrink-0 place-items-center rounded-md sm:size-9">
            <X className="size-5 sm:size-4" />
          </button>
        </div>
        <label className="glass-ctl flex h-11 shrink-0 items-center gap-2 rounded-md px-3">
          <Search className="size-4 shrink-0 text-txt-3" aria-hidden="true" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={kind === "champion" ? "Поиск: ари, ahri…" : "Поиск по названию…"} aria-label="Поиск" className="h-full min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-txt-3" />
          {q && (
            <button type="button" aria-label="Стереть" onClick={() => setQ("")} className="press -mr-1.5 grid size-8 place-items-center rounded-sm text-txt-3">
              <X className="size-4" />
            </button>
          )}
        </label>
        {/* Фильтр: роли / виды предметов / ветки рун. Без прокрутки вбок — переносится */}
        <div data-tray={kind === "champion" ? "all" : "wrap"} className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setF(null)}
            className={cn("press h-9 rounded-md px-3 text-sm font-semibold", f === null ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}
          >
            Все
          </button>
          {filters.map((x) => (
            <button
              key={x.key}
              type="button"
              title={x.title}
              aria-label={x.title}
              onClick={() => setF(x.key)}
              className={cn("press grid h-9 min-w-9 place-items-center rounded-md px-2.5 text-sm font-semibold", f === x.key ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}
            >
              {x.label}
            </button>
          ))}
        </div>
        <div className="scroll-thin -mx-1 min-h-0 flex-1 overflow-y-auto px-1">
        <div data-champ-grid="win" className="grid grid-cols-[repeat(auto-fill,minmax(64px,1fr))] gap-1.5">
          {list.length === 0 && <p className="col-span-full py-10 text-center text-sm text-txt-3">Ничего не нашлось — попробуй другое слово.</p>}
          {list.map((o) => (
            <button
              key={o.id}
              type="button"
              title={o.name}
              onClick={() => onPick(o.id)}
              className={cn("press relative flex min-w-0 flex-col items-center gap-1 rounded-md p-1", o.id === value && "bg-txt [&_span:last-of-type]:text-txt-inv")}
            >
              <span data-zoom="" className="block overflow-hidden rounded-md">
                <Icon kind={kind} o={o} size={48} />
              </span>
              <span data-name={nameFit(o.name)} className="line-clamp-2 h-7 w-full text-center text-xs leading-[14px] text-txt-2">{soft(o.name)}</span>
              {mark?.(o.id) && <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-gold" aria-label="менялся в последнем патче" />}
            </button>
          ))}
        </div>
        </div>
      </div>
    </div>
  );
}
