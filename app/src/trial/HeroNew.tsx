// Страница чемпиона, вариант «Новая» (п. 6 аудита). Образец — китайское приложение Wild Rift, на которое показал Эржан:
// арт во весь верх, под ним ОДИН ряд вкладок, тонкая строка «линия и ранг», дальше блоки — в каждом лучшее и «Все».
// Лучшее по винрейту у Tencent часто редкое (берут 1–3 %), поэтому рядом всегда стоит то, что берут чаще, — и доля игр у обоих.
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowLeftRight, ChevronRight, X } from "lucide-react";
import { LoadFail, NoChamp } from "@/components/LoadFail";
import { cn } from "@/lib/utils";
import { ChampAvatar } from "@/components/ChampAvatar";
import { EntityPickerDialog } from "@/components/EntityPicker";
import { RoleIcon } from "@/components/RoleIcon";
import { TierBadge } from "@/components/TierBadge";
import { useMediaQuery } from "@/app/useRailMode";
import { useHero, useIndex, useMap, useRatings } from "@/live/hooks";
import { LANE_ROLE, nameOf } from "@/live/resolve";
import { HeroStatsTab } from "@/live/HeroStatsTab";
import { ChangeHistory } from "@/live/ChangeHistory";
import { Abilities, IdIcon, TabBody, type Tab } from "@/live/HeroPage";
import { useHeroTab, type HeroTab } from "@/live/heroTab";
import type { HeroRankData, MatchupRow, TencentMap, TRank, TRole } from "@/live/types";
import { ChampArt, fix, shortName, wrTone } from "@/look/parts";
import { LaneRankRow, ListTop, RankPick, rankName } from "@/look/list";
import { remember, savedLane, savedRank } from "@/look/filters";
import { goBack, useKept } from "@/lib/navMemory";
import { fmtDateISO, getLang, loc, t, useLang } from "@/i18n";
import { useSwipe } from "./swipe";

const TABS: { key: HeroTab; label: () => string }[] = [
  { key: "wr", label: () => (getLang() === "ru" ? "Обзор" : "Overview") },
  { key: "skills", label: () => (getLang() === "ru" ? "Умения" : "Abilities") },
  { key: "stats", label: () => t("nav.stats") },
  { key: "patch", label: () => t("nav.patch") },
];
const KEYS = TABS.map((x) => x.key);

