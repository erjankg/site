import { isHidden } from "@/nav/hidden";
// Золотоэффективность предмета: сколько золота «стоят» его статы по ориентирным ценам и как это соотносится с ценой предмета.
// Цены статов — общий ориентир (демо): в Wild Rift точные значения отличаются, поэтому важна разница между патчами, а не абсолют.
import { useMemo, useState } from "react";
import { Panel as Card } from "@/components/Panel";
import { STAT_FORMATTERS } from "@/data/statFormatters";
import { applyItem } from "@/lib/patchApply";
import { PATCHES, stateLabel } from "@/lib/patchHistory";

/** золото за 1 единицу стата (для крита/AS/вампиризма — за 1 %) */
export const GOLD_PER: Record<string, { g: number; label: string }> = {
  ad: { g: 35, label: "Сила атаки" },
  ap: { g: 21.75, label: "Сила умений" },
  hp: { g: 2.67, label: "Здоровье" },
  mp: { g: 1.4, label: "Мана" },
  armor: { g: 20, label: "Броня" },
  mr: { g: 18, label: "Сопротивление магии" },
  as: { g: 25, label: "Скорость атаки" },
  crit: { g: 40, label: "Шанс крита" },
  ah: { g: 26.7, label: "Ускорение умений" },
  ms: { g: 12, label: "Скорость бега" },
  ls: { g: 27.5, label: "Вампиризм" },
  omni: { g: 55, label: "Омнивамп" },
  hsp: { g: 30, label: "Сила лечения и щитов" },
};

const STATES = [-1, ...PATCHES.map((_, i) => i)];

export function calc(stats: Record<string, number>, price: number, en: string, state: number) {
  const it = applyItem({ g: price, s: { ...stats } }, en, state);
  const rows = Object.entries(GOLD_PER)
    .filter(([k]) => (it.s?.[k] ?? 0) > 0)
    .map(([k, c]) => ({ k, label: c.label, v: it.s[k] as number, gold: Math.round((it.s[k] as number) * c.g) }));
  const total = rows.reduce((a, r) => a + r.gold, 0);
  return { rows, total, price: it.g as number, eff: it.g > 0 ? (total / it.g) * 100 : 0 };
}

function PatchSelect({ value, onChange, id }: { value: number; onChange: (n: number) => void; id: string }) {
  return (
    <select
      id={id}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="glass-ctl h-9 w-full rounded-sm px-2 text-sm"
    >
      {STATES.map((s) => (
        <option key={s} value={s}>
          {stateLabel(s)}
        </option>
      ))}
    </select>
  );
}

export function GoldEfficiency({ en, stats, price }: { en: string; stats: Record<string, number>; price: number }) {
  if (isHidden("gold")) return null; // «Золото» пока скрыто (nav/hidden.ts)
  const [a, setA] = useState(-1);
  const [b, setB] = useState(PATCHES.length - 1);
  const A = useMemo(() => calc(stats, price, en, a), [stats, price, en, a]);
  const B = useMemo(() => calc(stats, price, en, b), [stats, price, en, b]);
  if (!price || !Object.keys(stats).some((k) => GOLD_PER[k])) return null;
  const keys = Array.from(new Set([...A.rows, ...B.rows].map((r) => r.k)));
  const get = (X: typeof A, k: string) => X.rows.find((r) => r.k === k);
  const d = B.eff - A.eff;
  return (
    <Card title="Золотоэффективность">
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1 text-xs text-txt-3" htmlFor="ge-a">
          Патч «до»
          <PatchSelect id="ge-a" value={a} onChange={setA} />
        </label>
        <label className="flex flex-col gap-1 text-xs text-txt-3" htmlFor="ge-b">
          Патч «после»
          <PatchSelect id="ge-b" value={b} onChange={setB} />
        </label>
      </div>
      <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-4 gap-y-1.5 text-sm">
        <span className="text-xs text-txt-3">Стат</span>
        <span className="tnum text-right text-xs text-txt-3">{stateLabel(a)}</span>
        <span className="tnum text-right text-xs text-txt-3">{stateLabel(b)}</span>
        {keys.map((k) => {
          const x = get(A, k);
          const y = get(B, k);
          const fmt = STAT_FORMATTERS[k]?.fmt;
          return (
            <div key={k} className="contents">
              <span className="truncate">{GOLD_PER[k].label}</span>
              <span className="tnum text-right text-txt-2">
                {x ? `${fmt ? fmt(x.v) : x.v} · ${x.gold}` : "—"}
              </span>
              <span className="tnum text-right text-txt-2">
                {y ? `${fmt ? fmt(y.v) : y.v} · ${y.gold}` : "—"}
              </span>
            </div>
          );
        })}
        <span className="mt-1 border-t border-line pt-2 font-semibold">Статы в золоте</span>
        <span className="tnum mt-1 border-t border-line pt-2 text-right font-semibold">{A.total}</span>
        <span className="tnum mt-1 border-t border-line pt-2 text-right font-semibold">{B.total}</span>
        <span className="font-semibold">Цена</span>
        <span className="tnum text-right font-semibold">{A.price}</span>
        <span className="tnum text-right font-semibold">{B.price}</span>
        <span className="font-semibold">Эффективность</span>
        <span className="tnum text-right font-bold">{A.eff.toFixed(0)}%</span>
        <span className="tnum text-right font-bold">{B.eff.toFixed(0)}%</span>
      </div>
      {a !== b && (
        <p className={`mt-3 text-sm font-semibold ${d > 0.5 ? "text-good" : d < -0.5 ? "text-bad" : "text-txt-2"}`}>
          {d > 0.5 ? "▲" : d < -0.5 ? "▼" : "="} {d > 0 ? "+" : ""}
          {d.toFixed(0)} п.п. эффективности
        </p>
      )}
      <p className="mt-2 text-xs text-txt-3">
        Демо: цены статов — общий ориентир (например, 35 золота за 1 AD). Пассивки и активки предмета не оцениваются.
        Сценарии («анти-хил за 800 на второй минуте») пока не считаются.
      </p>
      <a href="#gold" className="press mt-3 inline-flex h-9 items-center rounded-sm border border-line px-3 text-sm text-txt-2">
        Рейтинг всех предметов по золоту
      </a>
    </Card>
  );
}
