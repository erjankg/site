// Две разные сущности бок о бок. В числах (не в процентах): у каждой строки разница и стрелка в сторону того, у кого больше.
// Для одного и того же предмета (разные патчи) — ItemOnChampion: что меняется на выбранном чемпионе.
import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { PATCHES, historyOf, stateLabel, valueAt } from "@/lib/patchHistory";
import type { DiffKind } from "@/lib/patchHistory";
import { itemsById, runesById } from "@/data/catalog";
import { CHAMPIONS } from "@/data/champions";
import { ROLES } from "@/data/roles";
import { RUNE_TREES } from "@/data/runeTrees";
import { EntIcon } from "./shared";
import { CHAMP_BASE_BY_ID, formatStat, statAtLevel, type BaseStatKey } from "@/data/champBaseStats";
import { STAT_FORMATTERS } from "@/data/statFormatters";
import { STAT_BY_KEY } from "@/data/statCatalog";
import { StatText } from "@/components/StatText";
import type { Ent } from "./shared";
import { loc, byLoc } from "@/i18n";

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
      label: loc(STAT_BY_KEY[STAT_FORMATTERS[k].stat]) || k,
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
  const tree = (t: string | null) => loc(RUNE_TREES.find((x) => x.key === t)) || "не подтверждена";
  return [
    { label: "Ветка", a: tree(A.tree), b: tree(B.tree), va: null, vb: null, neutral: true },
    { label: "Тип", a: A.key ? "ключевая" : "обычная", b: B.key ? "ключевая" : "обычная", va: null, vb: null, neutral: true },
    { label: "Попала в сборки", a: String(A.usedN), b: String(B.usedN), va: A.usedN, vb: B.usedN, fmt: (d) => String(Math.round(d)) },
  ];
}

// Шапка одного чемпа в своей колонке: крупный аватар, имя, роли.
function ChampHead({ kind, e, align }: { kind: DiffKind; e: Ent; align: "left" | "right" }) {
  const roles = kind === "champions" ? (CHAMPIONS.find((c) => c.id === e.id)?.roles ?? []) : [];
  const roleLabels = roles.map((r) => ROLES.find((x) => x.key === r)?.label ?? r);
  return (
    <div className={cn("flex min-w-0 items-center gap-2.5", align === "right" && "flex-row-reverse text-right")}>
      <EntIcon kind={kind} e={e} px={52} />
      <div className="min-w-0">
        <div className="truncate font-display text-lg font-extrabold leading-tight">{e.label}</div>
        {roleLabels.length > 0 && <div className="truncate text-xs text-txt-3">{roleLabels.join(" · ")}</div>}
      </div>
    </div>
  );
}

export function PairCompare({ kind, a, b }: { kind: DiffKind; a: Ent; b: Ent }) {
  const [lvl, setLvl] = useState(1);
  const rows = kind === "champions" ? championRows(a, b, lvl) : kind === "items" ? itemRows(a, b) : runeRows(a, b);
  const itemA = kind === "items" ? itemsById[a.id] : null;
  const itemB = kind === "items" ? itemsById[b.id] : null;
  // Сводка: кто в скольки статах сильнее.
  const scored = rows.filter((r) => !r.neutral && r.va != null && r.vb != null);
  const winsA = scored.filter((r) => (r.va as number) > (r.vb as number)).length;
  const winsB = scored.filter((r) => (r.vb as number) > (r.va as number)).length;

  return (
    <div className="flex flex-col gap-3">
      {/* Шапка: каждый в своей колонке во всю ширину */}
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 rounded-lg border border-line p-2.5">
        <ChampHead kind={kind} e={a} align="left" />
        <span className="caps text-xs text-txt-3">vs</span>
        <ChampHead kind={kind} e={b} align="right" />
        {scored.length > 0 && (
          <div className="col-span-3 mt-1 flex items-center justify-between border-t border-line pt-2 text-xs">
            <span className={cn("font-semibold", winsA > winsB ? "text-good" : "text-txt-3")}>сильнее в {winsA}</span>
            <span className="text-txt-3">из {scored.length} статов</span>
            <span className={cn("font-semibold", winsB > winsA ? "text-good" : "text-txt-3")}>сильнее в {winsB}</span>
          </div>
        )}
      </div>

      {kind === "champions" && (
        <label className="flex items-center gap-3 text-sm">
          <span className="caps w-24 shrink-0 text-txt-3">Уровень {lvl}</span>
          <input type="range" min={1} max={15} value={lvl} onChange={(e) => setLvl(Number(e.target.value))} style={{ "--v": `${((lvl - 1) / 14) * 100}%` } as React.CSSProperties} className="min-w-0 flex-1" aria-label="Уровень" />
        </label>
      )}

      {rows.length === 0 ? (
        <p className="text-sm text-txt-3">Для этой пары цифр пока нет.</p>
      ) : (
        <div className="flex flex-col">
          {rows.map((r) => {
            const d = r.va != null && r.vb != null ? r.va - r.vb : 0;
            const winA = !r.neutral && d > 0;
            const winB = !r.neutral && d < 0;
            const diff = d !== 0 && r.fmt ? r.fmt(Math.abs(d)).replace(/^\+/, "") : null;
            const max = Math.max(r.va ?? 0, r.vb ?? 0) || 1;
            const aPct = r.va != null ? Math.max(2, (r.va / max) * 100) : 0;
            const bPct = r.vb != null ? Math.max(2, (r.vb / max) * 100) : 0;
            const showBars = !r.neutral && r.va != null && r.vb != null;
            return (
              <div key={r.label} className="border-t border-line py-2">
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className={cn("tnum", winA ? "font-bold text-good" : "text-txt-2")}>{r.a}</span>
                  <span className="shrink-0 text-xs text-txt-3">{r.label}</span>
                  <span className={cn("tnum", winB ? "font-bold text-good" : "text-txt-2")}>{r.b}</span>
                </div>
                {showBars && (
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="flex h-2 flex-1 justify-end overflow-hidden rounded-full bg-surface-2">
                      <span className={cn("h-full rounded-full", winA ? "bg-good" : "bg-txt/25")} style={{ width: `${aPct}%` }} />
                    </div>
                    <span className="tnum w-12 shrink-0 text-center text-xs font-semibold text-good">{diff ? `+${diff}` : ""}</span>
                    <div className="flex h-2 flex-1 overflow-hidden rounded-full bg-surface-2">
                      <span className={cn("h-full rounded-full", winB ? "bg-good" : "bg-txt/25")} style={{ width: `${bPct}%` }} />
                    </div>
                  </div>
                )}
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

      {kind !== "champions" && (
        <p className="text-xs text-txt-3">{kind === "runes" ? "Описание и числа рун подключатся позже." : "Цена не оценивается: дороже не значит хуже."}</p>
      )}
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
            {[...CHAMPIONS].sort(byLoc).map((c) => (
              <option key={c.id} value={c.id} className="bg-[#14171c] text-white">
                {loc(c)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-w-0 flex-1 basis-44 items-center gap-3 text-sm">
          <span className="caps shrink-0 text-txt-3">Ур. {lvl}</span>
          <input type="range" min={1} max={15} value={lvl} onChange={(e) => setLvl(Number(e.target.value))} style={{ "--v": `${((lvl - 1) / 14) * 100}%` } as React.CSSProperties} className="min-w-0 flex-1" aria-label="Уровень" />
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
      <p className="text-xs text-txt-3">Скорость атаки считается приближённо: база чемпиона × (1 + бонус предмета). Урон умений с предметом пока не считается.</p>
    </div>
  );
}

export { PATCHES };
