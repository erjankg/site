// Страница чемпиона на реальных данных Tencent. Собрана заново: только нужное, по образцу приложения.
// Вкладки: Матчапы · Дуэты · Предметы · Ботинки · Руны · Заклинания + рекомендуемая сборка. См. DATA-BRIEF.md.
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { BackLink } from "@/components/BackLink";
import { ChampAvatar } from "@/components/ChampAvatar";
import { GameIcon } from "@/components/GameIcon";
import { RoleIcon } from "@/components/RoleIcon";
import { RankIcon } from "@/components/RankIcon";
import { legQClass, textOnlyRank } from "@/components/rankOption";
import { FreeLayout } from "@/components/FreeLayout";
import { TierBadge } from "@/components/TierBadge";
import type { RankKey } from "@/data/tierStats";
import { useHero, useMap, useIndex } from "./hooks";
import { LANE_ROLE, RANKS, nameOf, iconOf } from "./resolve";
import { t, pct as fmtPct, fmtDateISO, useLang, getLang } from "@/i18n";

const RANK_TKEY: Record<TRank, string> = {
  diamond_plus: "diamond",
  master_plus: "master",
  challenger: "challenger",
  apex: "apex",
  all: "all",
};
const dataDate = (iso: string | undefined) => fmtDateISO(iso, getLang());
import { HeroStatsTab } from "./HeroStatsTab";
import { useSpellTexts } from "./spellTexts";
import { championDetails } from "@/data/championDetails";
import { ABILITY_ICONS } from "@/data/abilityIcons";
import { resolveImg } from "@/lib/resolveImg";
import type { TRank, TRole, HeroRankData, MatchupRow, CoreRow, BootRow, RuneRow, SpellRow, TencentMap } from "./types";

const pct = (n: number | null | undefined) => fmtPct(n ?? null, getLang());

// Временно скрываем рекомендуемую сборку (просьба Эржана) — поставить true, чтобы вернуть.
const SHOW_RECOMMENDED = false;

