// Две разные сущности бок о бок: A (зафиксирована) и B (выбираешь). Чемпионы, предметы, руны.
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DiffKind } from "@/lib/patchHistory";
import { itemsById, runesById } from "@/data/catalog";
import { RUNE_TREES } from "@/data/runeTrees";
import { CHAMP_BASE_BY_ID, formatStat, statAtLevel, type BaseStatKey } from "@/data/champBaseStats";
import { STAT_FORMATTERS } from "@/data/statFormatters";
import { STAT_BY_KEY } from "@/data/statCatalog";
import { StatText } from "@/components/StatText";
import { EntIcon, EntPicker, KIND_ONE, findEnt, type Ent } from "./shared";

interface Row {
  label: string;
  a: string;
  b: string;
  /** 1 — A лучше, −1 — B лучше, 0 — поровну / не сравнивается */
  win: -1 | 0 | 1;
}

const CHAMP_ROWS: [BaseStatKey, string][] = [
  ["hp", "Здоровье"],
  ["ad", "Урон атаки"],
  ["armor", "Броня"],
  ["mr", "Сопр. магии"],
  ["as", "Скорость атаки"],
  ["range", "Дальность атаки"],
  ["ms", "Скорость бега"],
  ["mana", "Мана"],
];

const cmp = (a: number, b: number): -1 | 0 | 1 => (Number.isNaN(a) || Number.isNaN(b) || a === b ? 0 : a > b ? 1 : -1);

function championRows(a: Ent, b: Ent, lvl: number): Row[] {
  const A = CHAMP_BASE_BY_ID[a.id];
  const B = CHAMP_BASE_BY_ID[b.id];
  if (!A || !B) return [];
  return CHAMP_ROWS.map(([k, label]) => {
    const va = statAtLevel(A, k, lvl);
    const vb = statAtLevel(B, k, lvl);
    return { label, a: formatStat(k, va), b: formatStat(k, vb), win: cmp(va, vb) };
  });
}

function itemRows(a: Ent, b: Ent): Row[] {
  const A = itemsById[a.id];
  const B = itemsById[b.id];
  if (!A || !B) return [];
  const rows: Row[] = [];
  if (A.price || B.price)
    rows.push({ label: "Цена", a: A.price ? String(A.price) : "—", b: B.price ? String(B.price) : "—", win: 0 });
  const keys = [...new Set([...Object.keys(A.stats ?? {}), ...Object.keys(B.stats ?? {})])].filter((k) => STAT_FORMATTERS[k]);
  for (const k of keys) {
    const va = (A.stats as Record<string, number> | null)?.[k];
    const vb = (B.stats as Record<string, number> | null)?.[k];
    const f = STAT_FORMATTERS[k].fmt;
    rows.push({
      label: STAT_BY_KEY[STAT_FORMATTERS[k].stat]?.ru ?? k,
      a: va != null ? f(va) : "—",
      b: vb != null ? f(vb) : "—",
      win: cmp(va ?? 0, vb ?? 0),
    });
  }
  return rows;
}

function runeRows(a: Ent, b: Ent): Row[] {
  const A = runesById[a.id];
  const B = runesById[b.id];
  if (!A || !B) return [];
  const tree = (t: string | null) => RUNE_TREES.find((x) => x.key === t)?.ru ?? "не подтверждена";
  return [
    { label: "Ветка", a: tree(A.tree), b: tree(B.tree), win: 0 },
    { label: "Тип", a: A.key ? "ключевая" : "обычная", b: B.key ? "ключевая" : "обычная", win: 0 },
    { label: "Попала в сборки", a: String(A.usedN), b: String(B.usedN), win: cmp(A.usedN, B.usedN) },
  ];
}

