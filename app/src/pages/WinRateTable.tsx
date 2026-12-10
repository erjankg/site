import { memo, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";
import { ROLES, ROLE_LABEL as ROLE_RU, type Role } from "@/data/champions";
import { RANKS, wrRows, type RankKey, type WrRow, WR_SNAPSHOT_LABEL } from "@/data/wrStats";
import { Segmented } from "@/components/ui/segmented";
import { Chip } from "@/components/ui/chip";
import { Button } from "@/components/ui/button";
import { ChampCell } from "@/components/ui/champ";
import { Delta, MiniBar, RoleTag, TierBadge, WinRate } from "@/components/ui/data";
import { RoleIcon } from "@/components/RoleIcon";
import { cn } from "@/lib/utils";

/* Таблица винрейтов на РЕАЛЬНЫХ данных (wr-stats.json).
   • Без внутреннего скролла — скролится страница; шапка липкая с зазором.
   • Строка = memo → сортировка/фильтр не пересоздают строки, которые не изменились.
   • Фильтры фиксированной ширины → таблица не прыгает при переключении. */

type SortKey = "wr" | "pr" | "br" | "trend" | "tier";
const TIER_ORDER: Record<string, number> = { "S+": 6, S: 5, A: 4, B: 3, C: 2, D: 1 };
const COLS: { key: SortKey; label: string; title?: string }[] = [
  { key: "tier", label: "Тир" },
  { key: "wr", label: "Винрейт" },
  { key: "pr", label: "Пикрейт" },
  { key: "br", label: "Банрейт" },
  { key: "trend", label: "Тренд", title: "wrTrend из источника — единица в данных не описана" },
];
/* ПРИОРИТЕТ КОЛОНОК вместо бокового скролла (LAYOUT.md):
   <600: чемпион · тир · винрейт │ 600–839: + пикрейт │ ≥840: + роль, банрейт, тренд. */
const GRID = "grid grid-cols-[minmax(0,1fr)_44px_64px] sm:grid-cols-[minmax(0,1fr)_48px_repeat(2,minmax(76px,96px))] md:grid-cols-[minmax(150px,2fr)_minmax(84px,1fr)_48px_repeat(3,minmax(72px,1fr))_minmax(56px,0.8fr)] items-center gap-x-2 sm:gap-x-3";
const SM = "hidden sm:flex"; // с 600
const MD = "hidden md:flex"; // с 840

const Row = memo(function Row({ r, maxPr, maxBr }: { r: WrRow; maxPr: number; maxBr: number }) {
  return (
    <div role="row" className={cn(GRID, "h-14 border-t border-line px-2 transition sm:px-3-colors duration-fast hover:bg-surface-2")}>
      <div role="cell" className="min-w-0"><ChampCell id={r.id} name={r.ru} sub={<><span className="md:hidden">{ROLE_RU[r.role]} · </span>{r.en}</>} href={`#champion-${r.id}`} /></div>
      <div role="cell" className={MD}><RoleTag role={r.role} /></div>
      <div role="cell"><TierBadge tier={r.tier} size="sm" /></div>
      <div role="cell" className="text-right"><WinRate value={r.wr} /></div>
      <div role="cell" className={cn(SM, "flex-col items-end gap-1")}><span className="tnum">{r.pr.toFixed(1)}%</span><MiniBar ratio={r.pr / maxPr} best={r.pr === maxPr} /></div>
      <div role="cell" className={cn(MD, "flex-col items-end gap-1")}><span className="tnum">{r.br.toFixed(1)}%</span><MiniBar ratio={r.br / maxBr} best={r.br === maxBr} /></div>
      <div role="cell" className={cn(MD, "justify-end")}><Delta value={r.trend} srLabel="Тренд" /></div>
    </div>
  );
});

export function WinRateTable({ stickyTop }: { stickyTop: string }) {
  const [rank, setRank] = useState<RankKey>("diamond_plus");
  const [role, setRole] = useState<Role | "all">("all");
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "wr", dir: -1 });
  const [showAll, setShowAll] = useState(false);

  const all = useMemo(() => wrRows(rank), [rank]);
  const roleCount = useMemo(() => {
    const m: Record<string, number> = { all: all.length };
    for (const r of all) m[r.role] = (m[r.role] ?? 0) + 1;
    return m;
  }, [all]);
  const rows = useMemo(() => {
    const f = role === "all" ? all : all.filter((r) => r.role === role);
    const v = (r: WrRow) => (sort.key === "tier" ? TIER_ORDER[r.tier] : r[sort.key]);
    return [...f].sort((a, b) => (v(a) - v(b)) * sort.dir || b.wr - a.wr);
  }, [all, role, sort]);
  const shown = showAll ? rows : rows.slice(0, 12);
  const maxPr = Math.max(...rows.map((r) => r.pr), 0.1);
  const maxBr = Math.max(...rows.map((r) => r.br), 0.1);

  return (
    <div className="flex flex-col gap-4">
      {/* ОДНА строка фильтров у «Винрейта» и «Статов»: роли слева, справа слот фикс. ширины (ранг / уровень) → вид переключается без сдвига */}
      <TableToolbar
        roles={<RoleChips role={role} setRole={setRole} counts={roleCount} />}
        control={<Segmented fullWidth label="Ранг" value={rank} onChange={(v) => { setRank(v); setShowAll(false); }} options={RANKS.map((r) => ({ value: r.key, label: <><span className="text-xs sm:hidden">{RANK_SHORT[r.key]}</span><span className="hidden sm:inline">{r.label}</span></> }))} />}
      />
      <div>
        <div role="table" aria-label={`Винрейты, ${RANKS.find((r) => r.key === rank)?.label}`}>
          <div role="rowgroup" className="sticky z-[5] rounded-md bg-surface-3" style={{ top: stickyTop }}>
            <div role="row" className={cn(GRID, "h-11 px-2 text-sm text-txt-2 sm:px-3")}>
              <div role="columnheader">Чемпион</div>
              <div role="columnheader" className={MD}>Роль</div>
              {COLS.map((c) => {
                const on = sort.key === c.key;
                const vis = c.key === "pr" ? "hidden sm:block" : c.key === "br" || c.key === "trend" ? "hidden md:block" : "";
                return (
                  <div key={c.key} role="columnheader" aria-sort={on ? (sort.dir < 0 ? "descending" : "ascending") : "none"} className={cn(c.key === "tier" ? "" : "text-right", vis)}>
                    <button
                      type="button"
                      title={c.title}
                      onClick={() => setSort(on ? { key: c.key, dir: (sort.dir * -1) as 1 | -1 } : { key: c.key, dir: -1 })}
                      className={cn("-mx-1 inline-flex h-9 coarse:h-11 items-center gap-1 rounded-sm px-1 hover:text-txt", on && "font-semibold text-txt")}
                    >
                      {c.label}
                      {on ? (sort.dir < 0 ? <ArrowDown className="size-3.5" /> : <ArrowUp className="size-3.5" />) : <ChevronsUpDown className="size-3.5 opacity-40" />}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
          <div role="rowgroup">
            {shown.map((r) => (
              <Row key={`${r.id}-${r.role}`} r={r} maxPr={maxPr} maxBr={maxBr} />
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-txt-3">
        <span>
          Показано {shown.length} из {rows.length} · данные Tencent, снимок {WR_SNAPSHOT_LABEL} · строка = чемпион на роли
        </span>
        {rows.length > 12 && (
          <Button variant="ghost" size="sm" onClick={() => setShowAll((v) => !v)}>
            {showAll ? "Свернуть" : `Показать все ${rows.length}`}
          </Button>
        )}
      </div>
    </div>
  );
}

const RANK_SHORT: Record<RankKey, string> = { diamond_plus: "Алмаз+", master_plus: "Мастер+", challenger: "Прет.", apex: "Апекс", all: "Все" };

/** Роли: чипы с иконкой, в узком контейнере — только иконки (без свайпа). */
export function RoleChips({ role, setRole, counts }: { role: Role | "all"; setRole: (r: Role | "all") => void; counts: Record<string, number> }) {
  return (
    // узко (<36rem): одна строка из 6 равных ячеек — «Все» + 5 иконок ролей, без переноса и свайпа
    <div className="@container min-w-0"><div role="group" aria-label="Роль" className="grid grid-cols-[auto_repeat(5,minmax(0,1fr))] gap-1 @[36rem]:flex @[36rem]:flex-wrap @[36rem]:gap-1.5">
      <Chip active={role === "all"} onClick={() => setRole("all")}>Все<span className="tnum hidden pl-1 text-sm opacity-60 @[36rem]:inline">{counts.all}</span></Chip>
      {ROLES.map((r) => (
        <Chip key={r.key} className="!w-full @[36rem]:!w-auto" collapse active={role === r.key} onClick={() => setRole(role === r.key ? "all" : r.key)} icon={<RoleIcon role={r.key} />} count={counts[r.key] ?? 0} title={r.label}>
          {r.label}
        </Chip>
      ))}
    </div></div>
  );
}

/** Строка фильтров таблиц: одинаковая у всех видов «Чемпионов». Слот справа — фикс. ширина и высота 44px. */
export function TableToolbar({ roles, control }: { roles: React.ReactNode; control: React.ReactNode }) {
  return (
    <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-center">
      {roles}
      <div className="flex h-11 items-center">{control}</div>
    </div>
  );
}
