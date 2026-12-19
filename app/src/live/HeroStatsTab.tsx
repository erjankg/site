// Страница чемпиона → «Статы»: те же живые цифры, что на странице «Статы» (useLiveStats),
// на выбранном уровне + сравнение со средним по роли. Старый champion/StatsTab — вшитая таблица с линейным ростом.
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

export function HeroStatsTab({ id, role }: { id: string; role?: Role }) {
  const [level, setLevel] = useState(1);
  const live = useLiveStats();
  const champ = live.byId[id];
  if (!champ)
    return (
      <Card title="Статы">
        <p className="text-sm text-txt-3">
          {live.loading ? "Загружаю статы…" : live.error ? "Не удалось загрузить статы. Обнови страницу чуть позже." : "Нет данных."}
        </p>
      </Card>
    );
  const peers = live.champs.filter((c) => role && c.roles.includes(role));
  return (
    <>
      <div className="surface rounded-lg px-3 py-1 shadow-raised">
        <LevelSlider value={level} onChange={setLevel} />
      </div>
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
                  {live.approx.has(r.key) ? "≈ " : ""}
                  {r.key === "as" ? v.toFixed(2) : Math.round(v)}
                </span>
                <span className={cn("tnum text-right text-sm", near ? "text-txt-3" : diff > 0 ? "text-good" : "text-bad")}>
                  {near ? "≈ средн." : `${diff > 0 ? "+" : ""}${diff.toFixed(0)}%`}
                </span>
              </li>
            );
          })}
        </ul>
        {live.approx.size > 0 && <p className="mt-2 text-xs text-txt-3">≈ — ориентировочно: взято из ПК-версии игры.</p>}
      </Card>
    </>
  );
}
