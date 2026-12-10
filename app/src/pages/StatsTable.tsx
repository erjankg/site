import { memo, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import baseRaw from "@/data/raw/base-stats.json";
import { CHAMPIONS, CHAMP_BY_ID, type Role } from "@/data/champions";
import { Button } from "@/components/ui/button";
import { ChampCell } from "@/components/ui/champ";
import { LevelSlider } from "@/components/ui/slider";
import { StatIcon } from "@/components/ui/stat";
import { RoleChips, TableToolbar } from "./WinRateTable";
import { cn } from "@/lib/utils";

/* Таблица статов на РЕАЛЬНЫХ данных (base-stats.json): база + рост, ползунок уровня 1–15.
   Формула роста — кривая Riot из data-pipeline/wr-formulas.md §12:
   Stat(n) = Base + Growth × (n−1) × (0.7025 + 0.0175×(n−1)); скорость атаки растёт в % от базы.
   Ползунок меняет только ЧИСЛА в ячейках — строки не пересоздаются (memo), ничего не прыгает (tnum + фикс. колонки). */

interface RawBase {
  nameEN: string; Champion: string;
  HP_Base: number; HP_Growth: number; AD_Base: number; AD_Growth: number; Armor_Base: number; Armor_Growth: number;
  MR_Base: number; MR_Growth: number; AS_Base: number; AS_Growth: number; MS_Base: number; Range_Base: number;
  Mana_Base: number; Mana_Growth: number; Resource: string;
  Is_Top: number; Is_Jungle: number; Is_Mid: number; Is_Adc: number; Is_Support: number;
}
type StatKey = "hp" | "ad" | "armor" | "mr" | "as" | "range" | "ms";
interface Row { id: string; ru: string; en: string; roles: Role[]; base: Record<StatKey, number>; grow: Record<StatKey, number> }

const n = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
const KEY_BY_EN: Record<string, string> = Object.fromEntries(CHAMPIONS.map((c) => [n(c.id), c.id]));

const ROWS: Row[] = (baseRaw as { champions: RawBase[] }).champions.map((c) => {
  const id = KEY_BY_EN[n(c.nameEN)] ?? c.nameEN;
  const roles = ([["top", c.Is_Top], ["jungle", c.Is_Jungle], ["mid", c.Is_Mid], ["adc", c.Is_Adc], ["support", c.Is_Support]] as [Role, number][])
    .filter(([, v]) => v).map(([r]) => r);
  return {
    id, ru: CHAMP_BY_ID[id]?.ru ?? c.Champion, en: c.nameEN, roles,
    base: { hp: c.HP_Base, ad: c.AD_Base, armor: c.Armor_Base, mr: c.MR_Base, as: c.AS_Base, range: c.Range_Base, ms: c.MS_Base },
    grow: { hp: c.HP_Growth, ad: c.AD_Growth, armor: c.Armor_Growth, mr: c.MR_Growth, as: c.AS_Growth, range: 0, ms: 0 },
  };
});

const curve = (lvl: number) => (lvl - 1) * (0.7025 + 0.0175 * (lvl - 1));
function at(r: Row, k: StatKey, lvl: number) {
  if (k === "as") return r.base.as * (1 + (r.grow.as / 100) * curve(lvl));
  return r.base[k] + r.grow[k] * curve(lvl);
}
const fmt = (k: StatKey, v: number) => (k === "as" ? v.toFixed(3) : Math.round(v).toString());

/* Приоритет колонок (LAYOUT.md): <600 — 3 стата · 600–839 — 5 · ≥840 — все 7. Без бокового скролла. */
const COLS: { key: StatKey; label: string; icon: string; vis: string }[] = [
  { key: "hp", label: "Здоровье", icon: "hp", vis: "" },
  { key: "ad", label: "Сила атаки", icon: "ad", vis: "" },
  { key: "armor", label: "Броня", icon: "armor", vis: "" },
  { key: "mr", label: "Сопр. магии", icon: "mr", vis: "hidden sm:flex" },
  { key: "as", label: "Скор. атаки", icon: "as", vis: "hidden sm:flex" },
  { key: "range", label: "Дальность", icon: "range", vis: "hidden md:flex" },
  { key: "ms", label: "Скорость", icon: "ms", vis: "hidden md:flex" },
];
const GRID = "grid grid-cols-[minmax(0,1fr)_repeat(3,46px)] sm:grid-cols-[minmax(0,1fr)_repeat(5,minmax(52px,72px))] md:grid-cols-[minmax(150px,2fr)_repeat(7,minmax(56px,1fr))] items-center gap-x-2 sm:gap-x-3";

const StatRow = memo(function StatRow({ r, lvl, best }: { r: Row; lvl: number; best: Partial<Record<StatKey, number>> }) {
  return (
    <div role="row" className={cn(GRID, "h-14 border-t border-line px-2 transition sm:px-3-colors duration-fast hover:bg-surface-2")}>
      <div role="cell" className="min-w-0"><ChampCell id={r.id} name={r.ru} sub={r.en} href={`#champion-${r.id}`} /></div>
      {COLS.map((c) => {
        const v = at(r, c.key, lvl);
        const top = best[c.key] !== undefined && Math.abs(v - best[c.key]!) < 1e-9;
        const g = r.grow[c.key];
        return (
          <div
            key={c.key}
            role="cell"
            title={g ? `${c.label}: база ${r.base[c.key]} + ${g}${c.key === "as" ? "%" : ""} за уровень` : `${c.label}: не растёт с уровнем`}
            className={cn("tnum justify-end", c.vis || "flex", top ? "font-semibold text-good" : "text-txt")}
          >
            {fmt(c.key, v)}
          </div>
        );
      })}
    </div>
  );
});

export function StatsTable({ stickyTop }: { stickyTop: string }) {
  const [lvl, setLvl] = useState(1);
  const [role, setRole] = useState<Role | "all">("all");
  const [sort, setSort] = useState<{ key: StatKey | "name"; dir: 1 | -1 }>({ key: "hp", dir: -1 });
  const [showAll, setShowAll] = useState(false);

  const roleCount = useMemo(() => {
    const m: Record<string, number> = { all: ROWS.length };
    for (const r of ROWS) for (const ro of r.roles) m[ro] = (m[ro] ?? 0) + 1;
    return m;
  }, []);
  const filtered = useMemo(() => (role === "all" ? ROWS : ROWS.filter((r) => r.roles.includes(role))), [role]);
  const rows = useMemo(() => {
    if (sort.key === "name") return [...filtered].sort((a, b) => a.ru.localeCompare(b.ru, "ru") * sort.dir);
    const k = sort.key;
    return [...filtered].sort((a, b) => (at(a, k, lvl) - at(b, k, lvl)) * sort.dir || a.ru.localeCompare(b.ru, "ru"));
  }, [filtered, sort, lvl]);
  // лучший в колонке среди отфильтрованных — подсвечен зелёным
  const best = useMemo(() => {
    const b: Partial<Record<StatKey, number>> = {};
    for (const c of COLS) b[c.key] = Math.max(...filtered.map((r) => at(r, c.key, lvl)));
    return b;
  }, [filtered, lvl]);
  const shown = showAll ? rows : rows.slice(0, 15);

  return (
    <div className="flex flex-col gap-4">
      <TableToolbar roles={<RoleChips role={role} setRole={setRole} counts={roleCount} />} control={<LevelSlider value={lvl} onChange={setLvl} className="w-full" />} />

      <div>
        <div role="table" aria-label={`Статы чемпионов на ${lvl} уровне`}>
          <div role="rowgroup" className="sticky z-[5] rounded-md bg-surface-3" style={{ top: stickyTop }}>
            <div role="row" className={cn(GRID, "h-11 px-2 text-sm text-txt-2 sm:px-3")}>
              <div role="columnheader" aria-sort={sort.key === "name" ? (sort.dir < 0 ? "descending" : "ascending") : "none"}>
                <SortBtn on={sort.key === "name"} dir={sort.dir} onClick={() => setSort(sort.key === "name" ? { key: "name", dir: (sort.dir * -1) as 1 | -1 } : { key: "name", dir: 1 })}>Чемпион</SortBtn>
              </div>
              {COLS.map((c) => {
                const on = sort.key === c.key;
                return (
                  <div key={c.key} role="columnheader" aria-sort={on ? (sort.dir < 0 ? "descending" : "ascending") : "none"} className={cn("justify-end", c.vis || "flex")}>
                    <SortBtn on={on} dir={sort.dir} title={c.label} onClick={() => setSort(on ? { key: c.key, dir: (sort.dir * -1) as 1 | -1 } : { key: c.key, dir: -1 })}>
                      <StatIcon stat={c.icon} size={16} />
                      <span className="sr-only">{c.label}</span>
                    </SortBtn>
                  </div>
                );
              })}
            </div>
          </div>
          <div role="rowgroup">
            {shown.map((r) => <StatRow key={r.id} r={r} lvl={lvl} best={best} />)}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-txt-3">
        <span>Показано {shown.length} из {rows.length} · уровень {lvl} · зелёным — лучший в колонке · наведи на число — база и рост</span>
        {rows.length > 15 && (
          <Button variant="ghost" size="sm" onClick={() => setShowAll((v) => !v)}>{showAll ? "Свернуть" : `Показать все ${rows.length}`}</Button>
        )}
      </div>
    </div>
  );
}

function SortBtn({ on, dir, onClick, title, children }: { on: boolean; dir: number; onClick: () => void; title?: string; children: React.ReactNode }) {
  return (
    <button type="button" title={title} onClick={onClick} className={cn("-mx-1 inline-flex h-9 coarse:h-11 items-center gap-1 rounded-sm px-1 hover:text-txt", on && "font-semibold text-txt")}>
      {children}
      {on ? (dir < 0 ? <ArrowDown className="size-3.5" /> : <ArrowUp className="size-3.5" />) : <ChevronsUpDown className="size-3.5 opacity-40" />}
    </button>
  );
}
