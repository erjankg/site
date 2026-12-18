// Страница чемпиона на реальных данных Tencent. Собрана заново: только нужное, по образцу приложения.
// Вкладки: Матчапы · Дуэты · Предметы · Ботинки · Руны · Заклинания + рекомендуемая сборка. См. DATA-BRIEF.md.
import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { BackLink } from "@/components/BackLink";
import { ChampAvatar } from "@/components/ChampAvatar";
import { GameIcon } from "@/components/GameIcon";
import { RoleIcon } from "@/components/RoleIcon";
import { TierBadge } from "@/components/TierBadge";
import { useHero, useMap, useIndex } from "./hooks";
import { LANE_LABEL, LANE_ROLE, RANKS, dataDate, nameOf, iconOf } from "./resolve";
import type { TRank, TRole, HeroRankData, MatchupRow, CoreRow, BootRow, RuneRow, SpellRow, TencentMap } from "./types";

const pct = (n: number | null | undefined) => (n == null ? "—" : n.toFixed(2).replace(/\.?0+$/, "") + "%");

// Временно скрываем рекомендуемую сборку (просьба Эржана) — поставить true, чтобы вернуть.
const SHOW_RECOMMENDED = false;

type Tab = "matchups" | "partners" | "core" | "boots" | "runes" | "spells";
// Левая колонка — тумблер Матчапы/Дуэты. Правая — остальное. Заклинания убраны (не нужны).
const TABS: { key: Tab; label: string }[] = [
  { key: "core", label: "Предметы" },
  { key: "boots", label: "Ботинки" },
  { key: "runes", label: "Руны" },
];
const LEFT_TABS: { key: Tab; label: string }[] = [
  { key: "matchups", label: "Матчапы" },
  { key: "partners", label: "Дуэты" },
];

