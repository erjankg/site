// Base-stats table: role filter + level slider, sortable stat columns, hover/tap growth tip.
// min: Ay. Bundle line 1451.
import * as React from "react";
import { cn } from "@/lib/utils"; // min: E
import { formatStat, type BaseStatKey } from "@/data/champBaseStats";
import { useLiveStats } from "@/live/baseStatsLive";
import { LevelSlider } from "@/components/LevelSlider"; // min: eo
import { StatIcon } from "@/components/StatIcon"; // min: cn
import { FilterBar } from "./FilterBar"; // min: p5
import { GrowthTip } from "./GrowthTip"; // min: fy
import { RoleFilter, type RoleFilterValue } from "./RoleFilter"; // min: Ac
import { SortHeaderButton } from "./SortHeaderButton"; // min: ym
import { StatsRow } from "./StatsRow"; // min: gy
import { STATS_COLUMNS, STATS_GRID, statsColsFor, statsGridStyle } from "./statsTableConfig"; // min: si, u5
import { usePinnedRow } from "./usePinnedRow"; // min: d5
import { useNew } from "@/look/look";

// Новый вид: короткая подпись под иконкой стата (раньше на телефоне было только название в подсказке мыши)
const CAP: Partial<Record<BaseStatKey, string>> = { hp: "ОЗ", ad: "Атака", armor: "Броня", mr: "Маг.", mana: "Мана", as: "Ск. ат.", range: "Дальн.", ms: "Бег", hpregen: "Рег. ОЗ", mpregen: "Рег. ман." };

type SortKey = BaseStatKey | "name";

interface StatsTableProps {
  stickyTop?: number | string;
  headExtra?: React.ReactNode;
  only?: string[] | null;
}

// min: Ay
export function StatsTable({ stickyTop, headExtra, only }: StatsTableProps) {
  const nw = useNew(); // «Новый вид» — только в макете
  const [lvl, setLvl] = React.useState(1);
  const live = useLiveStats();
  const { champs: CHAMP_BASE_STATS, at: statAtLevel, approx } = live;
  const liveRef = React.useRef(live);
  liveRef.current = live;
  const [role, setRole] = React.useState<RoleFilterValue>("all");
  const [sort, setSort] = React.useState<{ key: SortKey; dir: number }>({ key: "hp", dir: -1 });
  const [pinned, onRowsClick] = usePinnedRow();
  const tableRef = React.useRef<HTMLDivElement>(null);
  const tipRef = React.useRef<HTMLDivElement>(null);
  const offCell = React.useRef<HTMLElement | null>(null); // ячейка, которую только что закрыли повторным нажатием
  // Сколько колонок влезает — по реальной ширине таблицы, а не по ширине экрана.
  const [fit, setFit] = React.useState({ n: 10, wide: true });
  React.useLayoutEffect(() => {
    const el = tableRef.current;
    if (!el) return;
    const upd = () => {
      const raw = statsColsFor(el.clientWidth);
      const n = Math.max(5, raw);
      const wide = raw >= 5; // уже 5 колонок не влезает — компактная сетка, как на телефоне
      setFit((f) => (f.n === n && f.wide === wide ? f : { n, wide }));
    };
    upd();
    const ro = new ResizeObserver(upd);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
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
      const champ = liveRef.current.byId[row.dataset.id!];
      if (!champ) return hideTip();
      // Без подсветки столбца/строки: цифра под тултипом просто чуть увеличивается.
      table.querySelector("[data-tipcell]")?.removeAttribute("data-tipcell");
      cell.setAttribute("data-tipcell", "");
      table.dataset.tipon = "";
      const def = STATS_COLUMNS.find((c) => c.key === col)!;
      const { at, approx: apx } = liveRef.current;
      const L = lvlRef.current;
      const note = apx(champ.id, col) ? `<br><span class="tip-dim">ориентировочно: взято из ПК-версии</span>` : "";
      // Рост в Wild Rift неравномерный — показываем прибавку именно к следующему уровню.
      const inc = L < 15 ? at(champ, col, L + 1) - at(champ, col, L) : 0;
      tip.innerHTML =
        champ.grow[col] && L < 15
          ? `<b>${def.label}</b><br><span class="tip-big">+${formatStat(col, inc)}</span> <span class="tip-dim">к ${L + 1} уровню</span>${note}`
          : champ.grow[col]
            ? `<b>${def.label}</b><br><span class="tip-dim">максимальный уровень</span>${note}`
            : `<b>${def.label}</b><br><span class="tip-dim">не растёт с уровнем</span>${note}`;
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
  }, [CHAMP_BASE_STATS]);

  const filtered = React.useMemo(
    () =>
      (role === "all" ? CHAMP_BASE_STATS : CHAMP_BASE_STATS.filter((c) => c.roles.includes(role))).filter(
        (c) => !only || only.includes(c.id),
      ),
    [role, only, CHAMP_BASE_STATS],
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
  }, [filtered, sort, lvl, statAtLevel]);

  const best = React.useMemo(() => {
    const b: Partial<Record<BaseStatKey, number>> = {};
    for (const col of STATS_COLUMNS)
      b[col.key] = Math.max(...filtered.map((c) => statAtLevel(c, col.key, lvl)).filter((v) => !Number.isNaN(v)));
    return b;
  }, [filtered, lvl, statAtLevel]);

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
            <div
              role="row"
              data-stat-row="head"
              className={cn(STATS_GRID, "h-11 px-2 text-sm text-txt-2 sm:px-3")}
              style={statsGridStyle(fit.n, fit.wide)}
            >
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
              {STATS_COLUMNS.map((col, i) => {
                const on = sort.key === col.key;
                return (
                  <div
                    key={col.key}
                    data-col={col.key}
                    role="columnheader"
                    aria-sort={on ? (sort.dir < 0 ? "descending" : "ascending") : "none"}
                    className={cn("items-center justify-center", i < fit.n ? "flex" : "hidden")}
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
                      {nw && <span aria-hidden="true" className="nw-cap">{CAP[col.key]}</span>}
                    </SortHeaderButton>
                  </div>
                );
              })}
            </div>
          </div>
          {(live.loading || live.error) && (
            <p className={cn("px-3 py-6 text-center text-sm", live.error ? "text-bad" : "text-txt-3")}>
              {live.error ? "Не удалось загрузить статы. Обнови страницу чуть позже." : "Загружаю статы…"}
            </p>
          )}
          <div role="rowgroup" onClick={onRowsClick}>
            {rows.map((c) => (
              <StatsRow key={c.id} r={c} lvl={lvl} best={best} pin={pinned === c.id} at={statAtLevel} approx={approx} n={fit.n} wide={fit.wide} />
            ))}
          </div>
        </div>
      </div>
      <GrowthTip ref={tipRef} />
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-txt-3">
        <span>
          {sorted.length} чемп. · уровень {lvl} · зелёным — лучший в колонке · тапни число — прибавка к следующему уровню
        </span>
        {live.patch && (
          <span>
            Патч {live.patch}
            {CHAMP_BASE_STATS.some((c) => approx(c.id, "as") || approx(c.id, "range")) && " · ≈ — ориентировочно (из ПК-версии)"}
          </span>
        )}
      </div>
    </div>
  );
}
