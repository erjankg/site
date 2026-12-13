// Сборка против сборки одного чемпиона: у каждой стороны свой патч, предметы и ключевая руна.
// Считает тем же движком, что калькулятор: урон каждого умения по цели, КД, щит, лечение, мана, общий урон и время убийства.
import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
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

type R = { label: string; a: number; b: number; f?: (n: number) => string; lower?: boolean; neutral?: boolean };

export function BuildDuel({ champId }: { champId: string }) {
  const C0 = CALC_BY_ID[champId];
  const [lvl, setLvl] = useState(11);
  const [dummy, setDummy] = useState("fighter");
  const base = useMemo(() => recommendedBuild(champId), [champId]);
  const [left, setLeft] = useState<Side>({ patch: -1, items: base, ks: "" });
  const [right, setRight] = useState<Side>({ patch: NN - 1, items: base, ks: "" });
  const [slot, setSlot] = useState<{ side: "l" | "r"; i: number } | null>(null);

  const T = useMemo(() => {
    const d = CALC.DUMMY[dummy];
    return { lvl: d.lvl, hp: d.hp, hpCur: d.hp, armor: d.armor, mr: d.mr, name: d.n, demo: true };
  }, [dummy]);

  const a = useMemo(() => (C0 ? compute(champId, left, lvl, T) : null), [C0, champId, left, lvl, T]);
  const b = useMemo(() => (C0 ? compute(champId, right, lvl, T) : null), [C0, champId, right, lvl, T]);
  if (!C0 || !a || !b)
    return <p className="glass-inset rounded-md px-3 py-3 text-sm text-txt-2">Для этого чемпиона пока нет формул умений, сборки не посчитать.</p>;

  const one = (n: number) => n.toFixed(1);
  const sections: { title: string; rows: R[] }[] = [
    {
      title: "Итого",
      rows: [
        { label: "Урон всех умений (раз)", a: a.burst, b: b.burst },
        { label: "Урон умений в секунду", a: a.perSec, b: b.perSec },
        { label: "Урон автоатак в секунду", a: a.aa, b: b.aa },
        { label: "Убьёт цель за, с", a: a.ttk, b: b.ttk, f: one, lower: true },
        { label: "Лечение (умения + вампиризм)", a: a.heal, b: b.heal },
        { label: "Щиты умений", a: a.shield, b: b.shield },
        { label: "Стоимость сборки", a: a.gold, b: b.gold, lower: true, neutral: true },
      ],
    },
    {
      title: "Статы",
      rows: [
        { label: "Сила атаки", a: a.A.ad, b: b.A.ad },
        { label: "Сила умений", a: a.A.ap, b: b.A.ap },
        { label: "Здоровье", a: a.A.hp, b: b.A.hp },
        { label: "Броня", a: a.A.armor, b: b.A.armor },
        { label: "Сопр. магии", a: a.A.mr, b: b.A.mr },
        { label: "Ускорение умений", a: a.A.ah, b: b.A.ah },
        { label: "Скорость атаки", a: a.A.as, b: b.A.as, f: (n) => n.toFixed(2) },
      ],
    },
    {
      title: "Умения",
      rows: ["Q", "W", "E", "R"].flatMap((k): R[] => {
        const x = a.abs[k];
        const y = b.abs[k];
        if (!x && !y) return [];
        const nm = `${k} · ${(x ?? y).name}`;
        return [
          { label: `${nm}: урон`, a: x?.dmg ?? 0, b: y?.dmg ?? 0 },
          { label: `${k}: перезарядка, с`, a: x?.cd ?? 0, b: y?.cd ?? 0, f: one, lower: true },
          { label: `${k}: щит`, a: x?.shield ?? 0, b: y?.shield ?? 0 },
          { label: `${k}: лечение`, a: x?.heal ?? 0, b: y?.heal ?? 0 },
          { label: `${k}: мана`, a: x?.mana ?? 0, b: y?.mana ?? 0, lower: true, neutral: true },
        ];
      }),
    },
  ];

  const sideCard = (tag: string, side: Side, set: (s: Side) => void, which: "l" | "r", other: Side) => (
    <div className="glass-inset flex min-w-0 flex-col gap-2 rounded-lg p-2.5">
      <span className="caps text-txt-3">{tag}</span>
      <label className="flex flex-col gap-1">
        <span className="text-xs text-txt-3">Патч</span>
        <select
          value={side.patch}
          onChange={(e) => set({ ...side, patch: Number(e.target.value) })}
          className="glass-ctl h-10 w-full min-w-0 rounded-md border border-line-strong bg-transparent px-2 text-base text-txt"
        >
          {Array.from({ length: NN + 1 }, (_, i) => i - 1).map((s) => (
            <option key={s} value={s} className="bg-[#14171c] text-white">
              {stateLabel(s)}
            </option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-4 gap-1">
        {side.items.map((id, i) => (
          <button
            key={i}
            type="button"
            title={SLOT_NAMES[i]}
            onClick={() => setSlot({ side: which, i })}
            className="press glass-ctl grid aspect-square place-items-center overflow-hidden rounded-md"
          >
            {id && itemsById[id] ? (
              <GameIcon kind="items" name={itemsById[id].en} size={36} />
            ) : (
              <span className="text-[10px] text-txt-3">{SLOT_NAMES[i]}</span>
            )}
          </button>
        ))}
      </div>
      <label className="flex flex-col gap-1">
        <span className="text-xs text-txt-3">Ключевая руна</span>
        <select
          value={side.ks}
          onChange={(e) => set({ ...side, ks: e.target.value })}
          className="glass-ctl h-9 w-full min-w-0 rounded-md border border-line-strong bg-transparent px-2 text-sm text-txt"
        >
          <option value="" className="bg-[#14171c] text-white">
            без руны
          </option>
          {Object.entries(CALC.KEYSTONES).map(([k, v]: [string, any]) => (
            <option key={k} value={k} className="bg-[#14171c] text-white">
              {v.n}
            </option>
          ))}
        </select>
      </label>
      <button type="button" onClick={() => set({ ...side, items: [...other.items], ks: other.ks })} className="press glass-ctl h-8 rounded-md px-2 text-xs text-txt-2">
        Взять сборку с другой стороны
      </button>
    </div>
  );

  const skipped = [...new Set([...a.info.skipped, ...b.info.skipped])];
  return (
    <section className="flex flex-col gap-3 border-t border-line pt-4">
      <div>
        <h3 className="font-display text-lg font-bold">Сборка против сборки: умения, урон, щиты, лечение</h3>
        <p className="text-xs text-txt-3">
          У каждой стороны свой патч, предметы и руна. Цифры умений и предметов берутся на выбранном патче из патчноутов; считает движок калькулятора.
        </p>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-stretch gap-2">
        {sideCard("Слева", left, setLeft, "l", right)}
        <span className="grid place-items-center text-sm font-bold text-txt-3">VS</span>
        {sideCard("Справа", right, setRight, "r", left)}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex min-w-0 flex-1 basis-48 items-center gap-3 text-sm">
          <span className="caps w-20 shrink-0 text-txt-3">Уровень {lvl}</span>
          <input type="range" min={1} max={15} value={lvl} onChange={(e) => setLvl(Number(e.target.value))} className="min-w-0 flex-1" aria-label="Уровень" />
        </label>
        <div className="flex gap-1" role="radiogroup" aria-label="Цель">
          {Object.entries(CALC.DUMMY).map(([k, d]: [string, any]) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={dummy === k}
              onClick={() => setDummy(k)}
              className={cn("press h-9 rounded-md px-3 text-sm", dummy === k ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}
            >
              {d.n}
            </button>
          ))}
        </div>
      </div>

      {sections.map(
        (sec) =>
          sec.rows.some((r) => r.a || r.b) && (
            <div key={sec.title}>
              <p className="caps mb-1 text-txt-3">{sec.title}</p>
              <div className="grid grid-cols-[minmax(0,1fr)_minmax(96px,auto)_minmax(0,1fr)] items-center gap-x-3 text-base">
                {sec.rows
                  .filter((r) => r.a || r.b)
                  .map((r) => {
                    const f = r.f ?? fmt;
                    const d = r.a - r.b;
                    const better = r.neutral ? 0 : r.lower ? -d : d; // >0 — слева лучше
                    const eps = Math.abs(d) < 0.05;
                    return (
                      <div key={r.label} className="contents">
                        <span className={cn("tnum border-t border-line py-2 text-right", !eps && better > 0 ? "font-bold text-good" : "text-txt-2")}>{f(r.a)}</span>
                        <span className="flex flex-col items-center border-t border-line py-1.5 text-center leading-tight">
                          <span className="text-xs text-txt-3">{r.label}</span>
                          {!eps && (
                            <span className={cn("tnum inline-flex items-center gap-0.5 text-sm font-semibold", r.neutral ? "text-txt-3" : "text-good")}>
                              {!r.neutral && better > 0 && <ArrowLeft className="size-3.5" strokeWidth={3} aria-label="лучше слева" />}
                              {f(Math.abs(d))}
                              {!r.neutral && better < 0 && <ArrowRight className="size-3.5" strokeWidth={3} aria-label="лучше справа" />}
                            </span>
                          )}
                        </span>
                        <span className={cn("tnum border-t border-line py-2", !eps && better < 0 ? "font-bold text-good" : "text-txt-2")}>{f(r.b)}</span>
                      </div>
                    );
                  })}
              </div>
            </div>
          ),
      )}

      <p className="text-xs text-txt-3">
        Цель: {T.name} (приблизительные цифры), урон по одной цели. Зелёным и стрелкой — где лучше (для КД, маны и времени убийства лучше меньше). Щит и лечение
        показаны, только если они есть в данных умения.
      </p>
      {(a.info.applied.length > 0 || b.info.applied.length > 0 || a.itemInfo.length > 0 || b.itemInfo.length > 0) && (
        <details className="glass-inset rounded-md px-3 py-2 text-xs text-txt-2">
          <summary className="cursor-pointer font-semibold text-txt">Что применено из патчей</summary>
          <p className="mt-1">
            Слева ({stateLabel(left.patch)}): {a.info.applied.join("; ") || "—"}
            {a.itemInfo.length ? `. Предметы: ${a.itemInfo.join(", ")}` : ""}
          </p>
          <p className="mt-1">
            Справа ({stateLabel(right.patch)}): {b.info.applied.join("; ") || "—"}
            {b.itemInfo.length ? `. Предметы: ${b.itemInfo.join(", ")}` : ""}
          </p>
          {skipped.length > 0 && (
            <p className="mt-1 text-txt-3">Не применено автоматически (формат не разобран, в расчёте не участвует): {skipped.join("; ")}</p>
          )}
        </details>
      )}

      {slot && (
        <ItemPickerModal
          title={`Слот: ${SLOT_NAMES[slot.i]}`}
          slotHint={slot.i === 0 ? "boots" : undefined}
          value={(slot.side === "l" ? left : right).items[slot.i]}
          onClose={() => setSlot(null)}
          onPick={(id) => {
            const set = slot.side === "l" ? setLeft : setRight;
            const s = slot.side === "l" ? left : right;
            set({ ...s, items: s.items.map((x, i) => (i === slot.i ? id : x)) });
            setSlot(null);
          }}
        />
      )}
    </section>
  );
}
