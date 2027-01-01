// Сборка против сборки одного чемпиона: у каждой стороны свой патч, предметы и ключевая руна.
// Считает тем же движком, что калькулятор: урон каждого умения по цели, КД, щит, лечение, мана, общий урон и время убийства.
import { useMemo, useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { CALC_BY_ID, CALC_ITEM_BY_IMG, fmt } from "@/calc/calcData";
import { CALC } from "@/calc/calcData";
import { itemsById } from "@/data/catalog";
import { recommendedBuild } from "@/calc/buildPresets";
import { BuildSheet } from "./BuildSheet";
import {
  abilityDamage,
  abilityUnlocked,
  autoAttackAvg,
  cdWithHaste,
  computeStats,
  rankAtLevel,
  sumItemStats,
} from "@/lib/calcFormulas";
import { applyChampion, applyItem } from "@/lib/patchApply";
import { PATCHES, stateLabel } from "@/lib/patchHistory";
import { GameIcon } from "@/components/GameIcon";
import { itemsById as ITEMS_BY_ID } from "@/data/catalog";
import { loc } from "@/i18n";

interface Side {
  patch: number;
  items: (string | null)[];
  ks: string; // ключ KEYSTONES или ""
  buffs: string[];
}

const NN = PATCHES.length;

function compute(champId: string, side: Side, lvl: number, T: any) {
  const C0 = CALC_BY_ID[champId];
  const { C, info } = applyChampion(C0, champId, side.patch);
  const itemInfo: string[] = [];
  const list: any[] = side.items
    .map((id) => {
      const it = id ? CALC_ITEM_BY_IMG[id] : null;
      if (!it) return null;
      const patched = applyItem(it, itemsById[id!]?.en, side.patch);
      if (JSON.stringify(patched.s) !== JSON.stringify(it.s) || patched.g !== it.g) itemInfo.push(patched.n);
      return { ...patched, key: id };
    })
    .filter(Boolean);
  const gold = list.reduce((s, i) => s + (i.g ?? 0), 0);
  const kst = side.ks ? CALC.KEYSTONES[side.ks] : null;
  if (kst?.type === "amp" && kst.amp) list.push({ n: kst.n, amp: { label: kst.n, v: kst.amp } });
  if (kst?.type === "stat") list.push({ n: kst.n, s: kst.s ?? (kst.adaptive ? { ad: kst.adaptive.ad } : {}) });
  const A = computeStats(C, lvl, sumItemStats(list));
  const abs: Record<string, { name: string; dmg: number; cd: number; shield: number; heal: number; mana: number }> = {};
  let burst = 0;
  let perSec = 0;
  let heal = 0;
  let shield = 0;
  for (const ab of C.abils) {
    if (ab.k === "P" || !abilityUnlocked(ab.k, lvl)) continue;
    const rank = rankAtLevel(ab.ranks.length, lvl, ab.k === "R");
    const h = abilityDamage(ab, rank, A, T);
    const at = (arr?: number[]) => (arr?.length ? arr[Math.min(rank, arr.length - 1)] : 0);
    const dmg = h?.dmg ?? 0;
    const cd = ab.cd?.length ? cdWithHaste(at(ab.cd), A.ah) : 0;
    const sh = at(ab.fx?.shield);
    const hl = at(ab.fx?.heal) + (h?.heal ?? 0);
    abs[ab.k] = { name: loc(ab) || ab.name, dmg, cd, shield: sh, heal: hl, mana: at(ab.mp) };
    burst += dmg;
    if (cd > 0) perSec += dmg / cd;
    heal += hl;
    shield += sh;
  }
  const aa = autoAttackAvg(A, T).dmg * A.as;
  const ttk = burst >= T.hpCur ? 0 : (T.hpCur - burst) / Math.max(1, perSec + aa);
  return { A, abs, burst, perSec, aa, ttk, gold, heal, shield, info, itemInfo, kstDemo: !!kst?.demo };
}

type Row = { label: string; get: (r: ReturnType<typeof compute>) => number; f?: (n: number) => string; lower?: boolean; neutral?: boolean };
const COLS = ["A", "B", "C"];

export function BuildDuel({ champId, preset = "builds", fixedPatches }: { champId: string; preset?: "builds" | "patch"; fixedPatches?: [number, number] }) {
  const C0 = CALC_BY_ID[champId];
  const [lvl, setLvl] = useState(11);
  const dummy = "fighter";
  const base = useMemo(() => recommendedBuild(champId), [champId]);
  const lock = preset === "patch"; // одна сборка, отличаются только патчи
  const [raw, setSides] = useState<Side[]>(
    lock
      ? [{ patch: -1, items: base, ks: "", buffs: [] }, { patch: NN - 1, items: base, ks: "", buffs: [] }]
      : [{ patch: NN - 1, items: base, ks: "", buffs: [] }, { patch: NN - 1, items: base, ks: "", buffs: [] }],
  );
  const [edit, setEdit] = useState<number | null>(null);
  const sides = useMemo(() => (fixedPatches ? raw.map((x, i) => ({ ...x, patch: fixedPatches[i] ?? x.patch })) : raw), [raw, fixedPatches]);

  const T = useMemo(() => {
    const d = CALC.DUMMY[dummy];
    return { lvl: d.lvl, hp: d.hp, hpCur: d.hp, armor: d.armor, mr: d.mr, name: d.n, demo: true };
  }, [dummy]);

  const res = useMemo(() => (C0 ? sides.map((x) => compute(champId, x, lvl, T)) : []), [C0, champId, sides, lvl, T]);
  if (!C0 || !res.length)
    return <p className="glass-inset rounded-md px-3 py-3 text-sm text-txt-2">Для этого чемпиона пока нет формул умений, сборки не посчитать.</p>;

  const one = (n: number) => n.toFixed(1);
  const ehp = (r: (typeof res)[number], kind: "armor" | "mr", battle: boolean) =>
    Math.round((r.A.hp + (battle ? r.shield : 0)) * (1 + r.A[kind] / 100));
  const set = (i: number, patch: Partial<Side>) => setSides((all) => all.map((x, j) => (j === i || (lock && "patch" in patch === false) ? { ...x, ...patch } : x)));
  const abKeys = ["Q", "W", "E", "R"].filter((k) => res.some((r) => r.abs[k]));
  const sections: { title: string; rows: Row[] }[] = [
    {
      title: "Итого",
      rows: [
        { label: "Урон всех умений (раз)", get: (r) => r.burst },
        { label: "Урон умений в секунду", get: (r) => r.perSec },
        { label: "Урон автоатак в секунду", get: (r) => r.aa },
        { label: "Убьёт цель за, с", get: (r) => r.ttk, f: one, lower: true },
        { label: "Лечение (умения + вампиризм)", get: (r) => r.heal },
        { label: "Щиты умений", get: (r) => r.shield },
        { label: "Стоимость сборки", get: (r) => r.gold, lower: true, neutral: true },
      ],
    },
    {
      title: "Эффективное здоровье",
      rows: [
        { label: "ЭХП от физ. урона, в покое", get: (r) => ehp(r, "armor", false) },
        { label: "ЭХП от маг. урона, в покое", get: (r) => ehp(r, "mr", false) },
        { label: "ЭХП от физ. урона, со щитами умений", get: (r) => ehp(r, "armor", true) },
        { label: "ЭХП от маг. урона, со щитами умений", get: (r) => ehp(r, "mr", true) },
      ],
    },
    {
      title: "Статы",
      rows: [
        { label: "Сила атаки", get: (r) => r.A.ad },
        { label: "Сила умений", get: (r) => r.A.ap },
        { label: "Здоровье", get: (r) => r.A.hp },
        { label: "Броня", get: (r) => r.A.armor },
        { label: "Сопр. магии", get: (r) => r.A.mr },
        { label: "Ускорение умений", get: (r) => r.A.ah },
        { label: "Скорость атаки", get: (r) => r.A.as, f: (n) => n.toFixed(2) },
      ],
    },
    {
      title: "Умения",
      rows: abKeys.flatMap((k): Row[] => {
        const nm = res.map((r) => r.abs[k]?.name).find(Boolean) ?? "";
        return [
          { label: `${k} · ${nm}: урон`, get: (r) => r.abs[k]?.dmg ?? 0 },
          { label: `${k}: перезарядка, с`, get: (r) => r.abs[k]?.cd ?? 0, f: one, lower: true },
          { label: `${k}: щит`, get: (r) => r.abs[k]?.shield ?? 0 },
          { label: `${k}: лечение`, get: (r) => r.abs[k]?.heal ?? 0 },
          { label: `${k}: мана`, get: (r) => r.abs[k]?.mana ?? 0, lower: true, neutral: true },
        ];
      }),
    },
  ];

  const n = res.length;
  const gridCols = { gridTemplateColumns: `minmax(0,1.15fr) repeat(${n}, minmax(0,1fr))` };
  const colName = (i: number) => (lock ? (i === 0 ? "До" : "После") : COLS[i]);
  const miniBuild = (i: number) => (
    <div className="grid max-w-[200px] grid-cols-4 gap-1">
      {sides[i].items.map((id, k) => (
        <span key={k} className="grid aspect-square place-items-center overflow-hidden rounded bg-white/5">
          {id && ITEMS_BY_ID[id] ? <GameIcon kind="items" name={ITEMS_BY_ID[id].en} size={36} className="max-w-full" /> : null}
        </span>
      ))}
      <span className="grid aspect-square place-items-center overflow-hidden rounded-full bg-white/5 text-xs text-txt-3">
        {sides[i].ks && CALC.KEYSTONES[sides[i].ks] ? CALC.KEYSTONES[sides[i].ks].n.slice(0, 3) : "—"}
      </span>
    </div>
  );
  const skipped = [...new Set(res.flatMap((r) => r.info.skipped))];
  const addCol = () => setSides((a) => [...a, { ...a[a.length - 1], items: [...a[a.length - 1].items] }]);
  const cur = edit !== null ? sides[Math.min(edit, n - 1)] : null;
  return (
    <section className="flex flex-col gap-2.5">
      <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${lock ? 1 : n}, minmax(0,1fr))` }}>
        {(lock ? [0] : sides.map((_, i) => i)).map((i) => (
          <div key={i} className="glass-inset flex min-w-0 flex-col gap-1.5 rounded-lg p-2">
            <button type="button" onClick={() => setEdit(i)} className="press flex min-w-0 flex-col gap-1.5 text-left" aria-label={`Изменить сборку ${colName(i)}`}>
              <span className="flex items-center justify-between gap-1">
                <b className="caps text-txt-2">{lock ? "Сборка" : COLS[i]}</b>
                <Pencil className="size-3.5 text-txt-3" />
              </span>
              <div>{miniBuild(i)}</div>
            </button>
            {!lock && (
              <select
                aria-label={`Патч, колонка ${COLS[i]}`}
                value={sides[i].patch}
                onChange={(e) => set(i, { patch: Number(e.target.value) })}
                className="glass-ctl h-8 w-full min-w-0 rounded-md border border-line-strong bg-transparent px-1 text-sm text-txt"
              >
                {Array.from({ length: NN + 1 }, (_, k) => k - 1).map((v) => (
                  <option key={v} value={v} className="bg-[#14171c] text-white">{stateLabel(v)}</option>
                ))}
              </select>
            )}
          </div>
        ))}
      </div>
      <div className="flex items-center gap-3">
        <span className="caps w-16 shrink-0 text-txt-3">Ур. {lvl}</span>
        <input type="range" min={1} max={15} value={lvl} onChange={(e) => setLvl(Number(e.target.value))} style={{ "--v": `${((lvl - 1) / 14) * 100}%` } as React.CSSProperties} className="min-w-0 flex-1" aria-label="Уровень" />
        {!lock && n < 3 && (
          <button type="button" onClick={addCol} className="press glass-ctl flex h-9 shrink-0 items-center gap-1 rounded-md px-2 text-sm text-txt-2">
            <Plus className="size-4" /> колонка
          </button>
        )}
      </div>

      <div className="sticky top-0 z-10 grid items-center gap-x-2 border-b border-line bg-[#0b0e12]/85 py-1.5 backdrop-blur" style={gridCols}>
        <span />
        {sides.map((s, i) => (
          <span key={i} className="min-w-0 text-right">
            <b className="block truncate text-sm">{colName(i)}</b>
            <span className="block truncate text-xs text-txt-3">{stateLabel(s.patch)}</span>
          </span>
        ))}
      </div>
      {sections.map(
        (sec) =>
          sec.rows.some((r) => res.some((x) => r.get(x))) && (
            <div key={sec.title}>
              <p className="caps mb-0.5 mt-1 text-txt-3">{sec.title}</p>
              <div className="grid items-start gap-x-2" style={gridCols}>
                {sec.rows
                  .filter((r) => res.some((x) => r.get(x)))
                  .map((r) => {
                    const f = r.f ?? fmt;
                    const vals = res.map(r.get);
                    const best = r.neutral ? NaN : r.lower ? Math.min(...vals) : Math.max(...vals);
                    const unique = !r.neutral && vals.filter((v) => Math.abs(v - best) < 0.05).length === 1;
                    return (
                      <div key={r.label} className="contents">
                        <span className="border-t border-line py-2 text-xs leading-tight text-txt-3">{r.label}</span>
                        {vals.map((v, i) => {
                          const d = v - vals[0];
                          const good = r.lower ? d < 0 : d > 0;
                          return (
                            <span key={i} className={cn("tnum border-t border-line py-1.5 text-right text-lg leading-tight", unique && Math.abs(v - best) < 0.05 ? "font-bold text-good" : "text-txt")}>
                              {f(v)}
                              {i > 0 && Math.abs(d) >= 0.05 ? (
                                <span className={cn("block text-xs font-semibold", r.neutral ? "text-txt-3" : good ? "text-good" : "text-bad")}>
                                  {d > 0 ? "▲" : "▼"} {f(Math.abs(d))}
                                </span>
                              ) : (
                                <span className="block text-xs">&nbsp;</span>
                              )}
                            </span>
                          );
                        })}
                      </div>
                    );
                  })}
              </div>
            </div>
          ),
      )}

      <p className="text-xs text-txt-3">Цифры приблизительные (одна цель, боец). Зелёное лучше, ▲▼ разница с первой колонкой.</p>
      {res.some((r) => r.info.applied.length || r.itemInfo.length) && (
        <details className="glass-inset rounded-md px-3 py-2 text-xs text-txt-2">
          <summary className="cursor-pointer font-semibold text-txt">Что применено из патчей</summary>
          {res.map((r, i) => (
            <p key={i} className="mt-1">
              {colName(i)} ({stateLabel(sides[i].patch)}): {r.info.applied.join("; ") || "—"}
              {r.itemInfo.length ? `. Предметы: ${r.itemInfo.join(", ")}` : ""}
            </p>
          ))}
          {skipped.length > 0 && <p className="mt-1 text-txt-3">Не применено автоматически (в расчёте не участвует): {skipped.join("; ")}</p>}
        </details>
      )}

      {edit !== null && cur && (
        <BuildSheet
          title={lock ? "Сборка" : `Сборка ${COLS[Math.min(edit, n - 1)]}`}
          items={cur.items}
          ks={cur.ks}
          buffs={cur.buffs}
          onChange={(p) => set(Math.min(edit, n - 1), p)}
          onClose={() => setEdit(null)}
          onCopy={!lock && n < 3 ? () => setSides((a) => [...a, { ...a[edit], items: [...a[edit].items] }]) : undefined}
          onRemove={!lock && n > 2 ? () => setSides((a) => a.filter((_, j) => j !== edit)) : undefined}
        />
      )}
    </section>
  );
}
