// min: z9 — короткая таблица 12 статов
import { fmt } from "./calcData"; // min: re

export function ShortStats({ A, demo }: { A: any; demo: boolean }) {
  const rows: [string, string][] = [
    ["Здоровье", fmt(A.hp)],
    ["Сила атаки", `${fmt(A.ad)}${A.adBonus ? ` (+${fmt(A.adBonus)})` : ""}`],
    ["Сила умений", fmt(A.ap)],
    ["Броня", fmt(A.armor)],
    ["Сопр. магии", fmt(A.mr)],
    ["Скор. атаки", A.as.toFixed(3)],
    ["Ускорение умений", fmt(A.ah)],
    ["Шанс крита", `${fmt(A.crit)}%`],
    ["Пробивание брони", `${fmt(A.arPenFlat)} · ${Math.round(A.arPenPct * 100)}%`],
    ["Магич. пробивание", `${fmt(A.mrPenFlat)} · ${Math.round(A.mrPenPct * 100)}%`],
    ["Вампиризм", `${fmt(A.ls)}%`],
    ["Скорость", fmt(A.ms)],
  ];
  return (
    <div className="mt-4">
      <div className="caps mb-1 text-txt-3">Статы на уровне {A.lvl}</div>
      <div className="grid grid-cols-2 gap-x-4 text-sm">
        {rows.map(([l, v]) => (
          <div key={l} className="flex justify-between gap-2 border-b border-line py-1">
            <span className="text-txt-2">{l}</span>
            <span className="tnum font-semibold">{v}</span>
          </div>
        ))}
      </div>
      {demo && <p className="mt-2 text-sm text-txt-3">В сборке есть предметы с демо-числами (не подтверждены).</p>}
    </div>
  );
}