export function HeroNew({ id, go, tab: given, back }: { id: string; go: (r: string) => void; tab?: string; back: { label: string; route: string } }) {
  useLang();
  const hero = useHero(id);
  const map = useMap();
  const index = useIndex();
  const ratings = useRatings();
  const [tab, setTab] = useHeroTab(given, "wr");
  const [laneSel, setLaneSel] = useKept<TRole | null>("lane", null);
  const [rankSel, setRankSel] = useState<TRank>(() => savedRank() ?? "diamond_plus");
  const [full, setFull] = useState<{ tab: Tab; title: string } | null>(null); // окно «Все»
  const [picking, setPicking] = useState(false);
  const pc = useMediaQuery("(min-width: 840px)");
  const body = useRef<HTMLDivElement>(null);
  useSwipe(body, KEYS, tab, (k) => setTab(k as HeroTab));

  const d = hero.data;
  const roles = d?.roles ?? [];
  const main = useMemo(() => [...roles].sort((a, b) => (b.ranks.diamond_plus?.pr ?? 0) - (a.ranks.diamond_plus?.pr ?? 0))[0]?.role ?? null, [roles]);
  const kept = savedLane();
  const lane = laneSel ?? (kept && roles.some((r) => r.role === kept) ? kept : main);
  const role = roles.find((r) => r.role === lane);
  const ranks = (Object.keys(role?.ranks ?? {}) as TRank[]).filter((k) => k !== "all");
  const rank = ranks.find((k) => k === rankSel) ?? "diamond_plus";
  const rk = role?.ranks[rank];
  const c = index.data?.champions.find((x) => x.heroId === id);
  const key = c?.nameEN ?? d?.nameEN ?? "";
  const name = loc({ ru: c?.nameRU, en: key });
  // Сколько всего чемпионов в рейтинге линии: место «1 из 42»
  const of = useMemo(() => ratings.data?.rows.filter((r) => r.role === lane && r.rank === rank && r.wr != null).length ?? 0, [ratings.data, lane, rank]);

  const onRank = (r: TRank) => {
    setRankSel(r);
    remember({ rank: r });
  };
  // ПК: линия и ранги — все на виду, справа от вкладок; телефон — тонкой строкой под ними
  const filter =
    tab !== "wr" || !ranks.length ? null : pc ? (
      <ListTop solo still className="hp-filter">
        <LaneRankRow full words lanes={roles.map((r) => r.role)} lane={lane} onLane={setLaneSel} rank={rank} ranks={ranks} onRank={onRank} />
      </ListTop>
    ) : (
      <div className="hp-line">
        {roles.length > 1 ? (
          <div role="group" aria-label="Линия" className="hp-lanes">
            {roles.map((r) => (
              <button key={r.role} type="button" aria-pressed={r.role === lane} onClick={() => setLaneSel(r.role)} className={cn("press", r.role === lane ? "bg-txt text-txt-inv" : "text-txt-2")}>
                <RoleIcon role={LANE_ROLE[r.role]} className="size-4" />
                {t("role." + LANE_ROLE[r.role])}
              </button>
            ))}
          </div>
        ) : (
          <span className="hp-only">
            {lane && <RoleIcon role={LANE_ROLE[lane]} className="size-4" />}
            {lane && t("role." + LANE_ROLE[lane])}
          </span>
        )}
        <RankPick value={rank} keys={ranks} compact named onPick={onRank} />
      </div>
    );

  const leave = () => goBack(() => go(back.route));
  if (hero.error || (!hero.loading && !d))
    return (
      <>
        <button type="button" onClick={leave} className="press glass-ctl hp-round" aria-label="Назад">
          <ArrowLeft className="size-5" />
        </button>
        {index.data && !index.data.champions.some((c) => c.heroId === id) ? <NoChamp go={go} /> : <LoadFail className="mt-4" />}
      </>
    );

  return (
    <div className="hp">
      <header className="surface hp-hero">
        <ChampArt id={key} className="hp-art" />
        <div className="hp-bar">
          <button type="button" onClick={leave} className="press glass-ctl hp-round" aria-label="Назад" title="Назад">
            <ArrowLeft className="size-5" />
          </button>
          <button type="button" onClick={() => setPicking(true)} className="press glass-ctl hp-swap">
            <ArrowLeftRight className="size-[18px]" /> Сменить
          </button>
        </div>
        <div className="hp-name">
          <div className="min-w-0">
            <h1>{name}</h1>
            <p>
              {roles.map((r) => (
                <span key={r.role}>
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
      </header>

      <Tabs tab={tab} pick={setTab} face={key}>
        {pc && filter}
      </Tabs>

      <div ref={body} className="hp-body">
        {tab === "wr" && (
          <>
            {!pc && filter}
            {d && map.data ? <Overview rk={rk} partners={d.partners} src={d.sources ?? {}} of={of} map={map.data} go={go} open={(tb, title) => setFull({ tab: tb, title })} /> : <p className="py-16 text-center text-sm text-txt-3">{t("hero.loading")}</p>}
          </>
        )}
        {tab === "skills" && (
          <div className="surface rounded-xl p-3 sm:p-4">
            <Abilities heroId={id} champKey={key} />
          </div>
        )}
        {tab === "stats" && <HeroStatsTab id={key} role={lane ? LANE_ROLE[lane] : undefined} />}
        {tab === "patch" && (
          <div className="surface rounded-xl p-3 sm:p-4">
            <ChangeHistory kind="champion" id={id} nameEn={key} />
          </div>
        )}
      </div>

      {full && d && map.data && (
        <Full title={full.title} note={full.tab === "partners" ? `${name}, все линии и ранги` : `${name}, ${lane ? t("role." + LANE_ROLE[lane]) : ""}, ${rankName(rank)}`} onClose={() => setFull(null)}>
          <TabBody tab={full.tab} rk={rk} hero={d} map={map.data} go={go} src={d.sources ?? {}} bare all />
        </Full>
      )}
      {picking && (
        <EntityPickerDialog
          kind="champion"
          title="Выбери чемпиона"
          value={id}
          onPick={(x) => {
            setPicking(false);
            if (x !== id) go(`hero-${x}:${tab}`);
          }}
          onClose={() => setPicking(false)}
        />
      )}
    </div>
  );
}

/** Вкладки текстом с чертой под открытой. Прилипают к верху; прилипли — слева видно, чья это страница. */
function Tabs({ tab, pick, face, children }: { tab: HeroTab; pick: (t: HeroTab) => void; face: string; children?: React.ReactNode }) {
  const mark = useRef<HTMLElement>(null);
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    if (!mark.current) return;
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(mark.current);
    return () => io.disconnect();
  }, []);
  return (
    <>
      <i ref={mark} aria-hidden="true" className="nw-top-mark" />
      <div className="hp-tabs" data-stuck={stuck ? "" : undefined}>
        <span aria-hidden="true" className="hp-face">
          <ChampAvatar id={face} size={32} />
        </span>
        <div role="tablist" aria-label="Разделы чемпиона">
          {TABS.map((x) => (
            <button
              key={x.key}
              type="button"
              role="tab"
              aria-selected={tab === x.key}
              onClick={() => {
                pick(x.key);
                // переключили на прокрученной странице — новая вкладка открывается со своего начала
                const y = (mark.current?.getBoundingClientRect().top ?? 0) + window.scrollY;
                if (window.scrollY > y) window.scrollTo({ top: y, behavior: "instant" as ScrollBehavior });
              }}
            >
              {x.label()}
            </button>
          ))}
        </div>
        {children}
      </div>
    </>
  );
}

// ───────────── обзор ─────────────

type Rated = { wr: number; pr: number };
const byWr = (a: Rated, b: Rated) => b.wr - a.wr;
/** Лучший винрейт и то, что берут чаще. Одно и то же — одна строка. */
function two<T extends Rated>(rows: T[]): { row: T; note: string }[] {
  if (!rows.length) return [];
  const best = [...rows].sort(byWr)[0];
  const often = [...rows].sort((a, b) => b.pr - a.pr)[0];
  return best === often ? [{ row: best, note: "Лучший винрейт, и берут чаще всех" }] : [{ row: best, note: "Лучший винрейт" }, { row: often, note: "Берут чаще всех" }];
}

function Overview({ rk, partners, src, of, map, go, open }: { rk?: HeroRankData; partners: MatchupRow[]; src: Record<string, string>; of: number; map: TencentMap; go: (r: string) => void; open: (tab: Tab, title: string) => void }) {
  const wide = useMediaQuery("(min-width: 1180px)");
  const mid = useMediaQuery("(min-width: 700px)");
  const foes = [...(rk?.matchups ?? [])].sort(byWr);
  const mates = partners.filter((p) => (p.pr ?? 0) >= 1).sort(byWr);
  const n = wide ? 5 : 3;
  const easy = foes.slice(0, n);
  const hard = foes.slice(easy.length).slice(-n).reverse();
  const boots = [...(rk?.boots ?? [])].sort((a, b) => b.pr - a.pr).slice(0, 3);
  const spells = [...(rk?.spells ?? [])].sort((a, b) => b.pr - a.pr).slice(0, 2);
  const date = fmtDateISO(src.core || src.matchups, getLang());
  const bootsDate = fmtDateISO(src.boots, getLang());
  const blocks = {
    sum: rk?.notInRating ? (
      <p key="sum" className="surface rounded-xl px-4 py-3 text-sm text-txt-2">{t("hero.notInRating")}</p>
    ) : rk ? (
      <dl key="sum" className="surface hp-sum">
        <Num label="винрейт" v={rk.wr} tone place={rk.wrRank} of={of} trend={rk.wrTrend} />
        <Num label="пик" v={rk.pr} place={rk.prRank} of={of} />
        <Num label="бан" v={rk.br} />
      </dl>
    ) : (
      <p key="sum" className="surface rounded-xl px-4 py-3 text-sm text-txt-2">{t("hero.few")}</p>
    ),
    foes: foes.length > 0 && (
      <Block key="foes" title={t("tab.matchups")} count={foes.length} onAll={() => open("matchups", t("tab.matchups"))}>
        <div className="hp-two">
          <Foes side="easy" title={getLang() === "ru" ? "Лучше против" : "Better vs"} rows={easy} map={map} go={go} />
          {hard.length > 0 && <Foes side="hard" title={getLang() === "ru" ? "Хуже против" : "Worse vs"} rows={hard} map={map} go={go} />}
        </div>
      </Block>
    ),
    mates: mates.length > 0 && (
      <Block key="mates" title={t("tab.partners")} count={mates.length} onAll={() => open("partners", t("tab.partners"))}>
        <div className="surface hp-mates">
          {mates.slice(0, 4).map((m) => (
            <button key={m.heroId} type="button" aria-label={`${nameOf(map.heroes[m.heroId], m.heroId)}, ${fix(m.wr)}%`} onClick={() => go(`hero-${m.heroId}`)} className="press">
              <ChampAvatar id={map.heroes[m.heroId]?.en ?? ""} size={52} />
              {/* четыре в ряд: «Мисс Фортуна» целиком не влезает — пишем, как говорят игроки: «Фортуна» */}
              <span data-name={fitName(shortName(nameOf(map.heroes[m.heroId], m.heroId)))}>{shortName(nameOf(map.heroes[m.heroId], m.heroId))}</span>
              <b className={cn("tnum", wrTone(m.wr))}>{fix(m.wr)}%</b>
            </button>
          ))}
        </div>
      </Block>
    ),
    runes: !!rk?.runes?.length && (
      <Block key="runes" title={t("tab.runes")} count={rk.runes.length} onAll={() => open("runes", t("tab.runes"))}>
        <div className="surface hp-rows">
          {two(rk.runes).map(({ row, note }) => (
            <Best key={note} note={note} r={row}>
              {row.runes.map((x, k) => (
                <IdIcon key={k} kind="runes" id={x} map={map} size={k === 0 ? 42 : 34} />
              ))}
            </Best>
          ))}
        </div>
      </Block>
    ),
    build: (!!rk?.core?.length || boots.length > 0) && (
      <Block key="build" title={getLang() === "ru" ? "Сборка" : t("tab.core")} count={rk?.core?.length} onAll={() => open("core", t("tab.core"))}>
        <div className="surface hp-rows">
          {two(rk?.core ?? []).map(({ row, note }) => (
            <Best key={note} note={note} r={row}>
              {row.items.map((x, k) => (
                <IdIcon key={k} kind="items" id={x} map={map} size={42} />
              ))}
            </Best>
          ))}
          {boots.length > 0 && (
            <Few title={t("tab.boots")} onAll={(rk?.boots?.length ?? 0) > boots.length ? () => open("boots", t("tab.boots")) : undefined}>
              {boots.map((b) => (
                <span key={b.item} className="hp-few">
                  <IdIcon kind="items" id={b.item} map={map} size={36} />
                  <Rate r={b} />
                </span>
              ))}
            </Few>
          )}
        </div>
      </Block>
    ),
    spells: spells.length > 0 && (
      <Block key="spells" title={t("tab.spells")} count={(rk?.spells?.length ?? 0) > spells.length ? rk!.spells!.length : undefined} onAll={() => open("spells", t("tab.spells"))}>
        <div className="surface hp-rows">
          <div className="hp-pairs">
            {spells.map((s) => (
              <span key={s.spells.join()} className="hp-few">
                {s.spells.map((x) => (
                  <IdIcon key={x} kind="spells" id={x} map={map} size={34} />
                ))}
                <Rate r={s} />
              </span>
            ))}
          </div>
        </div>
      </Block>
    ),
  };
  // Телефон — одной лентой; планшет — два столбца; ПК — три, всё видно сразу
  const cols: (keyof typeof blocks)[][] = wide
    ? [["sum", "foes"], ["runes", "mates"], ["build", "spells"]]
    : mid
      ? [["sum", "foes", "mates"], ["runes", "build", "spells"]]
      : [["sum", "foes", "mates", "runes", "build", "spells"]];
  return (
    <>
      <div className="hp-cols">
        {cols.map((c, i) => (
          <div key={i}>{c.map((k) => blocks[k])}</div>
        ))}
      </div>
      <p className="hp-foot">
        {t("wr.dataFrom")} {date}
        {boots.length > 0 && bootsDate && bootsDate !== date ? `, ботинки — ${bootsDate}` : ""} · {t("wr.source")}
      </p>
    </>
  );
}

const fitName = (s: string) => (Math.max(...s.split(" ").map((x) => x.length)) > 9 ? "long" : "");

function Num({ label, v, tone, place, of, trend }: { label: string; v: number | null; tone?: boolean; place?: number | null; of?: number; trend?: number }) {
  return (
    <div>
      <dd className={cn("tnum", tone && v != null && wrTone(v))}>{fix(v)}%</dd>
      <dt>{label}</dt>
      {place ? (
        <small>
          <b className={place <= 3 ? "text-gold" : undefined}>{getLang() === "ru" ? `${place}-й` : `#${place}`}</b>
          {of ? ` ${getLang() === "ru" ? "из" : "of"} ${of}` : ""}
          {trend ? <i className={trend > 0 ? "text-good" : "text-bad"} title="за сутки">{trend > 0 ? " ↑" : " ↓"}{Math.abs(trend)}</i> : null}
        </small>
      ) : null}
    </div>
  );
}

function Block({ title, count, onAll, children }: { title: string; count?: number; onAll: () => void; children: React.ReactNode }) {
  return (
    <section className="hp-block">
      <header>
        <h2>{title}</h2>
        {!!count && (
          <button type="button" onClick={onAll} className="press hp-all" aria-label={`${title}: все ${count}`}>
            Все {count} <ChevronRight className="size-4" />
          </button>
        )}
      </header>
      {children}
    </section>
  );
}

function Foes({ side, title, rows, map, go }: { side: "easy" | "hard"; title: string; rows: MatchupRow[]; map: TencentMap; go: (r: string) => void }) {
  return (
    <div className="surface hp-foes" data-side={side}>
      <h3>{title}</h3>
      {rows.map((m) => {
        const h = map.heroes[m.heroId];
        return (
          <button key={m.heroId} type="button" onClick={() => go(`hero-${m.heroId}`)} className="press">
            <ChampAvatar id={h?.en ?? ""} size={38} />
            <span className="min-w-0">
              <span className="hp-foe" data-name={fitName(nameOf(h, m.heroId))}>{nameOf(h, m.heroId)}</span>
              <b className={cn("tnum", wrTone(m.wr))}>{fix(m.wr)}%</b>
            </span>
          </button>
        );
      })}
    </div>
  );
}

const Rate = ({ r }: { r: Rated }) => (
  <span className="hp-rate">
    <b className={cn("tnum", wrTone(r.wr))}>{fix(r.wr)}%</b>
    <small className="tnum">берут {fix(r.pr, r.pr < 10 ? 1 : 0)}%</small>
  </span>
);

function Best({ note, r, children }: { note: string; r: Rated; children: React.ReactNode }) {
  return (
    <div className="hp-best">
      <small>{note}</small>
      <span className="hp-set">{children}</span>
      <Rate r={r} />
    </div>
  );
}

function Few({ title, onAll, children }: { title: string; onAll?: () => void; children: React.ReactNode }) {
  return (
    <div className="hp-boots">
      <small>
        {title}
        {onAll && (
          <button type="button" onClick={onAll} className="press" aria-label={`${title}: все`}>
            Все
          </button>
        )}
      </small>
      <span>{children}</span>
    </div>
  );
}

/** Полная таблица — окном: «Назад» возвращает к обзору. */
function Full({ title, note, onClose, children }: { title: string; note: string; onClose: () => void; children: React.ReactNode }) {
  return createPortal(
    <div data-scrim="" className="fixed inset-0 z-[60] flex items-center justify-center p-4" onClick={onClose} role="presentation">
      <section role="dialog" aria-label={title} data-sheet="tall" onClick={(e) => e.stopPropagation()} className="surface hp-full">
        <header>
          <span className="min-w-0 flex-1">
            <h2>{title}</h2>
            <small>{note}</small>
          </span>
          <button type="button" aria-label="Закрыть" onClick={onClose} className="press glass-ctl grid size-11 shrink-0 place-items-center rounded-md sm:size-10">
            <X className="size-5" />
          </button>
        </header>
        <div className="hp-scroll scroll-thin">{children}</div>
      </section>
    </div>,
    document.body,
  );
}