export function HeroPage({
  id,
  go,
  back = { label: "Винрейт", route: "winrate" },
}: {
  id: string;
  go: (r: string) => void;
  back?: { label: string; route: string };
}) {
  const hero = useHero(id);
  const map = useMap();
  const index = useIndex();
  const roles = hero.data?.roles ?? [];

  const defLane = useMemo<TRole | null>(() => {
    if (!roles.length) return null;
    return [...roles].sort((a, b) => (b.ranks.diamond_plus?.pr ?? 0) - (a.ranks.diamond_plus?.pr ?? 0))[0].role;
  }, [roles]);
  const [laneSel, setLaneSel] = useState<TRole | null>(null);
  const [rank, setRank] = useState<TRank>("diamond_plus");
  const [tab, setTab] = useState<Tab>("core");
  const [leftTab, setLeftTab] = useState<Tab>("matchups");
  const lane = laneSel ?? defLane;
  const roleObj = roles.find((r) => r.role === lane);
  const rankKeys = roleObj ? (Object.keys(roleObj.ranks) as TRank[]) : [];
  const rk = roleObj?.ranks[rank];

  if (hero.loading) return <p className="py-16 text-center text-sm text-txt-3">Загружаю чемпиона…</p>;
  if (hero.error || !hero.data)
    return (
      <>
        <BackLink fallback={back.label} onFallback={() => go(back.route)} />
        <p className="py-16 text-center text-sm text-bad">Не удалось загрузить чемпиона.</p>
      </>
    );

  const d = hero.data;
  const name = index.data?.champions.find((c) => c.heroId === id)?.nameRU || d.nameEN;
  const src = d.sources ?? {};

  const summary =
    rk && !rk.notInRating ? (
      <>
        <Stat label="WR" value={pct(rk.wr)} accent />
        <Stat label="Пик" value={pct(rk.pr)} />
        <Stat label="Бан" value={pct(rk.br)} />
        {rk.wrRank != null && <Stat label="Место" value={`#${rk.wrRank}`} />}
        {rk.wrTrend ? <Trend t={rk.wrTrend} /> : null}
      </>
    ) : null;

  return (
    <div className="flex flex-col gap-3">
      <BackLink fallback={back.label} onFallback={() => go(back.route)} />

      {/* Шапка. На ПК сводка WR/Пик/Бан/Место стоит прямо в шапке справа от имени. */}
      <div className="surface flex items-center gap-3 rounded-xl p-3">
        <ChampAvatar id={d.nameEN} size={56} className="!size-16" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-xl font-extrabold tracking-tight sm:text-2xl">{name}</h1>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-txt-2">
            {roles.map((r) => (
              <span key={r.role} className="flex items-center gap-1">
                <RoleIcon role={LANE_ROLE[r.role]} className="size-3.5" />
                {LANE_LABEL[r.role]}
              </span>
            ))}
          </div>
        </div>
        {summary && <div className="hidden items-center gap-6 pr-1 md:flex">{summary}</div>}
        {rk?.tier && <TierBadge tier={rk.tier} />}
      </div>

      {/* Сводка на телефоне — отдельным блоком под шапкой (на ПК она в шапке, см. выше) */}
      {summary && <div className="surface flex items-center justify-between gap-2 rounded-lg px-3 py-2 md:hidden">{summary}</div>}
      {rk?.notInRating && (
        <p className="surface rounded-lg px-3 py-2 text-sm text-txt-2">Вне рейтинга Tencent на этой линии: WR/PR не публикуются, матчапы и сборки ниже.</p>
      )}

      {/* Линия + ранг — один ряд с прокруткой (без переноса на 2-ю строку) */}
      <div className="scroll-thin -mx-1 flex items-center gap-1.5 overflow-x-auto px-1 pb-1">
        {roles.map((r) => (
          <button
            key={r.role}
            type="button"
            onClick={() => setLaneSel(r.role)}
            className={cn(
              "press h-8 shrink-0 whitespace-nowrap rounded-md px-3 text-sm font-semibold",
              lane === r.role ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2",
            )}
          >
            {LANE_LABEL[r.role]}
          </button>
        ))}
        <span className="mx-1 h-5 w-px shrink-0 bg-line" />
        {RANKS.filter((r) => rankKeys.includes(r.key)).map((r) => (
          <button
            key={r.key}
            type="button"
            onClick={() => setRank(r.key)}
            className={cn(
              "press h-8 shrink-0 whitespace-nowrap rounded-md px-2.5 text-xs font-semibold",
              rank === r.key ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2",
            )}
          >
            {r.label}
          </button>
        ))}
      </div>

      {/* Блок «Рекомендуемая сборка» временно скрыт (мешает) — вернём позже, флаг ниже. */}
      {SHOW_RECOMMENDED && rk?.recommended && map.data && (
        <Recommended rec={rk.recommended} map={map.data} go={go} date={dataDate(src.core)} />
      )}

      {/* ПК: слева таблица Матчапы, справа остальное (предметы/ботинки/руны/дуэты). Телефон: друг под другом. */}
      {map.data && (
        <div className="grid gap-3 md:grid-cols-2 md:items-start">
          {/* Левая колонка — тумблер Матчапы/Дуэты */}
          <div className="flex min-w-0 flex-col gap-3">
            <div className="scroll-thin -mx-1 flex gap-1.5 overflow-x-auto px-1">
              {LEFT_TABS.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setLeftTab(t.key)}
                  className={cn(
                    "press h-9 shrink-0 whitespace-nowrap rounded-md px-3 text-sm font-semibold",
                    leftTab === t.key ? "bg-txt/12 text-txt ring-1 ring-txt" : "glass-ctl text-txt-2",
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <TabBody tab={leftTab} rk={rk} hero={d} map={map.data} go={go} src={src} />
          </div>

          {/* Правая колонка — вкладки остального */}
          <div className="flex min-w-0 flex-col gap-3">
            <div className="scroll-thin -mx-1 flex gap-1.5 overflow-x-auto px-1">
              {TABS.map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key)}
                  className={cn(
                    "press h-9 shrink-0 whitespace-nowrap rounded-md px-3 text-sm font-semibold",
                    tab === t.key ? "bg-txt/12 text-txt ring-1 ring-txt" : "glass-ctl text-txt-2",
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <TabBody tab={tab} rk={rk} hero={d} map={map.data} go={go} src={src} />
          </div>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <span className="flex flex-col items-center leading-tight">
      <span className="caps text-[9px] text-txt-3">{label}</span>
      <span className={cn("tnum font-bold", accent ? "text-base text-good" : "text-sm")}>{value}</span>
    </span>
  );
}
function Trend({ t }: { t: number }) {
  const up = t > 0;
  return (
    <span className={cn("tnum flex flex-col items-center leading-tight", up ? "text-good" : "text-bad")}>
      <span className="caps text-[9px] text-txt-3">Сутки</span>
      <span className="text-sm font-bold">
        {up ? "↑" : "↓"}
        {Math.abs(t)}
      </span>
    </span>
  );
}

function WrPr({ wr, pr }: { wr: number; pr: number }) {
  return (
    <span className="flex shrink-0 items-center gap-2">
      <span className="tnum w-14 text-right text-sm font-bold">{pct(wr)}</span>
      <span className="tnum w-12 text-right text-xs text-txt-3">{pct(pr)}</span>
    </span>
  );
}

// Иконка предмета/руны/заклинания по id Tencent (через словарь → имя), клик ведёт на карточку.
function IdIcon({ kind, id, map, size = 32, go }: { kind: "items" | "runes" | "spells"; id: string; map: TencentMap; size?: number; go?: (r: string) => void }) {
  const e = kind === "items" ? map.items[id] : kind === "runes" ? map.runes[id] : map.spells[id];
  const en = e?.en ?? "";
  const slug = e?.slug;
  const clickable = go && slug && (kind === "items" || kind === "runes") && e?.inCatalog !== false;
  const el = <GameIcon kind={kind} name={en} size={size} round={kind !== "items"} fallbackSrc={iconOf(e)} />;
  if (clickable)
    return (
      <button type="button" title={nameOf(e)} onClick={() => go!(`${kind === "items" ? "item" : "rune"}-${slug}`)} className="press shrink-0">
        {el}
      </button>
    );
  return (
    <span className="shrink-0" title={nameOf(e)}>
      {el}
    </span>
  );
}

function Recommended({ rec, map, go, date }: { rec: NonNullable<HeroRankData["recommended"]>; map: TencentMap; go: (r: string) => void; date: string }) {
  const Block = ({ title, children, wr, pr, low }: { title: string; children: React.ReactNode; wr?: number; pr?: number; low?: boolean }) => (
    <div className="flex items-center gap-3 border-t border-line/60 py-2 first:border-t-0">
      <span className="w-16 shrink-0 text-xs text-txt-3">{title}</span>
      <span className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">{children}</span>
      {wr != null && (
        <span className="shrink-0 text-right">
          <span className="tnum block text-sm font-bold text-good">{pct(wr)}</span>
          <span className="tnum block text-[11px] text-txt-3">
            пик {pct(pr)}
            {low ? " · мало" : ""}
          </span>
        </span>
      )}
    </div>
  );
  return (
    <div className="surface rounded-xl p-3">
      <div className="mb-1 flex items-center justify-between">
        <h2 className="font-display text-base font-bold">Рекомендуемая сборка</h2>
        {date && <span className="text-[11px] text-txt-3">данные {date}</span>}
      </div>
      {rec.core && (
        <Block title="Предметы" wr={rec.core.wr} pr={rec.core.pr} low={rec.core.lowSample}>
          {rec.core.items.map((i, k) => (
            <IdIcon key={k} kind="items" id={i} map={map} size={34} go={go} />
          ))}
        </Block>
      )}
      {rec.boots && (
        <Block title="Ботинки" wr={rec.boots.wr} pr={rec.boots.pr} low={rec.boots.lowSample}>
          <IdIcon kind="items" id={rec.boots.item} map={map} size={34} go={go} />
        </Block>
      )}
      {rec.runes && (
        <Block title="Руны" wr={rec.runes.wr} pr={rec.runes.pr} low={rec.runes.lowSample}>
          {rec.runes.runes.map((i, k) => (
            <IdIcon key={k} kind="runes" id={i} map={map} size={28} go={go} />
          ))}
        </Block>
      )}
      {rec.spells && (
        <Block title="Заклинания" wr={rec.spells.wr} pr={rec.spells.pr} low={rec.spells.lowSample}>
          {rec.spells.spells.map((i, k) => (
            <IdIcon key={k} kind="spells" id={i} map={map} size={28} go={go} />
          ))}
        </Block>
      )}
    </div>
  );
}

// Список с ограничением: первые N строк + «Показать все».
function CappedRows({ rows, map, go, limit = 15 }: { rows: MatchupRow[]; map: TencentMap; go: (r: string) => void; limit?: number }) {
  const [all, setAll] = useState(false);
  const shown = all ? rows : rows.slice(0, limit);
  return (
    <>
      {shown.map((r) => (
        <ChampRow key={r.heroId} row={r} map={map} go={go} />
      ))}
      {rows.length > limit && (
        <button
          type="button"
          onClick={() => setAll((v) => !v)}
          className="press mt-1 w-full rounded-md py-2 text-center text-xs font-semibold text-txt-2 hover:bg-txt/[0.06]"
        >
          {all ? "Свернуть" : `Показать все (${rows.length})`}
        </button>
      )}
    </>
  );
}

function TabBody({
  tab,
  rk,
  hero,
  map,
  go,
  src,
}: {
  tab: Tab;
  rk: HeroRankData | undefined;
  hero: { partners: MatchupRow[] };
  map: TencentMap | null;
  go: (r: string) => void;
  src: Record<string, string>;
}) {
  const [asc, setAsc] = useState(false);
  const [by, setBy] = useState<"wr" | "pr">("wr");
  const sortRows = <T extends { wr: number; pr: number }>(rows: T[]) => [...rows].sort((a, b) => (a[by] - b[by]) * (asc ? 1 : -1));

  const Header = ({ label, date }: { label: string; date?: string }) => (
    <div className="flex items-center justify-between gap-2 px-1 pb-1.5 text-[11px] text-txt-3">
      <span className="min-w-0 truncate">{label}</span>
      <span className="flex shrink-0 items-center gap-3">
        {date && <span className="hidden sm:inline">данные {date}</span>}
        {(["wr", "pr"] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => (k === by ? setAsc((v) => !v) : (setBy(k), setAsc(false)))}
            className={cn("uppercase", by === k && "font-bold text-txt-2")}
          >
            {k === "wr" ? "WR" : "Пик"}
            {by === k ? (asc ? " ↑" : " ↓") : ""}
          </button>
        ))}
      </span>
    </div>
  );

  if (!map) return null;
  if (tab === "partners") {
    const rows = sortRows((hero.partners ?? []).filter((p) => (p.pr ?? 0) >= 1));
    return (
      <div className="surface rounded-xl p-2">
        <Header label="Дуэты · с кем чаще побеждает (все линии и ранги)" date={dataDate(src.partners)} />
        <CappedRows rows={rows} map={map} go={go} />
      </div>
    );
  }

  if (!rk) return <Empty note="Мало данных на этой линии." />;

  if (tab === "matchups") {
    const rows = sortRows(rk.matchups ?? []);
    if (!rows.length) return <Empty />;
    return (
      <div className="surface rounded-xl p-2">
        <Header label="Матчапы · WR против соперника" date={dataDate(src.matchups)} />
        <CappedRows rows={rows} map={map} go={go} />
      </div>
    );
  }

  if (tab === "core") {
    const rows = sortRows(rk.core ?? []);
    if (!rows.length) return <Empty />;
    return (
      <div className="surface rounded-xl p-2">
        <Header label="Связки из 3 предметов" date={dataDate(src.core)} />
        {rows.map((r: CoreRow, i) => (
          <div key={i} className="flex items-center gap-2 border-t border-line/50 py-2 first:border-t-0">
            <span className="flex flex-1 flex-wrap items-center gap-1.5">
              {r.items.map((it, k) => (
                <IdIcon key={k} kind="items" id={it} map={map} size={34} go={go} />
              ))}
            </span>
            <WrPr wr={r.wr} pr={r.pr} />
          </div>
        ))}
      </div>
    );
  }

  if (tab === "boots") {
    const rows = sortRows(rk.boots ?? []);
    if (!rows.length) return <Empty note="Tencent не обновлял ботинки с июля — данных сейчас нет." />;
    return (
      <div className="surface rounded-xl p-2">
        <Header label="Ботинки" date={dataDate(src.boots)} />
        {rows.map((r: BootRow, i) => (
          <div key={i} className="flex items-center gap-2 border-t border-line/50 py-2 first:border-t-0">
            <span className="flex flex-1 items-center gap-2">
              <IdIcon kind="items" id={r.item} map={map} size={34} go={go} />
              <span className="truncate text-sm">{nameOf(map.items[r.item])}</span>
            </span>
            <WrPr wr={r.wr} pr={r.pr} />
          </div>
        ))}
      </div>
    );
  }

  if (tab === "runes") {
    const rows = sortRows(rk.runes ?? []);
    if (!rows.length) return <Empty />;
    return (
      <div className="surface rounded-xl p-2">
        <Header label="Наборы рун" date={dataDate(src.runes)} />
        {rows.map((r: RuneRow, i) => (
          <div key={i} className="flex items-center gap-2 border-t border-line/50 py-2 first:border-t-0">
            <span className="flex flex-1 flex-wrap items-center gap-1">
              {r.runes.map((it, k) => (
                <IdIcon key={k} kind="runes" id={it} map={map} size={26} go={go} />
              ))}
            </span>
            <WrPr wr={r.wr} pr={r.pr} />
          </div>
        ))}
      </div>
    );
  }

  const rows = sortRows(rk.spells ?? []);
  if (!rows.length) return <Empty />;
  return (
    <div className="surface rounded-xl p-2">
      <Header label="Пары заклинаний" date={dataDate(src.spells)} />
      {rows.map((r: SpellRow, i) => (
        <div key={i} className="flex items-center gap-2 border-t border-line/50 py-2 first:border-t-0">
          <span className="flex flex-1 items-center gap-1.5">
            {r.spells.map((it, k) => (
              <IdIcon key={k} kind="spells" id={it} map={map} size={28} go={go} />
            ))}
          </span>
          <WrPr wr={r.wr} pr={r.pr} />
        </div>
      ))}
    </div>
  );
}

function ChampRow({ row, map, go }: { row: MatchupRow; map: TencentMap; go: (r: string) => void }) {
  const h = map.heroes[row.heroId];
  return (
    <button
      type="button"
      onClick={() => go(`hero-${row.heroId}`)}
      className="flex w-full items-center gap-2 border-t border-line/50 py-1.5 text-left transition-colors first:border-t-0 hover:bg-txt/[0.06]"
    >
      <ChampAvatar id={h?.en ?? ""} size={30} />
      <span className="min-w-0 flex-1 truncate text-sm font-medium">{nameOf(h, row.heroId)}</span>
      <WrPr wr={row.wr} pr={row.pr} />
    </button>
  );
}

function Empty({ note }: { note?: string }) {
  return <p className="py-8 text-center text-sm text-txt-3">{note ?? "На этой линии и ранге данных нет."}</p>;
}
