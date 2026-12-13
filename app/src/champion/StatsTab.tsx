// Champion page → «Статы» tab: full in-game stat sheet at level, vs role average, Riot profile 1–3.
// Source: index.html line 1715.
import { useState } from "react";
import { cn } from "@/lib/utils"; // min: E
// External (outside 1715–1745):
//   On, Bt   — champion base stats list + stat-at-level
//   Dx       — full in-game stat table keyed by normalized id (hp_b/hp_g, hpr_b, mpr_b ...)
//   kl       — computeStats(row, level, items) → A
//   na       — growth(base, perLevel, level)
//   Cd       — StatSheet ({A,hpr,mpr,physVamp,magicVamp,hsp,cells})
//   Ha       — role labels (RU)
//   cn (min) — StatIcon ({stat,size})  NOTE: min name `cn` collides with util name; here it is the icon component
//   q, eo    — Card, LevelSlider
import { CHAMP_BASE_STATS as On, statAtLevel as Bt } from "@/data/champBaseStats";
import { CALC_BY_KEY as Dx } from "@/data/calcLookups";
import { computeStats as kl, statAtLevel as na } from "@/lib/calcFormulas";
import { FullStats as StatSheet } from "@/components/FullStats"; // min: Cd
import { ROLE_LABEL as ROLE_LABELS } from "@/data/roles"; // min: Ha
import { StatIcon } from "@/components/StatIcon"; // min: cn
import { Panel as Card } from "@/components/Panel"; // min: q
import { LevelSlider } from "@/components/LevelSlider"; // min: eo
import { EmptyCard } from "./shared"; // min: Lr

// min: e8
const ROLE_COMPARE_STATS = [
  { key: "hp", label: "Здоровье", icon: "hp" },
  { key: "ad", label: "Сила атаки", icon: "ad" },
  { key: "armor", label: "Броня", icon: "armor" },
  { key: "mr", label: "Сопр. магии", icon: "mr" },
  { key: "as", label: "Скор. атаки", icon: "as" },
  { key: "ms", label: "Скорость", icon: "ms" },
  { key: "range", label: "Дальность", icon: "range" },
];

// min: a8
const PROFILE_AXES = [
  { key: "damage", label: "Урон" },
  { key: "survive", label: "Живучесть" },
  { key: "utility", label: "Полезность" },
  { key: "difficult", label: "Сложность" },
];

// min: n8
export function StatsTab({
  id,
  role,
  qual,
  tags,
}: {
  id: string;
  role?: string;
  qual?: Record<string, number>;
  tags?: string[];
}) {
  const [level, setLevel] = useState(1);
  const champ = On.find((p) => p.id === id);
  const peers = On.filter((p) => role && p.roles.includes(role));
  if (!champ) return <EmptyCard title="Статы" text="Нет базовых статов." />;
  const full = Dx[id.toLowerCase().replace(/[^a-z]/g, "")];
  return (
    <>
      <div className="sticky top-[calc(var(--sticky-top)+50px)] z-[6] sm:top-[calc(var(--sticky-top)+54px)]">
        <div className="surface rounded-lg px-3 py-1 shadow-raised">
          <LevelSlider value={level} onChange={setLevel} />
        </div>
      </div>
      {full && (
        <Card title="Все статы — как в игре" subtitle="На выбранном уровне без предметов. Предметы и руны — в калькуляторе.">
          <StatSheet
            A={kl(full, level, {})}
            hpr={na(full.hpr_b, full.hpr_g, level)}
            mpr={na(full.mpr_b, full.mpr_g, level)}
            physVamp={0}
            magicVamp={0}
            hsp={0}
            cells
            champ={full}
          />
        </Card>
      )}
      <Card title="Против среднего по роли" subtitle={`«${role ? ROLE_LABELS[role] : "—"}» (${peers.length} чемпов) на том же уровне`}>
        <ul className="mt-2 flex flex-col">
          {ROLE_COMPARE_STATS.map((p) => {
            const v = Bt(champ, p.key, level);
            const avg = peers.length ? peers.reduce((w, f) => w + Bt(f, p.key, level), 0) / peers.length : v;
            const diff = avg ? ((v - avg) / avg) * 100 : 0;
            const max = Math.max(...peers.map((w) => Bt(w, p.key, level)), v);
            return (
              <li
                key={p.key}
                className="grid h-12 grid-cols-[20px_minmax(0,1fr)_64px_72px] items-center gap-3 border-t border-line first:border-t-0 sm:grid-cols-[20px_140px_minmax(0,1fr)_64px_88px]"
              >
                <StatIcon stat={p.icon} size={18} />
                <span className="truncate text-sm text-txt-2">{p.label}</span>
                <span className="relative hidden h-1.5 rounded-pill bg-surface-3 sm:block">
                  <span className="absolute inset-y-0 left-0 rounded-pill bg-txt/70" style={{ width: `${(v / max) * 100}%` }} />
                  <span
                    className="absolute -top-1 h-3.5 w-0.5 bg-txt-3"
                    style={{ left: `${(avg / max) * 100}%` }}
                    title="среднее по роли"
                  />
                </span>
                <span className="tnum text-right font-semibold">{p.key === "as" ? v.toFixed(3) : Math.round(v)}</span>
                <span
                  className={cn(
                    "tnum text-right text-sm",
                    Math.abs(diff) < 2 ? "text-txt-3" : diff > 0 ? "text-good" : "text-bad",
                  )}
                >
                  {Math.abs(diff) < 2 ? "≈ средн." : `${diff > 0 ? "+" : ""}${diff.toFixed(0)}%`}
                </span>
              </li>
            );
          })}
        </ul>
      </Card>
      {qual && (
        <Card title="Профиль чемпиона" subtitle="Оценки Riot по шкале 1–3">
          <div className="grid gap-3 sm:grid-cols-2">
            {PROFILE_AXES.map((p) => (
              <div key={p.key} className="flex items-center gap-3">
                <span className="w-28 text-sm text-txt-2">{p.label}</span>
                <span className="flex flex-1 gap-1">
                  {[1, 2, 3].map((c) => (
                    <span
                      key={c}
                      className={cn("h-2 flex-1 rounded-pill", c <= (qual[p.key] ?? 0) ? "bg-txt" : "bg-surface-3")}
                    />
                  ))}
                </span>
              </div>
            ))}
          </div>
          {tags && tags.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-1.5">
              {tags.map((p) => (
                <li key={p} className="glass-ctl rounded-sm px-2 py-0.5 text-xs text-txt-2">
                  {p}
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}
    </>
  );
}
