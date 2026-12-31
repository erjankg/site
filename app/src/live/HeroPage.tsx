// Страница чемпиона на реальных данных Tencent. Собрана заново: только нужное, по образцу приложения.
// Вкладки: Матчапы · Дуэты · Предметы · Ботинки · Руны · Заклинания + рекомендуемая сборка. См. DATA-BRIEF.md.
import { ChangeHistory } from "./ChangeHistory";
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { BackLink } from "@/components/BackLink";
import { ChampAvatar } from "@/components/ChampAvatar";
import { GameIcon } from "@/components/GameIcon";
import { RoleIcon } from "@/components/RoleIcon";
import { RankIcon } from "@/components/RankIcon";
import { legQClass, textOnlyRank } from "@/components/rankOption";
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
import { itemsById, runesById } from "@/data/catalog";
import { openQuick } from "@/lib/compareBus";
import { resolveImg } from "@/lib/resolveImg";
import type { TRank, TRole, HeroRankData, MatchupRow, CoreRow, BootRow, RuneRow, SpellRow, TencentMap } from "./types";
import { useNew } from "@/look/look";
import { ChampArt, fix, Tile, WrBar, wrTone } from "@/look/parts";

const pct = (n: number | null | undefined) => fmtPct(n ?? null, getLang());
// короткая шапка таблицы: по-русски своими словами, на других языках — начало готового перевода («Matchups · WR vs…» → «Matchups»)
const shortSub = (key: string, ru: string) => (getLang() === "ru" ? ru : t(key).split(" · ")[0]);
const pct2 = (n: number | null | undefined, nw: boolean) => (nw && n != null ? fix(n) + "%" : pct(n)); // новый вид: всегда два знака

// Временно скрываем рекомендуемую сборку (просьба Эржана) — поставить true, чтобы вернуть.
const SHOW_RECOMMENDED = false;

