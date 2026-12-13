// Общие куски сравнения: список сущностей, иконка, выбор сущности (поиск + сетка).
import { useMemo, useState } from "react";
import { ScrollText } from "lucide-react";
import { cn } from "@/lib/utils";
import { CHAMPIONS } from "@/data/champions";
import { items as ITEMS, runes as RUNES } from "@/data/catalog";
import { patchLog } from "@/data/patch73";
import { normalizeSearch } from "@/lib/normalizeSearch";
import { historyOf, type DiffKind } from "@/lib/patchHistory";
import { SearchField } from "@/components/SearchField";
import { ChampAvatar } from "@/components/ChampAvatar";
import { GameIcon } from "@/components/GameIcon";

export interface Ent {
  id: string; // для ссылки на страницу и данных
  key: string; // ключ для historyOf
  label: string; // русское имя
  en: string;
}

export const KIND_OPTS: { value: DiffKind; label: string }[] = [
  { value: "champions", label: "Чемпионы" },
  { value: "items", label: "Предметы" },
  { value: "runes", label: "Руны" },
  { value: "system", label: "Система" },
];
export const KIND_ONE: Record<DiffKind, string> = {
  champions: "чемпиона",
  items: "предмет",
  runes: "руну",
  system: "изменение",
};

export const ENTS: Record<DiffKind, Ent[]> = {
  champions: CHAMPIONS.map((c) => ({ id: c.id, key: c.id, label: c.ru, en: c.name })),
  items: ITEMS.map((i) => ({ id: i.id, key: i.en, label: i.ru, en: i.en })),
  runes: RUNES.map((r) => ({ id: r.id, key: r.en, label: r.ru, en: r.en })),
  system: patchLog.system.map((x) => ({ id: x.title_ru, key: x.title_ru, label: x.title_ru, en: x.title_ru })),
};

export const findEnt = (kind: DiffKind, key: string) => ENTS[kind].find((x) => x.key === key) ?? null;

/** «Сколько у сущности записей в истории патчей» — для сортировки и точки «менялся». */
export const entSize = (kind: DiffKind, e: Ent) => {
  const h = historyOf(kind, e.key);
  return h.rows.length * 2 + h.notes.length;
};

export const firstEnt = (kind: DiffKind) => [...ENTS[kind]].sort((a, b) => entSize(kind, b) - entSize(kind, a))[0];

export function EntIcon({ kind, e, px }: { kind: DiffKind; e: Ent; px: number }) {
  if (kind === "champions") return <ChampAvatar id={e.id} size={px} />;
  if (kind === "system") return <ScrollText className="text-txt-3" style={{ width: px * 0.7, height: px * 0.7 }} />;
  return <GameIcon kind={kind} name={e.en} size={px} round={kind === "runes"} />;
}

/** Поиск + сетка в рамке фиксированной высоты (внутренний скролл, страница не прыгает). */
export function EntPicker({
  kind,
  value,
  onPick,
  exclude,
  changedToggle,
  height = 188,
}: {
  kind: DiffKind;
  value: string | null;
  onPick: (key: string) => void;
  exclude?: string;
  changedToggle?: boolean;
  height?: number;
}) {
  const [query, setQuery] = useState("");
  const [onlyChanged, setOnlyChanged] = useState(!!changedToggle);
  const list = useMemo(
    () => [...ENTS[kind]].sort((a, b) => entSize(kind, b) - entSize(kind, a) || a.label.localeCompare(b.label, "ru")),
    [kind],
  );
  const shown = useMemo(() => {
    const nq = normalizeSearch(query);
    return list.filter(
      (x) =>
        x.key !== exclude &&
        (!onlyChanged || entSize(kind, x) > 0) &&
        (!nq || normalizeSearch(x.label).includes(nq) || normalizeSearch(x.en).includes(nq)),
    );
  }, [list, kind, onlyChanged, query, exclude]);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <SearchField
          className="min-w-0 flex-1 basis-48"
          label="Найти в списке"
          placeholder="Найти…"
          value={query}
          onValueChange={setQuery}
          shortcut=""
        />
        {changedToggle && (
          <button
            type="button"
            aria-pressed={onlyChanged}
            onClick={() => setOnlyChanged(!onlyChanged)}
            className={cn("press h-10 rounded-md px-3 text-sm", onlyChanged ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}
          >
            Только менявшиеся
          </button>
        )}
      </div>
      <div className="scroll-thin overflow-y-auto rounded-lg" style={{ height }}>
        {shown.length ? (
          <ul className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-4">
            {shown.map((x) => (
              <li key={x.key}>
                <button
                  type="button"
                  aria-pressed={x.key === value}
                  onClick={() => onPick(x.key)}
                  className={cn(
                    "press flex h-11 w-full items-center gap-2 rounded-md px-2 text-left text-sm",
                    x.key === value ? "bg-txt text-txt-inv" : "glass-ctl text-txt",
                  )}
                >
                  <span className="grid size-7 shrink-0 place-items-center">
                    <EntIcon kind={kind} e={x} px={28} />
                  </span>
                  <span className="min-w-0 flex-1 truncate">{x.label}</span>
                  {changedToggle && entSize(kind, x) > 0 && (
                    <span aria-label="менялся" className="size-1.5 shrink-0 rounded-full bg-good" />
                  )}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="p-3 text-sm text-txt-3">Ничего не нашлось.</p>
        )}
      </div>
    </div>
  );
}
