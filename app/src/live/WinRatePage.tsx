// Экран рейтинга на реальных данных Tencent (ratings.json). Мобайл-фёрст, десктоп адаптируется.
// См. DATA-BRIEF.md раздел 8.
import { useMemo, useState } from "react";
import { Search, ArrowUp, ArrowDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { ChampAvatar } from "@/components/ChampAvatar";
import { RoleIcon } from "@/components/RoleIcon";
import { TierBadge } from "@/components/TierBadge";
import { useRatings, useIndex } from "./hooks";
import { LANES, RANKS, LANE_LABEL, dataDate } from "./resolve";
import type { TRank, TRole, RatingRow, IndexChampion } from "./types";

type SortKey = "wr" | "pr" | "br";
const num = (n: number | null) => (n == null ? "—" : n.toFixed(2).replace(/\.?0+$/, "") + "%");

export function WinRatePage({ go }: { go: (r: string) => void }) {
  const ratings = useRatings();
  const index = useIndex();
  const [lane, setLane] = useState<TRole>("Baron");
  const [rank, setRank] = useState<TRank>("diamond_plus");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<SortKey>("wr");
  const [asc, setAsc] = useState(false);

  const byId = useMemo(() => {
    const m: Record<string, IndexChampion> = {};
    index.data?.champions.forEach((c) => (m[c.heroId] = c));
    return m;
  }, [index.data]);

  const rows = useMemo(() => {
    if (!ratings.data) return [];
    const ql = q.trim().toLowerCase();
    let r = ratings.data.rows.filter((x) => x.role === lane && x.rank === rank);
    if (ql)
      r = r.filter((x) => {
        const c = byId[x.heroId];
        return (c?.nameRU || "").toLowerCase().includes(ql) || (c?.nameEN || "").toLowerCase().includes(ql);
      });
    const dir = asc ? 1 : -1;
    return [...r].sort((a, b) => {
      const va = a[sort],
        vb = b[sort];
      if (va == null && vb == null) return 0;
      if (va == null) return 1; // нет данных — вниз
      if (vb == null) return -1;
      return (va - vb) * dir;
    });
  }, [ratings.data, byId, lane, rank, q, sort, asc]);

  const onSort = (k: SortKey) => {
    if (k === sort) setAsc((v) => !v);
    else {
      setSort(k);
      setAsc(false);
    }
  };

  const detail = rank !== "all";

  return (
    <section className="flex flex-col gap-3">
      <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">Винрейт</h1>

      {/* Ранг + поиск */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="scroll-thin -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {RANKS.map((r) => (
            <button
              key={r.key}
              type="button"
              onClick={() => setRank(r.key)}
              className={cn(
                "press h-9 shrink-0 whitespace-nowrap rounded-md px-3 text-sm font-semibold",
                rank === r.key ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2",
              )}
            >
              {r.label}
            </button>
          ))}
        </div>
        <label className="glass-ctl flex h-9 items-center gap-2 rounded-md px-2.5 sm:ml-auto sm:w-56">
          <Search className="size-4 shrink-0 text-txt-3" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Чемпион…"
            className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-txt-3"
          />
        </label>
      </div>

      <div className="flex gap-2">
        {/* Линии слева */}
        <div className="flex shrink-0 flex-col gap-1">
          {LANES.map((l) => (
            <button
              key={l.key}
              type="button"
              onClick={() => setLane(l.key)}
              aria-pressed={lane === l.key}
              className={cn(
                "press grid h-14 w-12 place-items-center gap-0.5 rounded-md sm:w-16",
                lane === l.key ? "bg-txt/12 ring-1 ring-txt" : "glass-ctl text-txt-2",
              )}
            >
              <RoleIcon role={l.role} className="size-5" />
              <span className="text-[10px] font-semibold leading-none">{l.label}</span>
            </button>
          ))}
        </div>

        {/* Список */}
        <div className="min-w-0 flex-1 sm:max-w-[620px]">
          {ratings.loading || index.loading ? (
            <p className="py-10 text-center text-sm text-txt-3">Загружаю данные…</p>
          ) : ratings.error ? (
            <p className="py-10 text-center text-sm text-bad">Не удалось загрузить данные: {ratings.error}</p>
          ) : (
            <div className="surface overflow-hidden rounded-xl">
              {/* Шапка колонок */}
              <div className="grid grid-cols-[1.9rem_minmax(0,1fr)_2.9rem_2.9rem_2.9rem] items-center gap-1 border-b border-line px-2.5 py-2 text-[11px] font-semibold text-txt-3 sm:grid-cols-[2.2rem_minmax(0,1fr)_3.4rem_3.4rem_3.4rem] sm:text-xs">
                <span className="text-center">#</span>
                <span>Чемпион</span>
                {(["wr", "pr", "br"] as SortKey[]).map((k) => (
                  <button key={k} type="button" onClick={() => onSort(k)} className="flex items-center justify-end gap-0.5 uppercase">
                    {k}
                    {sort === k && (asc ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />)}
                  </button>
                ))}
              </div>

              {rows.length === 0 ? (
                <p className="py-10 text-center text-sm text-txt-3">Пусто. На этой линии в этом ранге нет данных.</p>
              ) : (
                <ol>
                  {rows.map((x, i) => (
                    <Row key={x.heroId} x={x} place={i + 1} c={byId[x.heroId]} detail={detail} go={go} />
                  ))}
                </ol>
              )}
            </div>
          )}

          {ratings.data && (
            <p className="mt-2 px-1 text-[11px] text-txt-3">
              Данные от {dataDate(ratings.data.date)} · {LANE_LABEL[lane]} · официальная стата Tencent (CN)
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

function Trend({ t }: { t: number }) {
  if (!t) return null;
  const up = t > 0;
  return (
    <span className={cn("tnum flex items-center text-[10px] font-bold leading-none", up ? "text-good" : "text-bad")}>
      {up ? "↑" : "↓"}
      {Math.abs(t)}
    </span>
  );
}

function Row({ x, place, c, detail, go }: { x: RatingRow; place: number; c?: IndexChampion; detail: boolean; go: (r: string) => void }) {
  const name = c?.nameRU || c?.nameEN || x.heroId;
  const roles = (c?.roles ?? []).map((r) => LANE_LABEL[r]).join(" · ");
  return (
    <li>
      <button
        type="button"
        onClick={() => go(`hero-${x.heroId}`)}
        disabled={!detail}
        className="grid w-full grid-cols-[1.9rem_minmax(0,1fr)_2.9rem_2.9rem_2.9rem] items-center gap-1 border-b border-line/40 px-2.5 py-1.5 text-left transition-colors hover:bg-txt/[0.06] disabled:opacity-100 sm:grid-cols-[2.2rem_minmax(0,1fr)_3.4rem_3.4rem_3.4rem]"
      >
        <span className="flex flex-col items-center leading-none">
          <span className={cn("tnum text-sm font-bold", place <= 3 ? "text-gold" : "text-txt-2")}>{place}</span>
          <Trend t={x.wrTrend} />
        </span>
        <span className="flex min-w-0 items-center gap-2">
          <ChampAvatar id={c?.nameEN ?? ""} size={34} />
          <span className="min-w-0">
            <span className="flex items-center gap-1.5">
              <span className="truncate text-sm font-semibold">{name}</span>
              {x.tier && <TierBadge tier={x.tier} size="sm" />}
            </span>
            {roles && <span className="block truncate text-[11px] text-txt-3">{roles}</span>}
          </span>
        </span>
        <span className="tnum text-right text-sm font-semibold">{num(x.wr)}</span>
        <span className="tnum text-right text-sm text-txt-2">{num(x.pr)}</span>
        <span className="tnum text-right text-sm text-txt-2">{num(x.br)}</span>
      </button>
    </li>
  );
}
