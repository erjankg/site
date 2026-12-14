// Сборка против сборки одного чемпиона: у каждой стороны свой патч, предметы и ключевая руна.
// Считает тем же движком, что калькулятор: урон каждого умения по цели, КД, щит, лечение, мана, общий урон и время убийства.
import { useMemo, useState } from "react";
import { Copy, X, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { CALC_BY_ID, CALC_ITEM_BY_IMG, fmt } from "@/calc/calcData";
import { CALC } from "@/calc/calcData";
import { itemsById } from "@/data/catalog";
import { recommendedBuild } from "@/calc/buildPresets";
import { ItemPickerModal } from "@/calc/ItemPickerModal";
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

interface Side {
  patch: number;
  items: (string | null)[];
  ks: string; // ключ KEYSTONES или ""
}

const SLOT_NAMES = ["Ботинки", "1", "2", "3", "4", "5", "Актив"];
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
    abs[ab.k] = { name: ab.ru || ab.name, dmg, cd, shield: sh, heal: hl, mana: at(ab.mp) };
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
  const [dummy, setDummy] = useState("fighter");
  const base = useMemo(() => recommendedBuild(champId), [champId]);
  const lock = preset === "patch"; // одна сборка, отличаются только патчи
  const [raw, setSides] = useState<Side[]>(
    lock
      ? [{ patch: -1, items: base, ks: "" }, { patch: NN - 1, items: base, ks: "" }]
      : [{ patch: NN - 1, items: base, ks: "" }, { patch: NN - 1, items: base, ks: "" }],
  );
  const [slot, setSlot] = useState<{ side: number; i: number } | null>(null);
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

  const gridCols = { gridTemplateColumns: `minmax(120px,1.3fr) repeat(${res.length}, minmax(0,1fr))` };
  const buildEditor = (i: number) => (
    <>
      <div className="grid grid-cols-4 gap-1">
        {sides[i].items.map((id, k) => (
          <button
            key={k}
            type="button"
            title={SLOT_NAMES[k]}
            onClick={() => setSlot({ side: i, i: k })}
            className="press glass-ctl grid aspect-square place-items-center overflow-hidden rounded-md"
          >
            {id && itemsById[id] ? <GameIcon kind="items" name={itemsById[id].en} size={36} /> : <span className="text-[10px] text-txt-3">{SLOT_NAMES[k]}</span>}
          </button>
        ))}
      </div>
      <label className="flex flex-col gap-1">
        <span className="text-xs text-txt-3">Ключевая руна</span>
        <select
          value={sides[i].ks}
          onChange={(e) => set(i, { ks: e.target.value })}
          className="glass-ctl h-9 w-full min-w-0 rounded-md border border-line-strong bg-transparent px-2 text-sm text-txt"
        >
          <option value="" className="bg-[#14171c] text-white">без руны</option>
          {Object.entries(CALC.KEYSTONES).map(([k, v]: [string, any]) => (
            <option key={k} value={k} className="bg-[#14171c] text-white">{v.n}</option>
          ))}
        </select>
      </label>
    </>
  );

  const patchSelect = (i: number) => (
    <label className="flex flex-col gap-1">
      <span className="text-xs text-txt-3">Патч</span>
      <select
        value={sides[i].patch}
        onChange={(e) => set(i, { patch: Number(e.target.value) })}
        className="glass-ctl h-10 w-full min-w-0 rounded-md border border-line-strong bg-transparent px-2 text-base text-txt"
      >
        {Array.from({ length: NN + 1 }, (_, k) => k - 1).map((v) => (
          <option key={v} value={v} className="bg-[#14171c] text-white">{stateLabel(v)}</option>
        ))}
      </select>
    </label>
  );

  function sd0(i: number) {
    return sides[i].patch;
  }
  const skipped = [...new Set(res.flatMap((r) => r.info.skipped))];
  return (
    <section className="flex flex-col gap-3">
      {lock && (
        <div className="glass-inset flex flex-col gap-2 rounded-lg p-2.5">
          <span className="caps text-txt-3">Одна сборка для обоих патчей</span>
          {buildEditor(0)}
        </div>
      )}
      <div className="scroll-thin flex snap-x snap-mandatory gap-2 overflow-x-auto pb-1 md:overflow-visible">
        {sides.map((_, i) => (
          <div key={i} className="glass-inset flex min-w-0 shrink-0 basis-[85%] snap-start flex-col gap-2 rounded-lg p-2.5 md:flex-1 md:basis-0">
            <div className="flex items-center justify-between">
              <span className="caps text-txt-3">Колонка {COLS[i]}</span>
              <span className="flex gap-1">
                {sides.length < 3 && (
                  <button type="button" aria-label="Копировать колонку" onClick={() => setSides((a) => [...a, { ...a[i], items: [...a[i].items] }])} className="press glass-ctl grid size-8 place-items-center rounded-md">
                    <Copy className="size-4" />
                  </button>
                )}
                {sides.length > 2 && (
                  <button type="button" aria-label="Убрать колонку" onClick={() => setSides((a) => a.filter((_, j) => j !== i))} className="press glass-ctl grid size-8 place-items-center rounded-md">
                    <X className="size-4" />
                  </button>
                )}
              </span>
            </div>
            {fixedPatches ? <p className="text-sm font-semibold">{stateLabel(sd0(i))}</p> : patchSelect(i)}
            {!lock && buildEditor(i)}
          </div>
        ))}
        {sides.length < 3 && (
          <button type="button" onClick={() => setSides((a) => [...a, { ...a[a.length - 1], items: [...a[a.length - 1].items] }])} className="press glass-ctl hidden shrink-0 place-items-center rounded-lg px-4 text-sm text-txt-2 md:grid">
            <Plus className="mb-1 size-5" /> Колонка
          </button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex min-w-0 flex-1 basis-48 items-center gap-3 text-sm">
          <span className="caps w-20 shrink-0 text-txt-3">Уровень {lvl}</span>
          <input type="range" min={1} max={15} value={lvl} onChange={(e) => setLvl(Number(e.target.value))} className="min-w-0 flex-1" aria-label="Уровень" />
        </label>
        <div className="flex gap-1" role="radiogroup" aria-label="Цель">
          {Object.entries(CALC.DUMMY).map(([k, d]: [string, any]) => (
            <button key={k} type="button" role="radio" aria-checked={dummy === k} onClick={() => setDummy(k)} className={cn("press h-9 rounded-md px-3 text-sm", dummy === k ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}>
              {d.n}
            </button>
          ))}
        </div>
      </div>

      <div className="sticky top-0 z-10 grid items-center gap-x-2 border-b border-line bg-[#0b0e12]/80 py-1.5 backdrop-blur" style={gridCols}>
        <span className="caps text-txt-3">Результат</span>
        {sides.map((_, i) => (
          <span key={i} className="tnum truncate text-right text-xs font-semibold text-txt-2">
            {COLS[i]} · {stateLabel(sides[i].patch)}
          </span>
        ))}
      </div>
      {sections.map(
        (sec) =>
          sec.rows.some((r) => res.some((x) => r.get(x))) && (
            <div key={sec.title}>
              <p className="caps mb-1 text-txt-3">{sec.title}</p>
              <div className="grid items-center gap-x-2 text-base" style={gridCols}>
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
                            <span key={i} className={cn("tnum border-t border-line py-2 text-right", unique && Math.abs(v - best) < 0.05 ? "font-bold text-good" : "text-txt-2")}>
                              {f(v)}
                              {i > 0 && Math.abs(d) >= 0.05 && (
                                <span className={cn("ml-1 text-[11px] font-semibold", r.neutral ? "text-txt-3" : good ? "text-good" : "text-bad")}>
                                  {d > 0 ? "▲" : "▼"}
                                  {f(Math.abs(d))}
                                </span>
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

      <p className="text-xs text-txt-3">
        Цель: {T.name} (приблизительные цифры), урон по одной цели. Зелёным выделено лучшее значение, стрелка показывает разницу с колонкой A (для КД, маны и времени убийства лучше меньше).
        ЭХП со щитами умений считает только щиты, которые есть в данных. Щит и лечение показаны, только если они есть в данных умения.
      </p>
      {res.some((r) => r.info.applied.length || r.itemInfo.length) && (
        <details className="glass-inset rounded-md px-3 py-2 text-xs text-txt-2">
          <summary className="cursor-pointer font-semibold text-txt">Что применено из патчей</summary>
          {res.map((r, i) => (
            <p key={i} className="mt-1">
              {COLS[i]} ({stateLabel(sides[i].patch)}): {r.info.applied.join("; ") || "—"}
              {r.itemInfo.length ? `. Предметы: ${r.itemInfo.join(", ")}` : ""}
            </p>
          ))}
          {skipped.length > 0 && <p className="mt-1 text-txt-3">Не применено автоматически (формат не разобран, в расчёте не участвует): {skipped.join("; ")}</p>}
        </details>
      )}

      {slot && (
        <ItemPickerModal
          title={`Слот: ${SLOT_NAMES[slot.i]}`}
          slotHint={slot.i === 0 ? "boots" : undefined}
          value={sides[slot.side].items[slot.i]}
          onClose={() => setSlot(null)}
          onPick={(id) => {
            const items = sides[slot.side].items.map((x, k) => (k === slot.i ? id : x));
            set(slot.side, { items });
            setSlot(null);
          }}
        />
      )}
    </section>
  );
}