type Tab = "matchups" | "partners" | "core" | "boots" | "runes" | "spells";
// Левая колонка — тумблер Матчапы/Дуэты. Правая — остальное. Заклинания убраны (не нужны).
const TABS: { key: Tab; label: string }[] = [
  { key: "core", label: "Предметы" },
  { key: "boots", label: "Ботинки" },
  { key: "runes", label: "Руны" },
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
  useLang(); // перерисовка при смене языка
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
  // Три главные вкладки страницы чемпиона: Обзор (умения + популярная сборка) · Винрейты · Статы.
  const [main, setMain] = useState<"overview" | "wr" | "stats">("overview");
  const lane = laneSel ?? defLane;
  const roleObj = roles.find((r) => r.role === lane);
  const rankKeys = roleObj ? (Object.keys(roleObj.ranks) as TRank[]) : [];
  const rk = roleObj?.ranks[rank];

  if (hero.loading) return <p className="py-16 text-center text-sm text-txt-3">{t("hero.loading")}</p>;
  if (hero.error || !hero.data)
    return (
      <>
        <BackLink fallback={back.label} onFallback={() => go(back.route)} />
        <p className="py-16 text-center text-sm text-bad">{t("hero.loadErr")}</p>
      </>
    );

  const d = hero.data;
  const champ = index.data?.champions.find((c) => c.heroId === id);
  const name = (getLang() === "ru" ? champ?.nameRU : champ?.nameEN) || champ?.nameEN || champ?.nameRU || d.nameEN;
  const src = d.sources ?? {};

  const summary =
    rk && !rk.notInRating ? (
      <>
        <Stat label={t("stat.wr")} value={pct(rk.wr)} accent />
        <Stat label={t("stat.pick")} value={pct(rk.pr)} />
        <Stat label={t("stat.ban")} value={pct(rk.br)} />
        {rk.wrRank != null && <Stat label={t("stat.place")} value={`#${rk.wrRank}`} />}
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
                {t("role." + LANE_ROLE[r.role])}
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
        <p className="surface rounded-lg px-3 py-2 text-sm text-txt-2">{t("hero.notInRating")}</p>
      )}

      {/* Главные вкладки */}
      <div role="tablist" aria-label="Разделы чемпиона" className="surface grid grid-cols-3 gap-1 rounded-lg p-1 shadow-raised">
        {(
          [
            ["overview", "Обзор"],
            ["wr", "Винрейты"],
            ["stats", "Статы"],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={main === k}
            onClick={() => setMain(k)}
            className={cn(
              "press flex h-10 min-w-0 items-center justify-center rounded-[calc(var(--r-md)-4px)] px-2 text-sm font-semibold coarse:h-11",
              main === k ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Линия + ранг — один ряд, без горизонтальной прокрутки (если не влезет — перенос). Телефон: у рангов только иконки. Для «Статов» не нужен */}
      {main !== "stats" && (
      <div className="flex flex-wrap items-center gap-1.5">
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
            {t("role." + LANE_ROLE[r.role])}
          </button>
        ))}
        <span className="mx-1 h-5 w-px shrink-0 bg-line" />
        {RANKS.filter((r) => r.key !== "all" && rankKeys.includes(r.key)).map((r) => (
          <button
            key={r.key}
            type="button"
            onClick={() => setRank(r.key)}
            title={t("rank." + RANK_TKEY[r.key])}
            aria-label={t("rank." + RANK_TKEY[r.key])}
            className={cn(
              "press h-8 shrink-0 whitespace-nowrap rounded-md px-2 text-xs font-semibold sm:px-2.5",
              rank === r.key ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2",
            )}
          >
            <span className="flex items-center gap-1">
              {!textOnlyRank(r.key) && <RankIcon rank={r.key as RankKey} size={16} />}
              <span className={cn(textOnlyRank(r.key) ? "" : "hidden sm:inline", legQClass(r.key, rank === r.key))}>{t("rank." + RANK_TKEY[r.key])}</span>
            </span>
          </button>
        ))}
      </div>

      )}

      {main === "overview" && map.data && <Overview rk={rk} map={map.data} go={go} date={dataDate(src.core)} heroId={id} champKey={d.nameEN} />}
      {main === "stats" && <HeroStatsTab id={d.nameEN} role={lane ? LANE_ROLE[lane] : undefined} />}

      {/* Блок «Рекомендуемая сборка» временно скрыт (мешает) — вернём позже, флаг ниже. */}
      {SHOW_RECOMMENDED && rk?.recommended && map.data && (
        <Recommended rec={rk.recommended} map={map.data} go={go} date={dataDate(src.core)} />
      )}

      {/* Свободная раскладка: глобальная кнопка «Раскладка» внизу справа. По умолчанию — аккуратная сетка. */}
      {main === "wr" && map.data &&
        (() => {
          const heroBlocks = [
            { id: "matchups", title: t("tab.matchups"), node: <TabBody tab="matchups" rk={rk} hero={d} map={map.data!} go={go} src={src} /> },
            { id: "partners", title: t("tab.partners"), node: <TabBody tab="partners" rk={rk} hero={d} map={map.data!} go={go} src={src} /> },
            {
              id: "items",
              title: t("tab.items"),
              node: (
                <div className="surface flex min-w-0 flex-col gap-2 rounded-xl p-2">
                  {/* Подвкладки — внутри той же карточки, что и таблица: верх ровно с соседними таблицами. */}
                  <div className="scroll-thin flex gap-1 overflow-x-auto">
                    {TABS.map((tb) => (
                      <button
                        key={tb.key}
                        type="button"
                        onClick={() => setTab(tb.key)}
                        aria-pressed={tab === tb.key}
                        className={cn(
                          "press h-8 shrink-0 whitespace-nowrap rounded-md px-3 text-sm font-semibold",
                          tab === tb.key ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2",
                        )}
                      >
                        {t("tab." + tb.key)}
                      </button>
                    ))}
                  </div>
                  <TabBody tab={tab} rk={rk} hero={d} map={map.data!} go={go} src={src} bare />
                </div>
              ),
            },
          ];
          return (
            <FreeLayout
              pageKey="hero2"
              blocks={[{ id: "tables", title: "Матчапы · Дуэты · Предметы", node: <AdaptiveTables blocks={heroBlocks} /> }]}
            />
          );
        })()}
    </div>
  );
}