export type Tab = "matchups" | "partners" | "core" | "boots" | "runes" | "spells";
// Левая колонка — тумблер Матчапы/Дуэты. Правая — остальное. Заклинания убраны (не нужны).
const TABS: { key: Tab; label: string }[] = [
  { key: "core", label: "Предметы" },
  { key: "runes", label: "Руны" },
  { key: "boots", label: "Ботинки" }, // ботинки — всегда последними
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
  const nw = useNew(); // «Новый вид» — только в макете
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
  const [main, setMain] = useState<"overview" | "wr" | "stats" | "patch">("overview");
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

  const shown = rk && !rk.notInRating;
  const rates = shown ? (
    <>
      <Stat label={t("stat.wr")} value={pct(rk.wr)} accent />
      <Stat label={t("stat.pick")} value={pct(rk.pr)} />
      <Stat label={t("stat.ban")} value={pct(rk.br)} />
    </>
  ) : null;
  const place = shown ? (
    <>
      {rk.wrRank != null && <Stat label={t("stat.place")} value={`#${rk.wrRank}`} />}
      {rk.wrTrend ? <Trend t={rk.wrTrend} /> : null}
    </>
  ) : null;

  return (
    <div className="flex flex-col gap-3">
      <BackLink fallback={back.label} onFallback={() => go(back.route)} />

      {/* Новый вид: одна «витрина» вместо двух блоков — арт чемпа, имя, линии, тир и цифры плитками */}
      {nw && (
        <section aria-label={name} className="surface nw-hero nw-hero-page">
          <ChampArt id={d.nameEN} />
          <div className="nw-hero-row">
            <ChampAvatar id={d.nameEN} size={64} />
            <div className="min-w-0 flex-1">
              <h1 className="truncate font-display text-2xl font-extrabold leading-tight tracking-tight">{name}</h1>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[13px] font-medium text-txt-2">
                {roles.map((r) => (
                  <span key={r.role} className="flex items-center gap-1.5">
                    <RoleIcon role={LANE_ROLE[r.role]} className="size-4" />
                    {t("role." + LANE_ROLE[r.role])}
                  </span>
                ))}
              </p>
            </div>
            {rk?.tier && (
              <span className="nw-tier">
                <TierBadge tier={rk.tier} />
                <small>{getLang() === "ru" ? "тир" : "tier"}</small>
              </span>
            )}
          </div>
          {shown && rk && (
            <dl className="nw-tiles">
              <Tile label={getLang() === "ru" ? "Винрейт" : t("stat.wr")} value={fix(rk.wr) + "%"} tone={rk.wr == null ? undefined : wrTone(rk.wr)}>
                {rk.wr != null && <WrBar v={rk.wr} />}
              </Tile>
              <Tile label={t("stat.pick")} value={fix(rk.pr) + "%"} />
              <Tile label={t("stat.ban")} value={fix(rk.br) + "%"} />
              {rk.wrRank != null && (
                <Tile
                  label={t("stat.place")}
                  value={`#${rk.wrRank}`}
                  tone={rk.wrRank <= 3 ? "text-gold" : undefined}
                  sub={rk.wrTrend ? <span className={rk.wrTrend > 0 ? "text-good" : "text-bad"} title="за сутки">{rk.wrTrend > 0 ? "↑" : "↓"}{Math.abs(rk.wrTrend)}</span> : undefined}
                />
              )}
            </dl>
          )}
        </section>
      )}
      {/* Шапка. На ПК сводка WR/Пик/Бан/Место стоит прямо в шапке справа от имени. */}
      {!nw && <div className="surface flex items-center gap-3 rounded-xl p-3">
        <ChampAvatar id={d.nameEN} size={56} className="!size-16" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-xl font-extrabold tracking-tight sm:text-2xl">{name}</h1>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-txt-2">
            {roles.map((r) => (
              <span key={r.role} title={t("role." + LANE_ROLE[r.role])} className="flex items-center gap-1">
                {/* роли — иконками (подпись — в подсказке) */}
                <RoleIcon role={LANE_ROLE[r.role]} className="size-4" />
                <span className="sr-only">{t("role." + LANE_ROLE[r.role])}</span>
              </span>
            ))}
          </div>
        </div>
        {/* Место и «Сутки» — всегда в шапке; WR/Пик/Бан — в шапке с 840 px, на телефоне строкой ниже */}
        {rates && <div className="hidden items-center gap-6 md:flex">{rates}</div>}
        {place && <div className="flex items-center gap-3 pr-1 md:gap-6">{place}</div>}
        {rk?.tier && <TierBadge tier={rk.tier} />}
      </div>}

      {!nw && rates && <div className="surface flex items-center justify-around gap-2 rounded-lg px-3 py-2 md:hidden">{rates}</div>}
      {rk?.notInRating && (
        <p className="surface rounded-lg px-3 py-2 text-sm text-txt-2">{t("hero.notInRating")}</p>
      )}

      {/* Главные вкладки */}
      <div role="tablist" aria-label="Разделы чемпиона" data-tray="" className="surface grid grid-cols-4 gap-1 rounded-lg p-1 shadow-raised">
        {(
          [
            ["overview", "Обзор"],
            ["wr", "Винрейты"],
            ["stats", "Статы"],
            ["patch", nw ? t("nav.patch") : "Patch"],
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
      {/* Новый вид: линии и ранги — те же «лотки», что на «Винрейте» */}
      {nw && main === "wr" && (
        <div data-stack="" className="flex flex-wrap items-center gap-2">
          {roles.length > 1 && (
            <div data-tray="" role="group" aria-label="Линия" className="nw-lanes">
              {roles.map((r) => (
                <button
                  key={r.role}
                  type="button"
                  aria-pressed={lane === r.role}
                  onClick={() => setLaneSel(r.role)}
                  title={t("role." + LANE_ROLE[r.role])}
                  className={cn("press flex items-center justify-center gap-1.5 text-sm font-semibold", lane === r.role ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}
                >
                  <RoleIcon role={LANE_ROLE[r.role]} className="size-4" />
                  {t("role." + LANE_ROLE[r.role])}
                </button>
              ))}
            </div>
          )}
          <div data-tray="" role="group" aria-label="Ранг" className="nw-ranks">
            {RANKS.filter((r) => r.key !== "all" && rankKeys.includes(r.key)).map((r) => (
              <button
                key={r.key}
                type="button"
                aria-pressed={rank === r.key}
                onClick={() => setRank(r.key)}
                title={t("rank." + RANK_TKEY[r.key])}
                aria-label={t("rank." + RANK_TKEY[r.key])}
                className={cn("press flex items-center justify-center text-sm font-semibold", rank === r.key ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}
              >
                {!textOnlyRank(r.key) ? <RankIcon rank={r.key as RankKey} size={18} /> : <span className={legQClass(r.key, rank === r.key)}>{t("rank." + RANK_TKEY[r.key])}</span>}
              </button>
            ))}
          </div>
        </div>
      )}
      {!nw && main === "wr" && (
      <div className="flex flex-wrap items-center gap-1.5">
        {roles.map((r) => (
          <button
            key={r.role}
            type="button"
            onClick={() => setLaneSel(r.role)}
            title={t("role." + LANE_ROLE[r.role])}
            aria-label={t("role." + LANE_ROLE[r.role])}
            className={cn(
              "press grid h-8 w-10 shrink-0 place-items-center rounded-md text-sm font-semibold",
              lane === r.role ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2",
            )}
          >
            <RoleIcon role={LANE_ROLE[r.role]} className="size-4" />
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
              <span className={cn(textOnlyRank(r.key) ? "" : "sr-only", legQClass(r.key, rank === r.key))}>{t("rank." + RANK_TKEY[r.key])}</span>
            </span>
          </button>
        ))}
      </div>

      )}

      {main === "overview" && <Overview heroId={id} champKey={d.nameEN} />}
      {main === "patch" && (
        <div className="surface rounded-lg p-3 shadow-raised sm:p-4">
          <ChangeHistory kind="champion" id={id} nameEn={d.nameEN} />
        </div>
      )}
      {main === "stats" && <HeroStatsTab id={d.nameEN} role={lane ? LANE_ROLE[lane] : undefined} />}

      {/* Блок «Рекомендуемая сборка» временно скрыт (мешает) — вернём позже, флаг ниже. */}
      {SHOW_RECOMMENDED && rk?.recommended && map.data && (
        <Recommended rec={rk.recommended} map={map.data} go={go} date={dataDate(src.core)} />
      )}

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
                  <div data-tray="" className="flex flex-wrap gap-1">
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
            <AdaptiveTables blocks={heroBlocks} />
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
          <div role="tablist" data-tray="" className="surface grid gap-1 rounded-lg p-1 shadow-raised" style={{ gridTemplateColumns: `repeat(${blocks.length}, minmax(0, 1fr))` }}>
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

// Вкладка «Обзор»: умения чемпиона. «Самая популярная сборка» отсюда убрана по просьбе владельца (сборки — во «Винрейтах»).
function Overview({ heroId, champKey }: { heroId: string; champKey: string }) {
  return (
    <div className="surface rounded-xl p-3">
      <h2 className="mb-2 font-display text-base font-bold">Умения</h2>
      <Abilities heroId={heroId} champKey={champKey} />
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <span className="flex flex-col items-center leading-tight">
      <span className="caps text-xs text-txt-3">{label}</span>
      <span className={cn("tnum font-bold", accent ? "text-base text-good" : "text-sm")}>{value}</span>
    </span>
  );
}
function Trend({ t }: { t: number }) {
  const up = t > 0;
  return (
    <span className={cn("tnum flex flex-col items-center leading-tight", up ? "text-good" : "text-bad")}>
      <span className="caps text-xs text-txt-3">Сутки</span>
      <span className="text-sm font-bold">
        {up ? "↑" : "↓"}
        {Math.abs(t)}
      </span>
    </span>
  );
}

// Строки винрейта чемпа — как главная таблица «Винрейт»: № · чемп/предметы (до 13rem) · WR · Пик · пустой хвост,
// то есть цифры стоят сразу за именем и не улетают к краю. Отсортированный столбец подсвечен полосой во всю высоту строки
// (какой — из data-sort у обёртки списка, group/tb).
const ROW = "grid grid-cols-[1.6rem_minmax(0,13rem)_4.2rem_3.6rem_minmax(0,1fr)] items-center gap-1";
function Num({ n }: { n: number }) {
  return <span className={cn("tnum text-center text-sm font-bold", n <= 3 ? "text-gold" : "text-txt-2")}>{n}</span>;
}
function WrPr({ wr, pr, tight }: { wr: number; pr: number; tight?: boolean }) {
  const nw = useNew();
  const band = tight ? "-my-1.5 py-1.5" : "-my-2 py-2";
  return (
    <>
      <span data-band="" className={cn("tnum flex items-center justify-center self-stretch px-1.5 text-sm font-bold", band, "group-data-[sort=wr]/tb:bg-txt/[0.06]")}>
        {/* блок фиксированной ширины по центру столбца, цифры в нём вправо — стоят ровно одна под другой (как в главной таблице) */}
        <span className={cn("w-[3.4rem] text-right", nw && wrTone(wr))}>{pct2(wr, nw)}</span>
      </span>
      <span data-band="" className={cn("tnum flex items-center justify-center self-stretch px-1.5 text-xs text-txt-3", band, "group-data-[sort=pr]/tb:bg-txt/[0.06] group-data-[sort=pr]/tb:text-txt")}>
        <span className="w-[2.9rem] text-right">{pct2(pr, nw)}</span>
      </span>
    </>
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
  const [slot, setSlot] = useState<string>("q");
  const det = detailsByNorm.get(normKey(champKey));
  const named = new Map<string, { nameRu?: string; nameEn?: string }>((det?.v.abilities ?? []).map((a: any) => [a.slot, a]));
  if (!texts)
    return (
      <p className="rounded-lg border border-dashed border-line-strong px-3 py-6 text-center text-sm text-txt-3">Загружаю описания…</p>
    );
  const avail = SLOTS.filter((sl) => texts[sl]?.ru || texts[sl]?.en);
  const cur = avail.includes(slot as (typeof SLOTS)[number]) ? (slot as (typeof SLOTS)[number]) : avail[0];
  const nameOf = (sl: string) => {
    const nm = named.get(sl);
    return (lang === "ru" ? nm?.nameRu : nm?.nameEn) || nm?.nameEn || nm?.nameRu;
  };
  const tx = cur ? texts[cur] : undefined;
  return (
    // Пять кнопок-вкладок P · Q · W · E · R; по умолчанию открыта Q. Ниже — название и описание выбранного умения.
    <div className="flex flex-col gap-3">
      <div role="tablist" aria-label="Умения" data-tray="skills" className="grid grid-cols-5 gap-1.5 sm:flex">
        {avail.map((sl) => (
          <button
            key={sl}
            type="button"
            role="tab"
            aria-selected={cur === sl}
            title={nameOf(sl)}
            onClick={() => setSlot(sl)}
            className={cn(
              "press flex h-12 min-w-0 items-center justify-center gap-2 rounded-md px-1.5 sm:w-auto sm:px-3",
              cur === sl ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2",
            )}
          >
            <SkillIcon src={det ? ABILITY_ICONS[`${det.key}_${sl}`] : undefined} letter={SLOT_KEY[sl]} />
            <span className="hidden max-w-[10rem] truncate text-sm font-semibold lg:inline">{nameOf(sl) ?? SLOT_KEY[sl]}</span>
          </button>
        ))}
      </div>
      {cur && tx && (
        <div>
          <p className="text-sm font-semibold">
            <span className="text-txt-3">{SLOT_KEY[cur]}</span>
            {nameOf(cur) ? ` · ${nameOf(cur)}` : ""}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-txt-2">{lang === "ru" ? tx.ru : tx.en ?? tx.ru}</p>
        </div>
      )}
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
export function IdIcon({ kind, id, map, size = 32, go }: { kind: "items" | "runes" | "spells"; id: string; map: TencentMap; size?: number; go?: (r: string) => void }) {
  const e = kind === "items" ? map.items[id] : kind === "runes" ? map.runes[id] : map.spells[id];
  const en = e?.en ?? "";
  const slug = e?.slug;
  // предмет/руна из каталога — по нажатию окно с описанием (страницы внутри сайта не открываем)
  const clickable = (kind === "items" ? !!itemsById[id] : kind === "runes" ? !!runesById[id] : false);
  void go; void slug;
  const el = <GameIcon kind={kind} name={en} size={size} round={kind !== "items"} fallbackSrc={iconOf(e)} />;
  if (clickable)
    return (
      <button type="button" title={nameOf(e)} onClick={() => openQuick({ kind: kind as "items" | "runes", id })} className="press shrink-0">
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
          <span className="tnum block text-xs text-txt-3">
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
        {date && <span className="text-xs text-txt-3">данные {date}</span>}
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
      {shown.map((r, i) => (
        <ChampRow key={r.heroId} n={i + 1} row={r} map={map} go={go} />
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

export function TabBody({
  tab,
  rk,
  hero,
  map,
  go,
  src,
  bare,
  all,
}: {
  tab: Tab;
  rk: HeroRankData | undefined;
  hero: { partners: MatchupRow[] };
  map: TencentMap | null;
  go: (r: string) => void;
  src: Record<string, string>;
  bare?: boolean;
  /** показать все строки сразу (без «Показать все») — для панели на главной, где список прокручивается внутри */
  all?: boolean;
}) {
  const nw = useNew();
  const [asc, setAsc] = useState(false);
  const [by, setBy] = useState<"wr" | "pr">("wr");
  const sortRows = <T extends { wr: number; pr: number }>(rows: T[]) => [...rows].sort((a, b) => (a[by] - b[by]) * (asc ? 1 : -1));

  const Header = ({ label, date }: { label: string; date?: string }) => (
    <div data-tb-head="" className={cn(ROW, "px-1 text-xs text-txt-3")}>
      <span className="text-center">#</span>
      <span className="flex min-w-0 items-center gap-1.5 py-1.5">
        <span className="truncate">{label}</span>
      </span>
      {/* колонки — ровно над цифрами; наведение и сортировка подсвечивают столбец */}
      {(["wr", "pr"] as const).map((k) => (
        <button
          key={k}
          type="button"
          onClick={() => (k === by ? setAsc((v) => !v) : (setBy(k), setAsc(false)))}
          title={k === "wr" ? "Win rate" : "Pick rate"}
          className={cn(
            "flex items-center justify-center self-stretch rounded-t-md px-1.5 py-1.5 font-semibold uppercase transition-colors hover:bg-txt/[0.06] hover:text-txt",
            by === k && "bg-txt/[0.06] text-txt",
          )}
        >
          <span className="relative">
            {by === k && <span className="absolute right-full mr-0.5">{asc ? "↑" : "↓"}</span>}
            {k === "wr" ? "WR" : "Пик"}
          </span>
        </button>
      ))}
      <span className="hidden truncate text-right sm:block">{date ? `данные ${date}` : ""}</span>
    </div>
  );


  if (!map) return null;
  if (tab === "partners") {
    const rows = sortRows((hero.partners ?? []).filter((p) => (p.pr ?? 0) >= 1));
    return (
      <div data-sort={by} className={cn("group/tb [&>:last-child_[data-band]]:rounded-b-md", bare ? "" : "surface rounded-xl p-2")}>
        <Header label={nw ? shortSub("hero.partnersSub", "С кем") : t("hero.partnersSub")} date={dataDate(src.partners)} />
        <CappedRows rows={rows} map={map} go={go} limit={all ? Infinity : 15} />
      </div>
    );
  }

  if (!rk) return <Empty note="Мало данных на этой линии." />;

  if (tab === "matchups") {
    const rows = sortRows(rk.matchups ?? []);
    if (!rows.length) return <Empty />;
    return (
      <div data-sort={by} className={cn("group/tb [&>:last-child_[data-band]]:rounded-b-md", bare ? "" : "surface rounded-xl p-2")}>
        <Header label={nw ? shortSub("hero.matchupsSub", "Против кого") : t("hero.matchupsSub")} date={dataDate(src.matchups)} />
        <CappedRows rows={rows} map={map} go={go} limit={all ? Infinity : 15} />
      </div>
    );
  }

  if (tab === "core") {
    const rows = sortRows(rk.core ?? []);
    if (!rows.length) return <Empty />;
    return (
      <div data-sort={by} className={cn("group/tb [&>:last-child_[data-band]]:rounded-b-md", bare ? "" : "surface rounded-xl p-2")}>
        <Header label={t("tab.items")} date={dataDate(src.core)} />
        {rows.map((r: CoreRow, i) => (
          <div key={i} className={cn(ROW, "border-t border-line/50 px-1 py-2 transition-colors hover:bg-txt/[0.06]")}>
            <Num n={i + 1} />
            <span className="flex min-w-0 flex-wrap items-center gap-1.5">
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
      <div data-sort={by} className={cn("group/tb [&>:last-child_[data-band]]:rounded-b-md", bare ? "" : "surface rounded-xl p-2")}>
        <Header label={t("tab.boots")} date={dataDate(src.boots)} />
        {rows.map((r: BootRow, i) => (
          <div key={i} className={cn(ROW, "border-t border-line/50 px-1 py-2 transition-colors hover:bg-txt/[0.06]")}>
            <Num n={i + 1} />
            <span className="flex min-w-0 items-center gap-2">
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
      <div data-sort={by} className={cn("group/tb [&>:last-child_[data-band]]:rounded-b-md", bare ? "" : "surface rounded-xl p-2")}>
        <Header label={t("tab.runes")} date={dataDate(src.runes)} />
        {rows.map((r: RuneRow, i) => (
          <div key={i} className={cn(ROW, "border-t border-line/50 px-1 py-2 transition-colors hover:bg-txt/[0.06]")}>
            <Num n={i + 1} />
            <span data-runes="" className="flex min-w-0 flex-wrap items-center gap-1">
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
    <div data-sort={by} className={cn("group/tb [&>:last-child_[data-band]]:rounded-b-md", bare ? "" : "surface rounded-xl p-2")}>
      <Header label="Пары заклинаний" date={dataDate(src.spells)} />
      {rows.map((r: SpellRow, i) => (
        <div key={i} className={cn(ROW, "border-t border-line/50 px-1 py-2 transition-colors hover:bg-txt/[0.06]")}>
            <Num n={i + 1} />
          <span className="flex min-w-0 items-center gap-1.5">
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

function ChampRow({ n, row, map, go }: { n: number; row: MatchupRow; map: TencentMap; go: (r: string) => void }) {
  const h = map.heroes[row.heroId];
  return (
    <button
      type="button"
      onClick={() => go(`hero-${row.heroId}`)}
      className={cn(ROW, "w-full border-t border-line/50 px-1 py-1.5 text-left transition-colors hover:bg-txt/[0.06]")}
    >
      <Num n={n} />
      <span className="flex min-w-0 items-center gap-2">
        <ChampAvatar id={h?.en ?? ""} size={30} />
        <span className="min-w-0 flex-1 truncate text-sm font-medium">{nameOf(h, row.heroId)}</span>
      </span>
      <WrPr wr={row.wr} pr={row.pr} tight />
    </button>
  );
}

function Empty({ note }: { note?: string }) {
  return <p className="py-8 text-center text-sm text-txt-3">{note ?? "На этой линии и ранге данных нет."}</p>;
}
