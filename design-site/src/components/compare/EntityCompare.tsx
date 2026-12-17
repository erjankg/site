// Две разные сущности бок о бок. В числах (не в процентах): у каждой строки разница и стрелка в сторону того, у кого больше.
// Для одного и того же предмета (разные патчи) — ItemOnChampion: что меняется на выбранном чемпионе.
import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { PATCHES, historyOf, stateLabel, valueAt } from "@/lib/patchHistory";
import type { DiffKind } from "@/lib/patchHistory";
import { itemsById, runesById } from "@/data/catalog";
import { CHAMPIONS } from "@/data/champions";
import { RUNE_TREES } from "@/data/runeTrees";
import { CHAMP_BASE_BY_ID, formatStat, statAtLevel, type BaseStatKey } from "@/data/champBaseStats";
import { STAT_FORMATTERS } from "@/data/statFormatters";
import { STAT_BY_KEY } from "@/data/statCatalog";
import { StatText } from "@/components/StatText";
import type { Ent } from "./shared";

interface Row {
  label: string;
  a: string;
  b: string;
  /** числа для разницы; null — только текст */
  va: number | null;
  vb: number | null;
  fmt?: (d: number) => string;
  /** без «лучше/хуже» (цена, ветка) */
  neutral?: boolean;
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

function championRows(a: Ent, b: Ent, lvl: number): Row[] {
  const A = CHAMP_BASE_BY_ID[a.id];
  const B = CHAMP_BASE_BY_ID[b.id];
  if (!A || !B) return [];
  return CHAMP_ROWS.map(([k, label]) => {
    const va = statAtLevel(A, k, lvl);
    const vb = statAtLevel(B, k, lvl);
    return {
      label,
      a: formatStat(k, va),
      b: formatStat(k, vb),
      va: Number.isNaN(va) ? null : va,
      vb: Number.isNaN(vb) ? null : vb,
      fmt: (d) => formatStat(k, d),
    };
  });
}

function itemRows(a: Ent, b: Ent): Row[] {
  const A = itemsById[a.id];
  const B = itemsById[b.id];
  if (!A || !B) return [];
  const rows: Row[] = [];
  if (A.price || B.price)
    rows.push({ label: "Цена", a: A.price ? String(A.price) : "—", b: B.price ? String(B.price) : "—", va: A.price ?? null, vb: B.price ?? null, neutral: true, fmt: (d) => String(Math.round(d)) });
  const keys = [...new Set([...Object.keys(A.stats ?? {}), ...Object.keys(B.stats ?? {})])].filter((k) => STAT_FORMATTERS[k]);
  for (const k of keys) {
    const va = (A.stats as Record<string, number> | null)?.[k];
    const vb = (B.stats as Record<string, number> | null)?.[k];
    const f = STAT_FORMATTERS[k].fmt;
    rows.push({
      label: STAT_BY_KEY[STAT_FORMATTERS[k].stat]?.ru ?? k,
      a: va != null ? f(va) : "—",
      b: vb != null ? f(vb) : "—",
      va: va ?? 0,
      vb: vb ?? 0,
      fmt: f,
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
    { label: "Ветка", a: tree(A.tree), b: tree(B.tree), va: null, vb: null, neutral: true },
    { label: "Тип", a: A.key ? "ключевая" : "обычная", b: B.key ? "ключевая" : "обычная", va: null, vb: null, neutral: true },
    { label: "Попала в сборки", a: String(A.usedN), b: String(B.usedN), va: A.usedN, vb: B.usedN, fmt: (d) => String(Math.round(d)) },
  ];
}

export function PairCompare({ kind, a, b }: { kind: DiffKind; a: Ent; b: Ent }) {
  const [lvl, setLvl] = useState(1);
  const rows = kind === "champions" ? championRows(a, b, lvl) : kind === "items" ? itemRows(a, b) : runeRows(a, b);
  const itemA = kind === "items" ? itemsById[a.id] : null;
  const itemB = kind === "items" ? itemsById[b.id] : null;
  return (
    <div className="flex flex-col gap-3">
      {kind === "champions" && (
        <label className="flex items-center gap-3 text-sm">
          <span className="caps w-24 shrink-0 text-txt-3">Уровень {lvl}</span>
          <input type="range" min={1} max={15} value={lvl} onChange={(e) => setLvl(Number(e.target.value))} className="min-w-0 flex-1" aria-label="Уровень" />
        </label>
      )}
      {rows.length === 0 ? (
        <p className="text-sm text-txt-3">Для этой пары цифр пока нет.</p>
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(88px,auto)_minmax(0,1fr)] items-center gap-x-3 text-base">
          {rows.map((r) => {
            const d = r.va != null && r.vb != null ? r.va - r.vb : 0;
            const winA = !r.neutral && d > 0;
            const winB = !r.neutral && d < 0;
            const diff = d !== 0 && r.fmt ? r.fmt(Math.abs(d)).replace(/^\+/, "") : null;
            return (
              <div key={r.label} className="contents">
                <span className={cn("tnum border-t border-line py-2 text-right", winA ? "font-bold text-good" : "text-txt-2")}>{r.a}</span>
                <span className="flex flex-col items-center border-t border-line py-1.5 text-center leading-tight">
                  <span className="text-xs text-txt-3">{r.label}</span>
                  {diff && (
                    <span className={cn("tnum inline-flex items-center gap-0.5 text-sm font-semibold", r.neutral ? "text-txt-3" : "text-good")}>
                      {d > 0 && !r.neutral && <ArrowLeft className="size-3.5" strokeWidth={3} aria-label="у левого больше" />}
                      {diff}
                      {d < 0 && !r.neutral && <ArrowRight className="size-3.5" strokeWidth={3} aria-label="у правого больше" />}
                    </span>
                  )}
                </span>
                <span className={cn("tnum border-t border-line py-2", winB ? "font-bold text-good" : "text-txt-2")}>{r.b}</span>
              </div>
            );
          })}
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
        Зелёным — где больше; стрелка в сторону большего, число — на сколько. {kind === "champions" ? "Цифры на выбранном уровне." : kind === "runes" ? "Описание и числа рун подключатся позже." : "Цена не оценивается: дороже не значит хуже."}
      </p>
    </div>
  );
}

// ───────── Один и тот же предмет: что меняется на выбранном чемпионе ─────────
const STAT_OF_LABEL: [RegExp, BaseStatKey | "ap", string][] = [
  [/^b?ad$/i, "ad", "Сила атаки"],
  [/^hp$/i, "hp", "Здоровье"],
  [/^armor$/i, "armor", "Броня"],
  [/^mr$/i, "mr", "Сопр. магии"],
  [/^as$/i, "as", "Скорость атаки"],
  [/^(mana|мр)$/i, "mana", "Мана"],
  [/^ap$/i, "ap", "Сила умений"],
];
const num = (s: string) => {
  const m = s.match(/\d+(?:[.,]\d+)?/);
  return m ? parseFloat(m[0].replace(",", ".")) : null;
};

export function ItemOnChampion({ itemKey, from, to }: { itemKey: string; from: number; to: number }) {
  const hist = useMemo(() => historyOf("items", itemKey), [itemKey]);
  const [champId, setChampId] = useState("Jayce");
  const [lvl, setLvl] = useState(15);
  const champ = CHAMP_BASE_BY_ID[champId];
  const rows = hist.rows
    .map((r) => {
      const hit = STAT_OF_LABEL.find(([re]) => re.test(r.label));
      return hit ? { r, key: hit[1], name: hit[2] } : null;
    })
    .filter((x): x is { r: (typeof hist.rows)[number]; key: BaseStatKey | "ap"; name: string } => !!x)
    .map((x) => ({ ...x, before: num(valueAt(x.r, from)), after: num(valueAt(x.r, to)) }))
    .filter((x) => x.before != null && x.after != null && x.before !== x.after);

  const total = (key: BaseStatKey | "ap", item: number) => {
    if (key === "ap") return item;
    const base = champ ? statAtLevel(champ, key, lvl) : NaN;
    if (Number.isNaN(base)) return item;
    return key === "as" ? base * (1 + item / 100) : base + item;
  };
  const show = (key: BaseStatKey | "ap", v: number) => (key === "as" ? v.toFixed(2) : String(Math.round(v)));

  if (rows.length === 0) return null;
  return (
    <div className="glass-inset flex flex-col gap-3 rounded-lg p-3">
      <div>
        <h3 className="font-display text-base font-bold">Что это меняет на чемпионе</h3>
        <p className="text-xs text-txt-3">
          Статы чемпиона на уровне {lvl} с предметом: {stateLabel(from)} против {stateLabel(to)}. Считаются только параметры, которые менялись.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex min-w-0 flex-1 basis-44 flex-col gap-1">
          <span className="caps text-txt-3">Чемпион</span>
          <select
            value={champId}
            onChange={(e) => setChampId(e.target.value)}
            className="glass-ctl h-10 w-full rounded-md border border-line-strong bg-transparent px-2 text-base text-txt"
          >
            {[...CHAMPIONS].sort((x, y) => x.ru.localeCompare(y.ru, "ru")).map((c) => (
              <option key={c.id} value={c.id} className="bg-[#14171c] text-white">
                {c.ru}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-w-0 flex-1 basis-44 items-center gap-3 text-sm">
          <span className="caps shrink-0 text-txt-3">Ур. {lvl}</span>
          <input type="range" min={1} max={15} value={lvl} onChange={(e) => setLvl(Number(e.target.value))} className="min-w-0 flex-1" aria-label="Уровень" />
        </label>
      </div>
      <div className="grid grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)_auto] gap-x-3 gap-y-2 text-sm">
        <span className="caps text-txt-3">Стат</span>
        <span className="caps text-txt-3">{stateLabel(from)}</span>
        <span className="caps text-txt-3">{stateLabel(to)}</span>
        <span className="caps text-right text-txt-3">Δ</span>
        {rows.map(({ r, key, name, before, after }) => {
          const tb = total(key, before!);
          const ta = total(key, after!);
          const d = ta - tb;
          return (
            <div key={r.key} className="contents">
              <b className="border-t border-line pt-2">{name}</b>
              <span className="tnum border-t border-line pt-2 text-txt-2">{show(key, tb)}</span>
              <span className="tnum border-t border-line pt-2">{show(key, ta)}</span>
              <span className={cn("tnum border-t border-line pt-2 text-right font-semibold", d > 0 ? "text-good" : "text-bad")}>
                {d > 0 ? "+" : "−"}
                {show(key, Math.abs(d))}
              </span>
            </div>
          );
        })}
      </div>
      <p className="text-[11px] text-txt-3">Скорость атаки считается приближённо: база чемпиона × (1 + бонус предмета). Урон умений с предметом пока не считается.</p>
    </div>
  );
}

export { PATCHES };