// Три таблицы (матчапы, дуэты, предметы): если места хватает — три колонки рядом,
// иначе вкладки сверху и одна таблица под ними. Решаем по ширине самого блока, а не экрана.
function AdaptiveTables({ blocks }: { blocks: { id: string; title: string; node: React.ReactNode }[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [wide, setWide] = useState(false);
  const [cur, setCur] = useState(blocks[0]?.id);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWide(el.clientWidth >= 960));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={ref} className="min-w-0">
      {wide ? (
        <div className="grid grid-cols-3 items-start gap-3">
          {blocks.map((b) => (
            <div key={b.id} className="min-w-0">
              {b.node}
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <div role="tablist" className="surface grid gap-1 rounded-lg p-1 shadow-raised" style={{ gridTemplateColumns: `repeat(${blocks.length}, minmax(0, 1fr))` }}>
            {blocks.map((b) => (
              <button
                key={b.id}
                type="button"
                role="tab"
                aria-selected={cur === b.id}
                onClick={() => setCur(b.id)}
                className={cn(
                  "press flex h-9 min-w-0 items-center justify-center rounded-[calc(var(--r-md)-4px)] px-2 text-sm font-semibold coarse:h-11",
                  cur === b.id ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2",
                )}
              >
                <span className="truncate">{b.title}</span>
              </button>
            ))}
          </div>
          {blocks.map((b) => (
            <div key={b.id} className={cn("min-w-0 max-w-[36rem]", cur !== b.id && "hidden")}>
              {b.node}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// Вкладка «Обзор»: умения + самая популярная сборка на выбранной линии и ранге.
function Overview({ rk, map, go, date, heroId, champKey }: { rk: HeroRankData | undefined; map: TencentMap; go: (r: string) => void; date: string; heroId: string; champKey: string }) {
  const top = <T extends { pr: number }>(rows: T[] | undefined) => [...(rows ?? [])].sort((a, b) => b.pr - a.pr)[0];
  const core = top(rk?.core);
  const boots = top(rk?.boots);
  const runes = top(rk?.runes);
  const spells = top(rk?.spells);
  const Line = ({ title, children, wr, pr }: { title: string; children: React.ReactNode; wr: number; pr: number }) => (
    // Телефон: подпись строкой выше, иконки — в один ряд (не переносятся). С 600 px — подпись слева, как было.
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line/60 py-2 first:border-t-0 sm:flex-nowrap">
      <span className="w-full shrink-0 text-xs text-txt-3 sm:w-24">{title}</span>
      <span className="flex min-w-0 flex-1 items-center gap-1.5">{children}</span>
      <WrPr wr={wr} pr={pr} />
    </div>
  );
  return (
    <div className="grid items-start gap-3 lg:grid-cols-2">
      <div className="surface rounded-xl p-3">
        <h2 className="mb-2 font-display text-base font-bold">Умения</h2>
        <Abilities heroId={heroId} champKey={champKey} />
      </div>
      <div className="surface rounded-xl p-3">
        <div className="mb-1 flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold">Самая популярная сборка</h2>
          {date && <span className="text-[11px] text-txt-3">данные {date}</span>}
        </div>
        {!rk || (!core && !boots && !runes && !spells) ? (
          <Empty />
        ) : (
          <div className="max-w-[34rem]">
            {core && (
              <Line title="Предметы" wr={core.wr} pr={core.pr}>
                {core.items.map((i, k) => (
                  <IdIcon key={k} kind="items" id={i} map={map} size={34} go={go} />
                ))}
              </Line>
            )}
            {boots && (
              <Line title="Ботинки" wr={boots.wr} pr={boots.pr}>
                <IdIcon kind="items" id={boots.item} map={map} size={34} go={go} />
              </Line>
            )}
            {runes && (
              <Line title="Руны" wr={runes.wr} pr={runes.pr}>
                {runes.runes.map((i, k) => (
                  <IdIcon key={k} kind="runes" id={i} map={map} size={28} go={go} />
                ))}
              </Line>
            )}
            {spells && (
              <Line title="Заклинания" wr={spells.wr} pr={spells.pr}>
                {spells.spells.map((i, k) => (
                  <IdIcon key={k} kind="spells" id={i} map={map} size={28} go={go} />
                ))}
              </Line>
            )}
            <p className="mt-1 text-[11px] text-txt-3">Самая частая у игроков на этой линии и ранге (по пикрейту).</p>
          </div>
        )}
      </div>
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

// Умения: иконка, название и описание (ru/en) из texts.json; порядок — пассивка, Q, W, E, R.
const SLOTS = ["passive", "q", "w", "e", "r"] as const;
const SLOT_KEY: Record<string, string> = { passive: "P", q: "Q", w: "W", e: "E", r: "R" };
const normKey = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
const detailsByNorm = new Map(Object.entries(championDetails).map(([k, v]) => [normKey(k), { key: k, v }]));
function Abilities({ heroId, champKey }: { heroId: string; champKey: string }) {
  const texts = useSpellTexts(heroId);
  const lang = useLang();
  const det = detailsByNorm.get(normKey(champKey));
  const named = new Map<string, { nameRu?: string; nameEn?: string }>((det?.v.abilities ?? []).map((a: any) => [a.slot, a]));
  if (!texts)
    return (
      <p className="rounded-lg border border-dashed border-line-strong px-3 py-6 text-center text-sm text-txt-3">Загружаю описания…</p>
    );
  return (
    <div>
      {SLOTS.filter((s) => texts[s]?.ru || texts[s]?.en).map((s) => {
        const tx = texts[s];
        const nm = named.get(s);
        const title = (lang === "ru" ? nm?.nameRu : nm?.nameEn) || nm?.nameEn || nm?.nameRu;
        const icon = det ? ABILITY_ICONS[`${det.key}_${s}`] : undefined;
        return (
          <div key={s} className="flex gap-3 border-t border-line/60 py-2 first:border-t-0">
            <SkillIcon src={icon} letter={SLOT_KEY[s]} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">
                <span className="text-xs text-txt-3">{SLOT_KEY[s]}</span>
                {title ? ` · ${title}` : ""}
              </p>
              <p className="text-sm text-txt-2">{lang === "ru" ? tx.ru : tx.en ?? tx.ru}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// Иконка умения; если картинка не открылась (у Tencent часть ссылок битая) — буква P/Q/W/E/R.
function SkillIcon({ src, letter }: { src?: string; letter: string }) {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const i = ref.current;
    if (i && i.complete && !i.naturalWidth) setFailed(true);
  }, [src]);
  return (
    <span className="relative size-8 shrink-0">
      {src && !failed ? (
        <img ref={ref} src={resolveImg(src)} alt="" width={32} height={32} loading="lazy" onError={() => setFailed(true)} className="size-8 rounded-md border border-line object-cover" />
      ) : (
        <span className="grid size-8 place-items-center rounded-md glass-ctl text-xs font-bold">{letter}</span>
      )}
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
          {all ? t("hero.collapse") : `${t("hero.showAll")} (${rows.length})`}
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
  bare,
}: {
  tab: Tab;
  rk: HeroRankData | undefined;
  hero: { partners: MatchupRow[] };
  map: TencentMap | null;
  go: (r: string) => void;
  src: Record<string, string>;
  bare?: boolean;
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
      <div className={bare ? "" : "surface rounded-xl p-2"}>
        <Header label={t("hero.partnersSub")} date={dataDate(src.partners)} />
        <CappedRows rows={rows} map={map} go={go} />
      </div>
    );
  }

  if (!rk) return <Empty note="Мало данных на этой линии." />;

  if (tab === "matchups") {
    const rows = sortRows(rk.matchups ?? []);
    if (!rows.length) return <Empty />;
    return (
      <div className={bare ? "" : "surface rounded-xl p-2"}>
        <Header label={t("hero.matchupsSub")} date={dataDate(src.matchups)} />
        <CappedRows rows={rows} map={map} go={go} />
      </div>
    );
  }

  if (tab === "core") {
    const rows = sortRows(rk.core ?? []);
    if (!rows.length) return <Empty />;
    return (
      <div className={bare ? "" : "surface rounded-xl p-2"}>
        <Header label={t("tab.items")} date={dataDate(src.core)} />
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
      <div className={bare ? "" : "surface rounded-xl p-2"}>
        <Header label={t("tab.boots")} date={dataDate(src.boots)} />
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
      <div className={bare ? "" : "surface rounded-xl p-2"}>
        <Header label={t("tab.runes")} date={dataDate(src.runes)} />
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
    <div className={bare ? "" : "surface rounded-xl p-2"}>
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
