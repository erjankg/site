// Страница чемпиона → «Статы»: те же живые цифры, что на странице «Статы» (useLiveStats),
// на выбранном уровне + сравнение со средним по роли. Старый champion/StatsTab — вшитая таблица с линейным ростом.
import { LoadFail } from "@/components/LoadFail";
import { useState } from "react";
import { cn } from "@/lib/utils";
import type { BaseStatKey } from "@/data/champBaseStats";
import type { Role } from "@/data/roles";
import { ROLE_LABEL } from "@/data/roles";
import { StatIcon } from "@/components/StatIcon";
import { Panel as Card } from "@/components/Panel";
import { LevelSlider } from "@/components/LevelSlider";
import { useLiveStats } from "./baseStatsLive";

const ROWS: { key: BaseStatKey; label: string }[] = [
  { key: "hp", label: "Здоровье" },
  { key: "mana", label: "Мана" },
  { key: "ad", label: "Сила атаки" },
  { key: "armor", label: "Броня" },
  { key: "mr", label: "Сопр. магии" },
  { key: "as", label: "Скор. атаки" },
  { key: "ms", label: "Скорость бега" },
  { key: "range", label: "Дальность" },
];

// Порядок и подписи — как на экране статов в самой игре (19 строк, 4 колонки на ПК).
// Число = стат самого чемпиона; строка = то, что дают только предметы/руны, без них одинаково у всех.
// Крит. урон — свой у чемпиона (stats.json: CritDmg): база 200%, у Ясуо, Йонэ, Сенны, Джина меньше.
const GAME_SHEET: { label: string; stat?: BaseStatKey; fixed?: string }[] = [
  { label: "Сила атаки", stat: "ad" },
  { label: "Сила умений", fixed: "0" },
  { label: "Здоровье", stat: "hp" },
  { label: "Мана", stat: "mana" },
  { label: "Броня", stat: "armor" },
  { label: "Сопр. магии", stat: "mr" },
  { label: "Ск. атаки", stat: "as" },
  { label: "Ускорение умений", fixed: "0" },
  { label: "Шанс крит. удара", fixed: "0%" },
  { label: "Крит. урон", stat: "crit" },
  { label: "Восст. ОЗ", stat: "hpregen" },
  { label: "Восст. маны", stat: "mpregen" },
  { label: "Проб. брони/% проб. брони", fixed: "0/0%" },
  { label: "Маг. проб./% маг. проб.", fixed: "0/0%" },
  { label: "Физ. выт. жизни", fixed: "0%" },
  { label: "Маг. выт. жизни", fixed: "0%" },
  { label: "Ск. передв.", stat: "ms" },
  { label: "Стойкость", fixed: "0%" },
  { label: "Эффективность лечения и щитов", fixed: "0%" },
];

export function HeroStatsTab({ id, role }: { id: string; role?: Role }) {
  const [level, setLevel] = useState(1);
  const live = useLiveStats();
  const champ = live.byId[id];
  if (!champ && live.error) return <LoadFail />;
  if (!champ)
    return (
      <Card title="Статы">
        <p className="text-sm text-txt-3">
          {live.loading ? "Загружаю статы…" : "Нет данных."}
        </p>
      </Card>
    );
  const crit = live.crit(id);
  const peers = live.champs.filter((c) => role && c.roles.includes(role));
  return (
    <>
      <div className="surface rounded-lg px-3 py-1 shadow-raised">
        <LevelSlider value={level} onChange={setLevel} />
      </div>
      <Card title="Как в игре" subtitle={`Уровень ${level}, без предметов и рун.`}>
        <dl className="mt-2 grid grid-cols-2 gap-x-4 md:grid-cols-4">
          {GAME_SHEET.map((r) => {
            const v = r.stat === "crit" ? crit.dmg : r.stat ? live.at(champ, r.stat, level) : NaN;
            const text =
              r.fixed ?? (!Number.isFinite(v) ? "—" : `${live.approx(champ.id, r.stat!) ? "≈ " : ""}${r.stat === "as" ? v.toFixed(2) : Math.round(v)}${r.stat === "crit" ? "%" : ""}`);
            return (
              <div key={r.label} className="grid min-h-11 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border-b border-line/40 py-1.5">
                <dt className="text-right text-xs leading-tight text-txt-2">{r.label}</dt>
                <dd className="tnum min-w-12 font-semibold">{text}</dd>
              </div>
            );
          })}
        </dl>
        {crit.mult !== 100 && <p className="mt-2 text-xs text-txt-3">Криты этого чемпиона — {crit.mult}% от обычных: у большинства чемпионов крит. урон {Math.round((crit.dmg / crit.mult) * 100)}%.</p>}
      </Card>
      <Card
        title={`Статы · патч ${live.patch}`}
        subtitle={`Без предметов и рун. Справа — сравнение со средним${role ? ` по роли «${ROLE_LABEL[role]}»` : ""} на том же уровне.`}
      >
        <ul className="mt-2 flex max-w-[34rem] flex-col">
          {ROWS.map((r) => {
            const v = live.at(champ, r.key, level);
            if (!Number.isFinite(v)) return null; // чемпион без маны
            const all = peers.map((p) => live.at(p, r.key, level)).filter(Number.isFinite);
            const avg = all.length ? all.reduce((a, b) => a + b, 0) / all.length : v;
            const diff = avg ? ((v - avg) / avg) * 100 : 0;
            const near = Math.abs(diff) < 2;
            return (
              <li key={r.key} className="grid h-11 grid-cols-[20px_minmax(0,1fr)_72px_80px] items-center gap-3 border-t border-line first:border-t-0">
                <StatIcon stat={r.key} size={18} />
                <span className="truncate text-sm text-txt-2">{r.label}</span>
                <span className="tnum text-right font-semibold">
                  {live.approx(champ.id, r.key) ? "≈ " : ""}
                  {r.key === "as" ? v.toFixed(2) : Math.round(v)}
                </span>
                <span className={cn("tnum text-right text-sm", near ? "text-txt-3" : diff > 0 ? "text-good" : "text-bad")}>
                  {near ? "≈ средн." : `${diff > 0 ? "+" : ""}${diff.toFixed(0)}%`}
                </span>
              </li>
            );
          })}
        </ul>
        {(live.approx(champ.id, "as") || live.approx(champ.id, "range")) && <p className="mt-2 text-xs text-txt-3">≈ — ориентировочно: взято из ПК-версии игры.</p>}
      </Card>
    </>
  );
}
