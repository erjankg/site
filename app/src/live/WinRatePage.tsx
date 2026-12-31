// Экран рейтинга на реальных данных Tencent (ratings.json). Мобайл-фёрст, десктоп адаптируется.
// См. DATA-BRIEF.md раздел 8.
import { useEffect, useMemo, useState } from "react";
import { ArrowUp, ArrowDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { ChampAvatar } from "@/components/ChampAvatar";
import { RoleIcon } from "@/components/RoleIcon";
import { RankIcon } from "@/components/RankIcon";
import { legQClass, textOnlyRank } from "@/components/rankOption";
import type { RankKey } from "@/data/tierStats";
import { useRatings, useIndex } from "./hooks";
import { LANES, RANKS, LANE_ROLE } from "./resolve";
import { t, pct, fmtDateISO, useLang } from "@/i18n";
import type { TRank, TRole, RatingRow, IndexChampion } from "./types";
import { ChampWinrates } from "./ChampWinrates";
import { useNew } from "@/look/look";
import { fix } from "@/look/parts";

// ПК от 1200px (lg): справа винрейт выбранного чемпиона (вкладки), клик по строке выбирает его, а не уходит на страницу.
// Уже 1200 — тумблер «Общий винрейт / Винрейт чемпа»; клик по строке открывает винрейт этого чемпа.
function useWide() {
  const q = "(min-width: 1200px)";
  const [wide, setWide] = useState(() => typeof window !== "undefined" && window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const on = () => setWide(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return wide;
}

type SortKey = "wr" | "pr" | "br";
// Ключи словаря для рангов (значения TRank → rank.*)
const RANK_TKEY: Record<TRank, string> = {
  diamond_plus: "diamond",
  master_plus: "master",
  challenger: "challenger",
  apex: "apex",
  all: "all",
};

export function WinRatePage({ go }: { go: (r: string) => void }) {
  const lang = useLang();
  const nw = useNew(); // «Новый вид» — только в макете
  const ratings = useRatings();
  const index = useIndex();
  const [lane, setLane] = useState<TRole>("Baron");
  const [rank, setRank] = useState<TRank>("diamond_plus");
  const q = ""; // поиск на этой странице убран по просьбе владельца
  const [sort, setSort] = useState<SortKey>("wr");
  const [asc, setAsc] = useState(false);
  const wide = useWide();
  const [sel, setSel] = useState<string | null>(null);
  const [mode, setMode] = useState<"table" | "champ">("table"); // телефон/планшет: таблица или винрейт чемпа
  const champMode = !wide && mode === "champ";
  // В винрейте чемпа «Все ранги» нет — если был выбран, переключаем на Алмаз+
  useEffect(() => {
    if (champMode && rank === "all") setRank("diamond_plus");
  }, [champMode, rank]);

  const byId = useMemo(() => {
    const m: Record<string, IndexChampion> = {};
    index.data?.champions.forEach((c) => (m[c.heroId] = c));
    return m;
  }, [index.data]);

  // Место считаем по полному отсортированному списку линии/ранга; поиск только СКРЫВАЕТ строки,
  // номер места при этом не меняется (иначе «Гарен» показывался бы под №1).
  const { visible, placeOf } = useMemo(() => {
    if (!ratings.data) return { visible: [] as RatingRow[], placeOf: {} as Record<string, number> };
    const base = ratings.data.rows.filter((x) => x.role === lane && x.rank === rank);
    const dir = asc ? 1 : -1;
    const sorted = [...base].sort((a, b) => {
      const va = a[sort],
        vb = b[sort];
      if (va == null && vb == null) return 0;
      if (va == null) return 1; // нет данных — вниз
      if (vb == null) return -1;
      return (va - vb) * dir;
    });
    const place: Record<string, number> = {};
    sorted.forEach((x, i) => (place[x.heroId] = i + 1));
    const ql = q.trim().toLowerCase();
    const vis = ql
      ? sorted.filter((x) => {
          const c = byId[x.heroId];
          return (c?.nameRU || "").toLowerCase().includes(ql) || (c?.nameEN || "").toLowerCase().includes(ql);
        })
      : sorted;
    return { visible: vis, placeOf: place };
  }, [ratings.data, byId, lane, rank, q, sort, asc]);

  // «Движения за сутки»: кто больше всего поднялся/опустился в рейтинге WR (wrTrend) на этой линии/ранге.
  // Сколько чемпов на каждой линии при текущем ранге — число рядом с иконкой линии
  const laneCount = useMemo(() => {
    const c: Record<string, number> = {};
    for (const x of ratings.data?.rows ?? []) if (x.rank === rank) c[x.role] = (c[x.role] ?? 0) + 1;
    return c;
  }, [ratings.data, rank]);

  const movers = useMemo(() => {
    if (!ratings.data) return { up: [] as RatingRow[], down: [] as RatingRow[] };
    const base = ratings.data.rows.filter((x) => x.role === lane && x.rank === rank && x.wrTrend);
    const up = base.filter((x) => x.wrTrend > 0).sort((a, b) => b.wrTrend - a.wrTrend).slice(0, 6);
    const down = base.filter((x) => x.wrTrend < 0).sort((a, b) => a.wrTrend - b.wrTrend).slice(0, 6);
    return { up, down };
  }, [ratings.data, lane, rank]);

  // Выбранный в карточке: если его нет в видимом списке — первый в списке.
  // Выбранный чемп справа не уходит при смене линии/ранга/сортировки. Не выбран — первый в списке (и он «закрепляется»).
  useEffect(() => {
    if (!sel && visible[0]) setSel(visible[0].heroId);
  }, [sel, visible]);
  const selId = sel ?? visible[0]?.heroId ?? null;
  const selRow = selId ? { heroId: selId } : undefined;
  // Линии выбранного чемпа — только в режиме «Винрейт чемпа» (телефон/планшет); в таблице доступны все линии
  const champRoles = champMode && selId ? byId[selId]?.roles ?? null : null;
  useEffect(() => {
    if (champRoles?.length && !champRoles.includes(lane)) setLane(champRoles[0]);
  }, [champRoles, lane]);
  const pick = (id: string) => {
    setSel(id);
    if (!wide) {
      setMode("champ");
      window.scrollTo({ top: 0 });
    }
  };

  const onSort = (k: SortKey) => {
    if (k === sort) setAsc((v) => !v);
    else {
      setSort(k);
      setAsc(false);
    }
  };

  // Мобайл: имя тянется, цифры у правого края, но всё влезает (мелкий шрифт). ПК: имя фикс. 13rem,
  // цифры сразу за именем, в конце 1fr-пустышка (данные близко к чемпу, не улетают к краю).
  const COLS = "grid-cols-[1.7rem_minmax(0,1fr)_3.6rem_3rem_3rem] sm:grid-cols-[2rem_13rem_4.6rem_4rem_4rem_1fr]";

  return (
    <section className="mx-auto flex w-full max-w-[1180px] flex-col gap-3">

      {(() => {
        const lanesNode = (
          // Правило: без горизонтальной прокрутки. Телефон — 5 равных кнопок (иконка над подписью), с 600 px — как было.
          <div data-tray="" className="flex flex-wrap gap-1.5">
            {LANES.map((l) => (
              <button
                key={l.key}
                type="button"
                onClick={() => setLane(l.key)}
                aria-pressed={lane === l.key}
                // В «Винрейт чемпа»: линии, где у чемпа нет данных, не нажимаются
                disabled={!!champRoles && !champRoles.includes(l.key)}
                title={champRoles && !champRoles.includes(l.key) ? "Чемпион на этой линии не играет" : t("role." + l.role)}
                className={cn(
                  "press flex h-10 min-w-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-1 text-sm disabled:cursor-not-allowed disabled:opacity-30 sm:h-9 sm:flex-none sm:px-2.5",
                  lane === l.key ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2",
                )}
              >
                {/* Везде только иконка линии и число чемпов рядом; название — для читалок и в подсказке */}
                <RoleIcon role={l.role} className="size-4 shrink-0" />
                <span className="sr-only">{t("role." + l.role)}</span>
                {laneCount[l.key] !== undefined && (
                  <span className={cn("tnum text-sm", lane === l.key ? "opacity-60" : "text-txt-3")}>{laneCount[l.key]}</span>
                )}
              </button>
            ))}
          </div>
        );
        const ranksNode = (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            {/* без горизонтальной прокрутки; телефон — только иконки рангов («Все» — текстом) */}
            <div data-tray="" className="flex min-w-0 flex-wrap gap-1.5">
              {/* В «Винрейт чемпа» (телефон/планшет) ранга «Все ранги» нет: по чемпу данные только по рангам */}
              {RANKS.filter((r) => !(champMode && r.key === "all")).map((r) => (
                <button
                  key={r.key}
                  type="button"
                  onClick={() => setRank(r.key)}
                  title={t("rank." + RANK_TKEY[r.key])}
                  aria-label={t("rank." + RANK_TKEY[r.key])}
                  className={cn(
                    "press h-9 min-w-0 flex-1 whitespace-nowrap rounded-md px-1 text-sm font-semibold sm:flex-none sm:px-3 lg:px-2.5",
                    rank === r.key ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2",
                  )}
                >
                  <span className="flex items-center justify-center gap-1">
                    {!textOnlyRank(r.key) && <RankIcon rank={r.key as RankKey} size={16} />}
                    <span className={cn(textOnlyRank(r.key) ? "text-xs sm:text-sm" : "sr-only", legQClass(r.key, rank === r.key))}>{t("rank." + RANK_TKEY[r.key])}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        );
        const listNode = (
          <div className="min-w-0">
            {ratings.loading || index.loading ? (
              <p className="py-10 text-center text-sm text-txt-3">{t("common.loading")}</p>
            ) : ratings.error ? (
              <p className="py-10 text-center text-sm text-bad">
                {t("common.loadErr")}: {ratings.error}
              </p>
            ) : (
              <div className={cn("surface rounded-xl", wide ? "overflow-clip" : "overflow-hidden")}>
                {/* ПК: шапка колонок липнет к верху при прокрутке (как в Stats), сортировка подсвечивается при наведении */}
                <div data-wr-row="head" className={cn("grid items-center gap-1 border-b border-line px-2.5 py-2 text-xs font-semibold text-txt-3 sm:text-xs", wide && "sticky top-[var(--sticky-top)] z-[5] bg-[#0b0e12]/90 backdrop-blur", COLS)}>
                  <span className="text-center">#</span>
                  <span>{t("col.champion")}</span>
                  {(["wr", "pr", "br"] as SortKey[]).map((k) => (
                    <button key={k} type="button" onClick={() => onSort(k)} title={{ wr: "Win rate", pr: "Pick rate", br: "Ban rate" }[k]} className={cn("-my-2 flex items-center justify-center self-stretch rounded-t-md py-2 uppercase transition-colors hover:text-txt", wide && "hover:bg-txt/[0.06]", sort === k && "bg-txt/[0.06] text-txt")}>
                      {/* подпись строго по центру столбца; стрелка висит слева от неё и ничего не сдвигает */}
                      <span className="relative">
                        {sort === k && (asc ? <ArrowUp className="absolute right-full top-1/2 mr-0.5 size-3 -translate-y-1/2" /> : <ArrowDown className="absolute right-full top-1/2 mr-0.5 size-3 -translate-y-1/2" />)}
                        {nw ? <span className="normal-case">{t({ wr: "stat.wr", pr: "stat.pick", br: "stat.ban" }[k])}</span> : k}
                      </span>
                    </button>
                  ))}
                </div>
                {visible.length === 0 ? (
                  <p className="py-10 text-center text-sm text-txt-3">{q.trim() ? t("common.notfound") : t("wr.empty")}</p>
                ) : (
                  <ol className="[&>li:last-child_[data-band]]:rounded-b-md">
                    {visible.map((x) => (
                      <Row key={x.heroId} x={x} place={placeOf[x.heroId]} c={byId[x.heroId]} cols={COLS} showTrend={sort === "wr"} sortKey={sort} pick={pick} active={wide && selRow?.heroId === x.heroId} lang={lang} nw={nw} />
                    ))}
                  </ol>
                )}
              </div>
            )}
            {ratings.data && (
              <p className="mt-2 px-1 text-xs text-txt-3">
                {t("wr.dataFrom")} {fmtDateISO(ratings.data.date, lang)} · {t("role." + LANE_ROLE[lane])} · {t("wr.source")}
              </p>
            )}
          </div>
        );
        const moversNode = <MoversPanel movers={movers} byId={byId} go={go} lang={lang} />;
        // Телефон: заголовок «Win rate» скрыт (и так понятно по нижнему меню); с 600 px — виден
        const title = <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">{t("nav.winrate")}</h1>;
        const layout = (
          <div className="relative flex w-full flex-col gap-3">
            {/* ПК: ранги справа от линий в один ряд (Эржан); не влезут — перенесутся строкой ниже */}
            <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-2">
              <div className="min-w-0">{lanesNode}</div>
              <div className="min-w-0">{ranksNode}</div>
            </div>
            <div className="min-w-0">{listNode}</div>
            <div className="min-w-0">{moversNode}</div>
          </div>
        );
        const selName = selRow ? (lang === "ru" ? byId[selRow.heroId]?.nameRU : byId[selRow.heroId]?.nameEN) || byId[selRow.heroId]?.nameEN : null;
        const modeNode = (
          <div role="radiogroup" aria-label="Что показать" className="glass-ctl grid grid-cols-2 gap-1 rounded-md p-1">
            {(
              [
                ["table", "Общий винрейт"],
                ["champ", selName ? `Винрейт: ${selName}` : "Винрейт чемпа"],
              ] as const
            ).map(([k, l]) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={mode === k}
                disabled={k === "champ" && !selRow}
                onClick={() => setMode(k)}
                className={cn("press h-9 min-w-0 truncate rounded-[calc(var(--r-md)-4px)] px-2 text-sm font-semibold", mode === k ? "bg-txt text-txt-inv" : "text-txt-2")}
              >
                {l}
              </button>
            ))}
          </div>
        );
        // ПК (lg+): всё слева, карточка выбранного чемпиона справа — с самого верха страницы.
        // Липнет к той же высоте, на которой стоит изначально, поэтому при прокрутке вообще не сдвигается.
        // Верх карточки — на уровне кнопок линий (под заголовком), а не вровень с заголовком: mt-12 и top-14 (8+48 px) идут парой.
        return wide ? (
          <div className="grid grid-cols-[minmax(0,600px)_minmax(320px,1fr)] items-start gap-5">
            <div className="flex min-w-0 flex-col gap-3">
              {title}
              {layout}
            </div>
            {/* Панель на высоту экрана: вкладки и ранги стоят, прокручивается только открытая вкладка */}
            <div className="sticky top-14 mt-12 h-[calc(100dvh-4.5rem)] min-h-[420px]">
              {selRow && (
                <ChampWinrates heroId={selRow.heroId} c={byId[selRow.heroId]} place={placeOf[selRow.heroId]} lane={lane} rank={rank} go={go} fill onChangeChamp={setSel} />
              )}
            </div>
          </div>
        ) : (
          <div data-stack="" className="flex w-full flex-col gap-3">
            {title}
            {/* Фильтры одни на оба вида и стоят на одном месте: переключаешь «Общий / Чемп» — линия и ранг не прыгают */}
            {modeNode}
            {/* С 600 px — ранги справа от линий, если влезают; телефон — двумя строками, как было */}
            <div data-stack="" className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-3">
              <div className="w-full min-w-0 sm:w-auto">{lanesNode}</div>
              <div className="w-full min-w-0 sm:w-auto">{ranksNode}</div>
            </div>
            {mode === "champ" && selRow ? (
              <ChampWinrates heroId={selRow.heroId} c={byId[selRow.heroId]} place={placeOf[selRow.heroId]} lane={lane} rank={rank} go={go} onChangeChamp={setSel} />
            ) : (
              <>
                <div className="min-w-0">{listNode}</div>
                <div className="min-w-0">{moversNode}</div>
              </>
            )}
          </div>
        );
      })()}
    </section>
  );
}

function MoversPanel({
  movers,
  byId,
  go,
  lang,
}: {
  movers: { up: RatingRow[]; down: RatingRow[] };
  byId: Record<string, IndexChampion>;
  go: (r: string) => void;
  lang: import("@/i18n").Lang;
}) {
  const row = (x: RatingRow) => {
    const c = byId[x.heroId];
    const nm = (lang === "ru" ? c?.nameRU : c?.nameEN) || c?.nameEN || x.heroId;
    return (
      <button
        key={x.heroId}
        type="button"
        onClick={() => go(`hero-${x.heroId}`)}
        className="flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left hover:bg-txt/[0.06]"
      >
        <ChampAvatar id={c?.nameEN ?? ""} size={24} />
        <span className="min-w-0 flex-1 truncate text-sm">{nm}</span>
        <Trend t={x.wrTrend} />
      </button>
    );
  };
  return (
    <aside className="surface hidden rounded-xl p-3 md:block">
      <h2 className="mb-2 text-sm font-semibold">{t("wr.movers")}</h2>
      {movers.up.length === 0 && movers.down.length === 0 ? (
        <p className="py-4 text-center text-xs text-txt-3">{t("wr.noMovers")}</p>
      ) : (
        <div className="flex flex-col gap-3">
          {movers.up.length > 0 && (
            <div>
              <p className="caps mb-1 px-1.5 text-xs text-good">↑ {t("wr.up")}</p>
              {movers.up.map(row)}
            </div>
          )}
          {movers.down.length > 0 && (
            <div>
              <p className="caps mb-1 px-1.5 text-xs text-bad">↓ {t("wr.down")}</p>
              {movers.down.map(row)}
            </div>
          )}
        </div>
      )}
    </aside>
  );
}

function Trend({ t }: { t: number }) {
  if (!t) return null;
  const up = t > 0;
  return (
    <span className={cn("tnum inline-flex items-center text-xs font-bold leading-none", up ? "text-good" : "text-bad")}>
      {up ? "↑" : "↓"}
      {Math.abs(t)}
    </span>
  );
}

function Row({ x, place, c, cols, showTrend, sortKey, pick, active, lang, nw }: { x: RatingRow; place: number; c?: IndexChampion; cols: string; showTrend: boolean; sortKey: SortKey; pick: (id: string) => void; active?: boolean; lang: import("@/i18n").Lang; nw?: boolean }) {
  // Новый вид: всегда два знака (7,00%, а не 7%) — цифры в столбце стоят ровно
  const num = (n: number | null) => (nw && n != null ? fix(n, 2, lang) + "%" : pct(n, lang));
  const name = (lang === "ru" ? c?.nameRU : c?.nameEN) || c?.nameEN || c?.nameRU || x.heroId;
  const roles = (c?.roles ?? []).map((r) => t("role." + LANE_ROLE[r], lang)).join(" · ");
  return (
    <li>
      <button
        type="button"
        onClick={() => pick(x.heroId)}
        aria-pressed={active || undefined}
        data-wr-row=""
        className={cn("grid w-full items-center gap-1 border-b border-line/40 px-2.5 py-1.5 text-left transition-colors hover:bg-txt/[0.06]", active && "bg-txt/[0.09]", cols)}
      >
        {/* место + под ним сдвиг за сутки (↑1 зелёный / ↓2 красный) — в колонке номера, а не у винрейта */}
        <span className="flex flex-col items-center gap-0.5 leading-none">
          <span className={cn("tnum text-sm font-bold", place <= 3 ? "text-gold" : "text-txt-2")}>{place}</span>
          {showTrend && <Trend t={x.wrTrend} />}
        </span>
        <span className="flex min-w-0 items-center gap-2">
          <ChampAvatar id={c?.nameEN ?? ""} size={30} />
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">{name}</span>
            {roles && <span className="block truncate text-xs text-txt-3">{roles}</span>}
          </span>
        </span>
        {/* Столбцы цифр: блок фиксированной ширины по центру столбца, цифры в нём выровнены вправо —
            одинаковые поля слева и справа от подсветки, и цифры стоят ровно одна под другой. */}
        <span data-band="" className={cn("-my-1.5 flex items-center justify-center self-stretch py-1.5", sortKey === "wr" && "bg-txt/[0.06]")}>
          <span className="tnum w-[2.9rem] text-right text-[12px] font-semibold sm:w-[3.4rem] sm:text-sm">{num(x.wr)}</span>
        </span>
        <span data-band="" className={cn("-my-1.5 flex items-center justify-center self-stretch py-1.5", sortKey === "pr" && "bg-txt/[0.06]")}>
          <span className={cn("tnum w-[2.4rem] text-right text-xs text-txt-2 sm:w-[2.9rem] sm:text-[13px]", sortKey === "pr" && "text-txt")}>{num(x.pr)}</span>
        </span>
        <span data-band="" className={cn("-my-1.5 flex items-center justify-center self-stretch py-1.5", sortKey === "br" && "bg-txt/[0.06]")}>
          <span className={cn("tnum w-[2.4rem] text-right text-xs text-txt-2 sm:w-[2.9rem] sm:text-[13px]", sortKey === "br" && "text-txt")}>{num(x.br)}</span>
        </span>
      </button>
    </li>
  );
}
