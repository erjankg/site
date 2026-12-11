// min: V9 — вкладка «Сравнение»: две сборки из пресетов, таблица показателей (лучшее — зелёным)
import { useState } from "react";
import { cn } from "@/lib/utils"; // min: E
import { Panel as Card } from "@/components/Panel"; // min: q
import { computeStats } from "@/lib/calcFormulas"; // min: kl
import { CALC_ITEM_BY_IMG, fmt } from "./calcData"; // min: re
import { dpsSummary, buildBonus } from "./dpsSummary"; // min: Xd, Q9
import { type Build } from "./BuildEditor";

export function BuildCompare({ C, lvl, builds, kst, T }: { C: any; lvl: number; builds: Build[]; kst: any; T: any }) {
  const [left, setLeft] = useState(0);
  const [right, setRight] = useState(1);

  const calc = (bi: number) => {
    const bonus = buildBonus(builds[bi].items);
    if (kst?.type === "amp" && kst.amp) bonus.amps = [...(bonus.amps ?? []), { label: kst.n, v: kst.amp }];
    const At = computeStats(C, lvl, bonus);
    const r = dpsSummary(C, lvl, At, T);
    const gold = builds[bi].items.reduce((y, S) => y + (S ? CALC_ITEM_BY_IMG[S]?.g ?? 0 : 0), 0);
    const ttk = r.burst >= T.hpCur ? 0 : (T.hpCur - r.burst) / Math.max(1, r.perSec + r.aa);
    return { At, r, gold, ttk, empty: !builds[bi].items.some((y) => y && CALC_ITEM_BY_IMG[y]) };
  };
  const a = calc(left);
  const b = calc(right);

  // [подпись, слева, справа, формат, больше = лучше]
  const rows: [string, number, number, (n: number) => string, boolean][] = [
    ["Урон всех умений (раз)", a.r.burst, b.r.burst, fmt, true],
    ["Урон умений в секунду", a.r.perSec, b.r.perSec, fmt, true],
    ["Урон автоатак в секунду", a.r.aa, b.r.aa, fmt, true],
    ["Убьёт за, с", a.ttk, b.ttk, (w) => (w === 0 ? "сразу" : w.toFixed(1)), false],
    ["Сила атаки", a.At.ad, b.At.ad, fmt, true],
    ["Сила умений", a.At.ap, b.At.ap, fmt, true],
    ["Здоровье", a.At.hp, b.At.hp, fmt, true],
    ["Стоимость", a.gold, b.gold, fmt, false],
  ];

  const presetRadio = (value: number, set: (i: number) => void, label: string) => (
    <div className="grid grid-cols-3 gap-1" role="radiogroup" aria-label={label}>
      {builds.map((bd, g) => (
        <button
          key={g}
          type="button"
          role="radio"
          aria-checked={value === g}
          onClick={() => set(g)}
          className={cn(
            "press h-9 truncate rounded-sm px-1 text-sm",
            value === g ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2",
          )}
        >
          {g + 1}. {bd.name}
        </button>
      ))}
    </div>
  );

  return (
    <Card title="Сравнение сборок" subtitle={`Одна цель (${T.name}), один уровень. Зелёным — что лучше.`}>
      <div className="grid grid-cols-2 gap-3">
        {presetRadio(left, setLeft, "Сборка слева")}
        {presetRadio(right, setRight, "Сборка справа")}
      </div>
      {(a.empty || b.empty) && (
        <p className="mt-2 text-sm text-txt-3">
          Одна из сборок пустая — заполни её на вкладке «Сборка» (пресеты 1/2/3).
        </p>
      )}
      <div className="mt-3 flex flex-col">
        {rows.map(([label, f, v, format, higherBetter]) => {
          const k = f === v ? 0 : (higherBetter ? f > v : f < v) ? -1 : 1;
          return (
            <div
              key={label}
              className="grid grid-cols-[1fr_auto_auto] items-center gap-4 border-b border-line py-1.5 text-sm"
            >
              <span className="text-txt-2">{label}</span>
              <span className={cn("tnum w-20 text-right font-semibold", k === -1 && "text-good")}>{format(f)}</span>
              <span className={cn("tnum w-20 text-right font-semibold", k === 1 && "text-good")}>{format(v)}</span>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