export function EntityCompare({ kind, ent }: { kind: DiffKind; ent: Ent }) {
  const [bKey, setBKey] = useState<string | null>(null);
  const [picking, setPicking] = useState(true);
  const [lvl, setLvl] = useState(1);
  const b = bKey ? findEnt(kind, bKey) : null;

  if (kind === "system") return <p className="text-sm text-txt-3">Системные изменения между собой не сравниваются.</p>;

  const rows = b ? (kind === "champions" ? championRows(ent, b, lvl) : kind === "items" ? itemRows(ent, b) : runeRows(ent, b)) : [];
  const itemA = kind === "items" ? itemsById[ent.id] : null;
  const itemB = kind === "items" && b ? itemsById[b.id] : null;

  return (
    <div className="flex flex-col gap-3">
      {/* Что сравниваем: слева зафиксированная, справа выбираемая */}
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-stretch gap-2">
        <div className="glass-inset flex min-w-0 flex-col items-center justify-center gap-1.5 rounded-lg p-2.5 text-center">
          <EntIcon kind={kind} e={ent} px={44} />
          <b className="w-full truncate text-sm">{ent.label}</b>
        </div>
        <span className="grid place-items-center text-sm font-bold text-txt-3">VS</span>
        <button
          type="button"
          onClick={() => setPicking(!picking)}
          aria-expanded={picking}
          className="press glass-inset flex min-w-0 flex-col items-center justify-center gap-1.5 rounded-lg p-2.5 text-center"
        >
          {b ? (
            <>
              <EntIcon kind={kind} e={b} px={44} />
              <b className="w-full truncate text-sm">{b.label}</b>
            </>
          ) : (
            <>
              <span className="grid size-11 place-items-center rounded-full border border-dashed border-line-strong text-xl text-txt-3">?</span>
              <b className="text-sm">С кем сравнить</b>
            </>
          )}
          <span className="inline-flex items-center gap-1 text-xs text-txt-3">
            {b ? "сменить" : "выбрать"} <ChevronDown className={cn("size-3.5 transition-transform", picking && "rotate-180")} />
          </span>
        </button>
      </div>

      {picking && (
        <EntPicker
          kind={kind}
          value={bKey}
          exclude={ent.key}
          height={168}
          onPick={(k) => {
            setBKey(k);
            setPicking(false);
          }}
        />
      )}

      {b && !picking && (
        <>
          {kind === "champions" && (
            <label className="flex items-center gap-3 text-sm">
              <span className="caps shrink-0 text-txt-3">Уровень {lvl}</span>
              <input
                type="range"
                min={1}
                max={15}
                value={lvl}
                onChange={(e) => setLvl(Number(e.target.value))}
                className="min-w-0 flex-1"
                aria-label="Уровень чемпионов"
              />
            </label>
          )}
          {rows.length === 0 ? (
            <p className="text-sm text-txt-3">Для этой пары цифр пока нет.</p>
          ) : (
            <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-3 text-base">
              {rows.map((r) => (
                <div key={r.label} className="contents">
                  <span className={cn("tnum border-t border-line py-2 text-right", r.win === 1 ? "font-bold text-good" : "text-txt-2")}>{r.a}</span>
                  <span className="border-t border-line py-2 text-center text-xs text-txt-3">{r.label}</span>
                  <span className={cn("tnum border-t border-line py-2", r.win === -1 ? "font-bold text-good" : "text-txt-2")}>{r.b}</span>
                </div>
              ))}
            </div>
          )}
          {kind === "items" && (itemA?.act || itemB?.act) && (
            <div className="grid grid-cols-2 gap-2 text-sm">
              {[itemA, itemB].map((it, i) => (
                <div key={i} className="glass-inset min-w-0 rounded-md p-2">
                  <p className="caps text-txt-3">Активный эффект</p>
                  {it?.act ? (
                    <p className="mt-1 break-words">
                      <b>{it.act.n}</b>: <StatText text={it.act.d} />
                    </p>
                  ) : (
                    <p className="mt-1 text-txt-3">нет</p>
                  )}
                </div>
              ))}
            </div>
          )}
          <p className="text-xs text-txt-3">
            Зелёным — выше значение. {kind === "champions" ? "Цифры на выбранном уровне." : kind === "runes" ? "Описание и числа рун подключатся позже." : "Цена не оценивается: дороже не значит хуже."}
          </p>
        </>
      )}
      <p className="sr-only">Сравнить {KIND_ONE[kind]}</p>
    </div>
  );
}
