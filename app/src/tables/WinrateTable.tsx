// Winrate table: role filter + rank segmented control, sticky sortable header, pinnable rows.
// min: cy. Bundle line 1451.
import * as React from "react";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react"; // min: ll, dl, jg
import { cn } from "@/lib/utils"; // min: E
import { type RankKey } from "@/data/tierStats";
import { getWinrateRows, RANKS, SNAPSHOT_DATE_LABEL } from "@/data/winrates"; // min: po, Cr, Dr
import { FilterBar } from "./FilterBar"; // min: p5
import { RoleFilter, type RoleFilterValue } from "./RoleFilter"; // min: Ac
import { usePinnedRow } from "./usePinnedRow"; // min: d5
import { WinrateRow } from "./WinrateRow"; // min: py
import { MD_ONLY, TIER_ORDER, WINRATE_COLUMNS, WINRATE_GRID, type WinrateSortKey } from "./winrateTableConfig"; // min: Pd, ly, dy, l5

interface WinrateTableProps {
  stickyTop?: number | string;
  headExtra?: React.ReactNode;
  only?: string[] | null;
}

// min: cy
export function WinrateTable({ stickyTop, headExtra, only }: WinrateTableProps) {
  const [rank, setRank] = React.useState<RankKey>("diamond_plus");
  const [role, setRole] = React.useState<RoleFilterValue>("top");
  const [sort, setSort] = React.useState<{ key: WinrateSortKey; dir: 1 | -1 }>({ key: "wr", dir: -1 });
  const [pinned, onRowsClick] = usePinnedRow();

  const all = React.useMemo(() => getWinrateRows(rank), [rank]);

  const counts = React.useMemo(() => {
    const c: Partial<Record<RoleFilterValue, number>> = { all: all.length };
    for (const r of all) c[r.role] = (c[r.role] ?? 0) + 1;
    return c;
  }, [all]);

  const sorted = React.useMemo(() => {
    const list = (role === "all" ? all : all.filter((r) => r.role === role)).filter((r) => !only || only.includes(r.id));
    const val = (r: (typeof list)[number]) => (sort.key === "tier" ? TIER_ORDER[r.tier] : r[sort.key]);
    return [...list].sort((a, b) => (val(a) - val(b)) * sort.dir || b.wr - a.wr);
  }, [all, role, sort, only]);

  const rows = sorted;
  const maxPr = Math.max(...sorted.map((r) => r.pr), 0.1);
  const maxBr = Math.max(...sorted.map((r) => r.br), 0.1);

  return (
    <div className="flex flex-col gap-4">
      <FilterBar
        inline
        roles={<RoleFilter role={role} setRole={setRole} counts={counts} />}
        control={
          <select
            aria-label="Ранг"
            value={rank}
            onChange={(e) => setRank(e.target.value as typeof rank)}
            className="glass-ctl h-11 max-w-[9.5rem] rounded-md border border-line-strong bg-transparent px-2 text-sm text-txt"
          >
            {RANKS.map((r) => (
              <option key={r.key} value={r.key} className="bg-[#14171c] text-white">
                {r.label}
              </option>
            ))}
          </select>
        }
      />
      <div>
        <div role="table" data-sort={sort.key} aria-label={`Винрейты, ${RANKS.find((r) => r.key === rank)?.label}`}>
          <div role="rowgroup" className="sticky-head sticky z-[5] rounded-md shadow-raised" style={{ top: stickyTop }}>
            {headExtra && <div className="px-2 pt-2 sm:px-3">{headExtra}</div>}
            <div role="row" className={cn(WINRATE_GRID, "h-11 px-2 text-sm text-txt-2 sm:px-3")}>
              <div role="columnheader">Чемпион</div>
              <div role="columnheader" className={MD_ONLY}>
                Роль
              </div>
              {WINRATE_COLUMNS.map((col) => {
                const on = sort.key === col.key;
                const vis = col.key === "trend" ? "hidden md:flex" : "";
                return (
                  <div
                    key={col.key}
                    data-col={col.key}
                    role="columnheader"
                    aria-sort={on ? (sort.dir < 0 ? "descending" : "ascending") : "none"}
                    className={cn("items-center", col.key === "tier" ? "" : "justify-end", vis || "flex")}
                  >
                    <button
                      type="button"
                      title={col.title}
                      onClick={() => setSort(on ? { key: col.key, dir: (sort.dir * -1) as 1 | -1 } : { key: col.key, dir: -1 })}
                      className={cn(
                        "press -mx-1 inline-flex h-9 coarse:h-11 items-center gap-1 rounded-sm px-1 hover:text-txt",
                        on && "font-semibold text-txt",
                      )}
                    >
                      {col.short ? (
                        <>
                          <span className="sm:hidden">{col.short}</span>
                          <span className="hidden sm:inline">{col.label}</span>
                        </>
                      ) : (
                        col.label
                      )}
                      {on ? (
                        sort.dir < 0 ? (
                          <ArrowDown className="size-3.5" />
                        ) : (
                          <ArrowUp className="size-3.5" />
                        )
                      ) : (
                        <ChevronsUpDown className="size-3.5 opacity-40" />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
          <div role="rowgroup" onClick={onRowsClick}>
            {rows.map((r) => (
              <WinrateRow key={`${r.id}-${r.role}`} r={r} maxPr={maxPr} maxBr={maxBr} pin={pinned === r.id} />
            ))}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-txt-3">
        <span>
          {sorted.length} чемп. · данные Tencent, снимок {SNAPSHOT_DATE_LABEL} · строка = чемпион на роли
        </span>
      </div>
    </div>
  );
}
