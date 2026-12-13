// Base-stats table: role filter + level slider, sortable stat columns, hover/tap growth tip.
// min: Ay. Bundle line 1451.
import * as React from "react";
import { cn } from "@/lib/utils"; // min: E
import { CHAMP_BASE_BY_ID, CHAMP_BASE_STATS, statAtLevel, type BaseStatKey } from "@/data/champBaseStats"; // min: my, On, Bt
import { LevelSlider } from "@/components/LevelSlider"; // min: eo
import { StatIcon } from "@/components/StatIcon"; // min: cn
import { FilterBar } from "./FilterBar"; // min: p5
import { GrowthTip } from "./GrowthTip"; // min: fy
import { RoleFilter, type RoleFilterValue } from "./RoleFilter"; // min: Ac
import { SortHeaderButton } from "./SortHeaderButton"; // min: ym
import { StatsRow } from "./StatsRow"; // min: gy
import { STATS_COLUMNS, STATS_GRID } from "./statsTableConfig"; // min: si, u5
import { usePinnedRow } from "./usePinnedRow"; // min: d5

type SortKey = BaseStatKey | "name";

interface StatsTableProps {
  stickyTop?: number | string;
  headExtra?: React.ReactNode;
  only?: string[] | null;
}

// min: Ay
export function StatsTable({ stickyTop, headExtra, only }: StatsTableProps) {
  const [lvl, setLvl] = React.useState(1);
  const [role, setRole] = React.useState<RoleFilterValue>("all");
  const [sort, setSort] = React.useState<{ key: SortKey; dir: number }>({ key: "hp", dir: -1 });
  const [pinned, onRowsClick] = usePinnedRow();
  const tableRef = React.useRef<HTMLDivElement>(null);
  const tipRef = React.useRef<HTMLDivElement>(null);
  const offCell = React.useRef<HTMLElement | null>(null); // ячейка, которую только что закрыли повторным нажатием
  const lvlRef = React.useRef(lvl);
  lvlRef.current = lvl;

  const hideTip = React.useCallback(() => {
    if (tipRef.current) tipRef.current.style.opacity = "0";
    const t = tableRef.current;
    t?.removeAttribute("data-tipon");
    t?.querySelector("[data-tipcell]")?.removeAttribute("data-tipcell");
  }, []);

  React.useEffect(() => {
    const onScroll = () => hideTip();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [hideTip]);

  const showTip = React.useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const cell = (e.target as HTMLElement).closest<HTMLElement>('[role="cell"][data-col]');
      const row = cell?.closest<HTMLElement>("[data-id]");
      const tip = tipRef.current;
      const table = tableRef.current;
      if (!cell || !row || !tip || !table) return hideTip();
      if (e.type === "pointermove" && cell === offCell.current) return;
      if (e.type === "pointerdown" && cell.hasAttribute("data-tipcell")) {
        offCell.current = cell; // повторное нажатие на то же число: окно уходит
        return hideTip();
      }
      offCell.current = null;
      const col = cell.dataset.col as BaseStatKey;
      const champ = CHAMP_BASE_BY_ID[row.dataset.id!];
      if (!champ) return hideTip();
      // Без подсветки столбца/строки: цифра под тултипом просто чуть увеличивается.
      table.querySelector("[data-tipcell]")?.removeAttribute("data-tipcell");
      cell.setAttribute("data-tipcell", "");
      table.dataset.tipon = "";
      lvlRef.current; // no-op read left in the bundle
      const def = STATS_COLUMNS.find((c) => c.key === col)!;
      tip.innerHTML = champ.grow[col]
        ? `<b>${def.label}</b><br><span class="tip-big">+${champ.grow[col]}${col === "as" ? "%" : ""}</span> <span class="tip-dim">за уровень</span>`
        : `<b>${def.label}</b><br><span class="tip-dim">не растёт с уровнем</span>`;
      const rect = cell.getBoundingClientRect();
      const x = e.pointerType === "mouse" ? e.clientX : rect.left + rect.width / 2;
      const y = e.pointerType === "mouse" ? e.clientY : rect.top;
      const w = tip.offsetWidth || 240;
      tip.style.left = `${Math.min(Math.max(8, x - w / 2), window.innerWidth - w - 8)}px`;
      tip.style.top = `${Math.max(8, y - tip.offsetHeight - 14)}px`;
      tip.style.opacity = "1";
    },
    [hideTip],
  );

  const counts = React.useMemo(() => {
    const c: Partial<Record<RoleFilterValue, number>> = { all: CHAMP_BASE_STATS.length };
    for (const ch of CHAMP_BASE_STATS) for (const r of ch.roles) c[r] = (c[r] ?? 0) + 1;
    return c;
  }, []);

  const filtered = React.useMemo(
    () =>
      (role === "all" ? CHAMP_BASE_STATS : CHAMP_BASE_STATS.filter((c) => c.roles.includes(role))).filter(
        (c) => !only || only.includes(c.id),
      ),
    [role, only],
  );

  const sorted = React.useMemo(() => {
    if (sort.key === "name") return [...filtered].sort((a, b) => a.ru.localeCompare(b.ru, "ru") * sort.dir);
    const key = sort.key;
    // NaN (no mana) always sinks to the bottom regardless of direction.
    const val = (c: (typeof filtered)[number]) => {
      const v = statAtLevel(c, key, lvl);
      return Number.isNaN(v) ? Infinity * sort.dir : v;
    };
    return [...filtered].sort((a, b) => (val(a) - val(b)) * sort.dir || a.ru.localeCompare(b.ru, "ru"));
  }, [filtered, sort, lvl]);

  const best = React.useMemo(() => {
    const b: Partial<Record<BaseStatKey, number>> = {};
    for (const col of STATS_COLUMNS)
      b[col.key] = Math.max(...filtered.map((c) => statAtLevel(c, col.key, lvl)).filter((v) => !Number.isNaN(v)));
    return b;
  }, [filtered, lvl]);

  const rows = sorted;

  return (
    <div className="flex flex-col gap-4">
      <FilterBar
        roles={<RoleFilter withAll role={role} setRole={setRole} counts={counts} />}
        control={<LevelSlider value={lvl} onChange={setLvl} className="w-full" />}
      />
      <div>
        <div
          ref={tableRef}
          role="table"
          data-sort={sort.key}
          onPointerMove={showTip}
          onPointerLeave={(e) => {
            offCell.current = null;
            if (e.pointerType === "mouse") hideTip();
          }}
          onPointerDown={showTip}
          aria-label={`Статы чемпионов на ${lvl} уровне`}
        >
          <div role="rowgroup" className="sticky-head sticky z-[5] rounded-md shadow-raised" style={{ top: stickyTop }}>
            {headExtra && <div className="px-2 pt-2 sm:px-3">{headExtra}</div>}
            <div role="row" className={cn(STATS_GRID, "h-11 px-2 text-sm text-txt-2 sm:px-3")}>
              <div
                role="columnheader"
                aria-sort={sort.key === "name" ? (sort.dir < 0 ? "descending" : "ascending") : "none"}
              >
                <SortHeaderButton
                  on={sort.key === "name"}
                  dir={sort.dir}
                  onClick={() =>
                    setSort(sort.key === "name" ? { key: "name", dir: sort.dir * -1 } : { key: "name", dir: 1 })
                  }
                >
                  Чемпион
                </SortHeaderButton>
              </div>
              {STATS_COLUMNS.map((col) => {
                const on = sort.key === col.key;
                return (
                  <div
                    key={col.key}
                    data-col={col.key}
                    role="columnheader"
                    aria-sort={on ? (sort.dir < 0 ? "descending" : "ascending") : "none"}
                    className={cn("items-center justify-center", col.vis || "flex")}
                  >
                    <SortHeaderButton
                      stack
                      on={on}
                      dir={sort.dir}
                      title={col.label}
                      onClick={() => setSort(on ? { key: col.key, dir: sort.dir * -1 } : { key: col.key, dir: -1 })}
                    >
                      <StatIcon stat={col.icon} size={16} />
                      <span className="sr-only">{col.label}</span>
                    </SortHeaderButton>
                  </div>
                );
              })}
            </div>
          </div>
          <div role="rowgroup" onClick={onRowsClick}>
            {rows.map((c) => (
              <StatsRow key={c.id} r={c} lvl={lvl} best={best} pin={pinned === c.id} />
            ))}
          </div>
        </div>
      </div>
      <GrowthTip ref={tipRef} />
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-txt-3">
        <span>
          {sorted.length} чемп. · уровень {lvl} · зелёным — лучший в колонке · тапни число — рост за уровень
        </span>
      </div>
    </div>
  );
}
