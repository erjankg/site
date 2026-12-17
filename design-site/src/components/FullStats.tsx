// Full in-game stat sheet (21 rows), list or compact cells.
// Source: index.html tool-line 1709.
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils"; // min: E
import { StatIcon } from "@/components/StatIcon"; // min: cn
import { type CalcStats } from "@/lib/calcFormulas";
import type { CalcChampion } from "@/data/calcChampions";

// min: Mx
const RESOURCE_LABEL: Record<string, string> = {
  Mana: "Мана",
  Energy: "Энергия",
  Fury: "Ярость",
  Rage: "Ярость",
  None: "Мана",
};

interface Props {
  A: CalcStats;
  hpr: number;
  mpr: number;
  ls?: number;
  physVamp?: number | null;
  magicVamp?: number | null;
  hsp?: number | null;
  cols?: string;
  cells?: boolean;
  /** Чемпион: по нажатию на число показываем «+N за уровень» */
  champ?: CalcChampion;
}

// min: Cd
export function FullStats({
  A: e,
  hpr: a,
  mpr: n,
  ls: t = 0,
  physVamp: s,
  magicVamp: o,
  hsp: i,
  cols: l = "sm:grid-cols-2 lg:grid-cols-4",
  cells: d,
  champ,
}: Props) {
  const [open, setOpen] = useState<number | null>(null);
  useEffect(() => {
    if (open == null) return;
    const h = (ev: PointerEvent) => !(ev.target as Element).closest("[data-statrow]") && setOpen(null);
    document.addEventListener("pointerdown", h);
    return () => document.removeEventListener("pointerdown", h);
  }, [open]);
  // рост за уровень по иконке стата; null — не растёт
  const grow = (stat: string): string | null => {
    if (!champ) return null;
    const g: Record<string, number | null> = {
      ad: champ.ad_g, hp: champ.hp_g, armor: champ.ar_g, mr: champ.mr_g,
      mana: champ.res === "Mana" ? champ.mp_g : null, hpregen: champ.hpr_g,
      manaregen: champ.res === "Mana" ? champ.mpr_g : null, as: champ.as_g,
    };
    const v = g[stat];
    return v ? `+${Math.round(v * 100) / 100}${stat === "as" ? "%" : ""}` : null;
  };
  const tip = (i: number, stat: string) =>
    open === i && champ ? (
      <span className="absolute right-0 top-full z-20 mt-1 whitespace-nowrap rounded-md border border-line-strong bg-[rgb(18_20_24/.6)] px-3 py-2 text-sm text-txt shadow-pop backdrop-blur-xl">
        {grow(stat) ? (
          <>
            <b className="text-base">{grow(stat)}</b> <span className="text-txt-2">за уровень</span>
          </>
        ) : (
          <span className="text-txt-2">не растёт с уровнем</span>
        )}
      </span>
    ) : null;
  const p = (m?: number | null) => (m == null ? "—" : `${Math.round(m)}%`);
  // [statIcon, label, value, dim?]
  const c: Array<[string, string, string, boolean?]> = [
    ["ad", "Сила атаки", Math.round(e.ad).toString()],
    ["ap", "Сила умений", Math.round(e.ap).toString()],
    ["hp", "Здоровье", Math.round(e.hp).toString()],
    ["mana", RESOURCE_LABEL[e.res] ?? e.res, e.res === "Mana" ? Math.round(e.mp).toString() : "—", e.res !== "Mana"],
    ["armor", "Броня", Math.round(e.armor).toString()],
    ["mr", "Сопр. магии", Math.round(e.mr).toString()],
    ["as", "Ск. атаки", e.as.toFixed(2)],
    ["ah", "Ускорение умений", Math.round(e.ah).toString()],
    ["crit", "Шанс крит. удара", `${Math.round(e.crit)}%`],
    ["critdmg", "Крит. урон", `${Math.round((2 + e.critBonus) * 100)}%`],
    ["hpregen", "Восст. ОЗ", Math.round(a).toString()],
    ["manaregen", "Восст. маны", e.res === "Mana" ? Math.round(n).toString() : "0"],
    ["arpen", "Проб. брони / %", `${Math.round(e.arPenFlat)} / ${Math.round(e.arPenPct * 100)}%`],
    ["mpen", "Маг. проб. / %", `${Math.round(e.mrPenFlat)} / ${Math.round(e.mrPenPct * 100)}%`],
    ["ls", "Вампиризм", p(t)],
    ["omni", "Всестороннее вытягивание", p(e.omni)],
    ["ls", "Физ. вытягивание жизни", p(s), s == null],
    ["ls", "Маг. вытягивание жизни", p(o), o == null],
    ["ms", "Ск. передвижения", Math.round(e.ms).toString()],
    ["tenacity", "Стойкость", `${Math.round(e.ten * 100)}%`],
    ["hsp", "Сила лечения и щитов", p(i), i == null],
  ];

  return d ? (
    <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
      {c.map(([m, u, h, w], f) => (
        <div
          key={f}
          data-statrow=""
          role={champ ? "button" : undefined}
          onClick={champ ? () => setOpen(open === f ? null : f) : undefined}
          className={cn("glass-inset relative flex h-10 min-w-0 items-center gap-1.5 rounded-md px-2", w && "opacity-50", champ && "cursor-pointer")}
        >
          <StatIcon stat={m} size={16} />
          <span className="line-clamp-2 min-w-0 flex-1 text-[11px] leading-tight text-txt-2">{u}</span>
          <span className={cn("tnum shrink-0 text-sm font-semibold transition-[font-size]", open === f && "text-[1.3em] font-bold")}>{h}</span>
          {tip(f, m)}
        </div>
      ))}
    </div>
  ) : (
    <div className={cn("grid grid-cols-1 gap-x-6", l)}>
      {c.map(([m, u, h, w], f) => (
        <div
          key={f}
          data-statrow=""
          role={champ ? "button" : undefined}
          onClick={champ ? () => setOpen(open === f ? null : f) : undefined}
          className={cn("relative flex items-center gap-2 border-b border-line py-1.5", champ && "cursor-pointer")}
        >
          <StatIcon stat={m} size={16} />
          <span className="min-w-0 flex-1 truncate text-sm text-txt-2">{u}</span>
          <span className={cn("tnum font-semibold", w && "text-txt-3", open === f && "text-[1.3em] font-bold")}>{h}</span>
          {tip(f, m)}
        </div>
      ))}
    </div>
  );
}
