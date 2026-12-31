// Винрейт выбранного чемпиона на главной «Винрейт»: вкладки по виду (матчапы, дуэты, предметы, ботинки, руны, заклинания)
// Линия и ранг — те же фильтры, что у таблицы (общие, стоят на одном месте). Открыта всегда ОДНА вкладка; её список прокручивается целиком (на ПК — внутри панели).
// Другой вид — только сменой вкладки, никаких лент «всё друг под другом».
import { useState } from "react";
import { ChevronDown, ExternalLink } from "lucide-react";
import { EntityPickerDialog } from "@/components/EntityPicker";
import { cn } from "@/lib/utils";
import { ChampAvatar } from "@/components/ChampAvatar";
import { t, pct, useLang } from "@/i18n";
import { RoleIcon } from "@/components/RoleIcon";
import { RankIcon } from "@/components/RankIcon";
import { legQClass, textOnlyRank } from "@/components/rankOption";
import type { RankKey } from "@/data/tierStats";
import { LANE_ROLE } from "./resolve";
import { useHero, useMap } from "./hooks";
import { IdIcon, TabBody, type Tab } from "./HeroPage";
import { nameOf } from "./resolve";
import type { MatchupRow, TencentMap } from "./types";
import type { IndexChampion, TRank, TRole } from "./types";
import { useNew } from "@/look/look";
import { useMediaQuery } from "@/app/useRailMode";
import { ChampArt, fix, Tile, WrBar, wrTone } from "@/look/parts";

// Матчапы+Дуэты и Сборки+Ботинки — по одной вкладке, внутри две колонки рядом (Эржан 2026-12-23: вариант из макета — на сайт).
type View = Tab | "champs" | "build";
const VIEWS: { key: View; label: string }[] = [
  { key: "champs", label: "Матчапы + дуэты" },
  { key: "build", label: "Сборки + ботинки" },
  { key: "runes", label: "tab.runes" },
  { key: "spells", label: "tab.spells" },
];
// Новый вид, телефон: четыре вкладки в один ряд — подписи короче, внутри то же самое
const SHORT: Partial<Record<View, string>> = { champs: "Матчапы", build: "Сборки" };

export function ChampWinrates({
  heroId,
  c,
  place,
  lane,
  rank: pageRank,
  go,
  fill,
  onChangeChamp,
}: {
  heroId: string;
  c?: IndexChampion;
  place?: number;
  lane: TRole;
  rank: TRank;
  go: (r: string) => void;
  /** ПК: панель на всю высоту, прокрутка только внутри открытой вкладки */
  fill?: boolean;
  /** Нажатие на иконку чемпа в шапке — окно выбора чемпа (сменить, не уходя в «Общий винрейт») */
  onChangeChamp?: (heroId: string) => void;
}) {
  const [picking, setPicking] = useState(false);
  const lang = useLang();
  const nw = useNew();
  const hero = useHero(heroId);
  const map = useMap();
  const [view, setView] = useState<View>("champs");
  // Линия и ранг — общие с таблицей: одни фильтры на одном месте для обоих видов
  const rank = pageRank;

  const d = hero.data;
  const roles = d?.roles ?? [];
  const roleObj = roles.find((r) => r.role === lane) ?? roles[0];
  const rk = roleObj?.ranks[rank];
  // Чемп не играет на выбранной слева линии — показываем его основную и честно об этом пишем
  const otherLane = !!roleObj && roleObj.role !== lane;
  const RANK_TKEY: Record<TRank, string> = { diamond_plus: "diamond", master_plus: "master", challenger: "challenger", apex: "apex", all: "all" };
  const name = (lang === "ru" ? c?.nameRU : c?.nameEN) || c?.nameEN || d?.nameEN || heroId;
  const shown = rk && !rk.notInRating;

  return (
    <section aria-label={name} className={cn("surface flex min-w-0 flex-col gap-2.5 rounded-xl p-3", fill && "h-full min-h-0")}>
      {/* Новый вид: «витрина» — арт чемпа за шапкой, цифры плитками */}
      {nw && (
        <header className="nw-hero nw-hero-in">
          <ChampArt id={c?.nameEN ?? d?.nameEN ?? ""} />
          <div className="nw-hero-row">
            {onChangeChamp ? (
              <button type="button" onClick={() => setPicking(true)} title="Сменить чемпиона" aria-label="Сменить чемпиона" className="press relative shrink-0 rounded-md">
                <ChampAvatar id={c?.nameEN ?? d?.nameEN ?? ""} size={56} />
                <span aria-hidden="true" className="absolute bottom-0.5 right-0.5 z-10 grid size-5 place-items-center rounded-full bg-txt text-txt-inv">
                  <ChevronDown className="size-3.5" strokeWidth={2.5} />
                </span>
              </button>
            ) : (
              <ChampAvatar id={c?.nameEN ?? d?.nameEN ?? ""} size={56} />
            )}
            <div className="min-w-0 flex-1">
              <h2 className="truncate font-display text-xl font-extrabold leading-tight">{name}</h2>
              {roleObj && (
                <p className="mt-1 flex items-center gap-1.5 text-[13px] font-medium text-txt-2" title="Цифры — за эту линию и ранг">
                  <RoleIcon role={LANE_ROLE[roleObj.role]} className="size-4" />
                  {t("role." + LANE_ROLE[roleObj.role])}
                  <span className="text-txt-3">·</span>
                  {textOnlyRank(rank) ? <span className={legQClass(rank)}>{t("rank." + RANK_TKEY[rank])}</span> : <><RankIcon rank={rank as RankKey} size={16} />{t("rank." + RANK_TKEY[rank])}</>}
                </p>
              )}
            </div>
            <button type="button" onClick={() => go(`hero-${heroId}`)} title="Открыть страницу чемпиона" aria-label="Страница чемпиона" className="press glass-ctl flex h-10 shrink-0 items-center gap-1.5 rounded-md px-3 text-[13px] font-semibold text-txt">
              <span className="hidden sm:inline">Страница</span>
              <ExternalLink className="size-4" />
            </button>
          </div>
          {otherLane && (
            <p className="nw-note">
              На линии «{t("role." + LANE_ROLE[lane])}» не играет — показано «{t("role." + LANE_ROLE[roleObj!.role])}»
            </p>
          )}
          {shown ? (
            <dl className="nw-tiles">
              <Tile label={lang === "ru" ? "Винрейт" : t("stat.wr")} value={fix(rk.wr, 2, lang) + "%"} tone={rk.wr == null ? undefined : wrTone(rk.wr)}>
                {rk.wr != null && <WrBar v={rk.wr} />}
              </Tile>
              <Tile label={t("stat.pick")} value={fix(rk.pr, 2, lang) + "%"} />
              <Tile label={t("stat.ban")} value={fix(rk.br, 2, lang) + "%"} />
              {place ? <Tile label={t("stat.place")} value={`#${place}`} tone={place <= 3 ? "text-gold" : undefined} /> : null}
            </dl>
          ) : (
            <p className="nw-note">На этой линии и ранге мало данных</p>
          )}
          {picking && onChangeChamp && (
            <EntityPickerDialog
              kind="champion"
              title="Выбери чемпиона"
              value={heroId}
              onPick={(id) => {
                onChangeChamp(id);
                setPicking(false);
              }}
              onClose={() => setPicking(false)}
            />
          )}
        </header>
      )}
      {/* Шапка: чемп, место, WR/Пик/Бан, ссылка на полную страницу */}
      {!nw && (
      <header className="flex items-center gap-2.5">
        {onChangeChamp ? (
          <button type="button" onClick={() => setPicking(true)} title="Сменить чемпиона" aria-label="Сменить чемпиона" className="press relative shrink-0 rounded-md">
            <ChampAvatar id={c?.nameEN ?? d?.nameEN ?? ""} size={44} />
            <span aria-hidden="true" className="absolute bottom-0.5 right-0.5 z-10 grid size-[18px] place-items-center rounded-full bg-txt text-txt-inv shadow-raised ring-2 ring-bg/60">
              <ChevronDown className="size-3" strokeWidth={2.5} />
            </span>
          </button>
        ) : (
          <ChampAvatar id={c?.nameEN ?? d?.nameEN ?? ""} size={44} />
        )}
        {picking && onChangeChamp && (
          <EntityPickerDialog
            kind="champion"
            title="Выбери чемпиона"
            value={heroId}
            onPick={(id) => {
              onChangeChamp(id);
              setPicking(false);
            }}
            onClose={() => setPicking(false)}
          />
        )}
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-2">
            <h2 className="truncate font-display text-lg font-extrabold leading-tight">{name}</h2>
            {/* за какую линию и ранг эти цифры */}
            {roleObj && (
              <span className="glass-ctl flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-semibold text-txt-2" title="Цифры — за эту линию и ранг">
                <RoleIcon role={LANE_ROLE[roleObj.role]} className="size-3.5" />
                {t("role." + LANE_ROLE[roleObj.role])}
                <span className="text-txt-3">·</span>
                {textOnlyRank(rank) ? <span className={legQClass(rank)}>{t("rank." + RANK_TKEY[rank])}</span> : <RankIcon rank={rank as RankKey} size={14} />}
              </span>
            )}
          </div>
          <p className="truncate text-xs tabular-nums text-txt-2">
            {place ? <span className="font-bold text-gold">#{place} · </span> : null}
            {shown ? (
              <>
                WR <b className="text-txt">{pct(rk.wr, lang)}</b> · {t("stat.pick")} {pct(rk.pr, lang)} · {t("stat.ban")} {pct(rk.br, lang)}
              </>
            ) : (
              "мало данных"
            )}
          </p>
          {otherLane && (
            <p className="truncate text-xs text-gold">
              На линии «{t("role." + LANE_ROLE[lane])}» не играет — показано «{t("role." + LANE_ROLE[roleObj!.role])}»
            </p>
          )}
        </div>
        <button type="button" onClick={() => go(`hero-${heroId}`)} title="Открыть страницу чемпиона" className="press glass-ctl flex h-9 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold text-txt-2">
          <span className="hidden sm:inline">Страница</span>
          <ExternalLink className="size-3.5" />
        </button>
      </header>
      )}

      {/* Вид винрейта — одна вкладка открыта. 4 кнопки: телефон/узкая панель 2×2, широкая — в ряд */}
      <div role="tablist" aria-label="Вид винрейта" data-tray="fit" className={cn("grid shrink-0 gap-1", "grid-cols-2 sm:grid-cols-4")}>
        {VIEWS.map((v) => (
          <button
            key={v.key}
            type="button"
            role="tab"
            aria-selected={view === v.key}
            onClick={() => setView(v.key)}
            className={cn("press h-9 min-w-0 truncate rounded-md px-1.5 text-xs font-semibold sm:text-[13px]", view === v.key ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}
          >
            {nw && SHORT[v.key] ? (
              <>
                <span className="sm:hidden">{SHORT[v.key]}</span>
                <span className="hidden sm:inline">{v.label}</span>
              </>
            ) : v.label.startsWith("tab.") ? t(v.label) : v.label}
          </button>
        ))}
      </div>

      {/* Открытая вкладка — единственный список; на ПК прокручивается внутри панели */}
      {/* Две колонки (матчапы | дуэты, сборки | ботинки) на ПК прокручиваются каждая сама по себе */}
      <div className={cn("min-w-0", fill && (view === "champs" || view === "build" ? "min-h-0 flex-1" : "scroll-thin -mr-1.5 min-h-0 flex-1 overflow-y-auto pr-1.5"))}>
        {hero.loading || map.loading ? (
          <p className="py-10 text-center text-sm text-txt-3">{t("common.loading")}</p>
        ) : !d || !map.data ? (
          <p className="py-10 text-center text-sm text-bad">{t("hero.loadErr")}</p>
        ) : (
          view === "champs" ? (
            <TwoCols
              left={{ title: "Против кого (матчапы)", short: "Против кого", rows: [...(rk?.matchups ?? [])].sort((a, b) => b.wr - a.wr).map((r) => champLine(r, map.data!, go)) }}
              right={{ title: "С кем (дуэты)", short: "С кем", rows: [...(d.partners ?? [])].filter((p) => (p.pr ?? 0) >= 1).sort((a, b) => b.wr - a.wr).map((r) => champLine(r, map.data!, go)) }}
              lang={lang}
              fill={fill}
            />
          ) : view === "build" ? (
            <TwoCols
              left={{
                title: "Сборки (3 предмета)",
                short: "3 предмета",
                rows: [...(rk?.core ?? [])].sort((a, b) => b.wr - a.wr).map((r) => ({
                  key: r.items.join("-"),
                  wr: r.wr,
                  pr: r.pr,
                  face: r.items.map((it, k) => <IdIcon key={k} kind="items" id={it} map={map.data!} size={34} go={go} />),
                  node: (
                    <span className="flex flex-wrap gap-1">
                      {r.items.map((it, k) => (
                        <IdIcon key={k} kind="items" id={it} map={map.data!} size={28} go={go} />
                      ))}
                    </span>
                  ),
                })),
              }}
              right={{
                title: "Ботинки",
                short: "Ботинки",
                rows: [...(rk?.boots ?? [])].sort((a, b) => b.wr - a.wr).map((r) => ({
                  key: r.item,
                  wr: r.wr,
                  pr: r.pr,
                  face: <IdIcon kind="items" id={r.item} map={map.data!} size={34} go={go} />,
                  name: nameOf(map.data!.items[r.item]),
                  node: (
                    <span className="flex min-w-0 items-center gap-1.5">
                      <IdIcon kind="items" id={r.item} map={map.data!} size={28} go={go} />
                      <span data-full="" className="hidden min-w-0 truncate text-xs sm:inline">{nameOf(map.data!.items[r.item])}</span>
                    </span>
                  ),
                })),
              }}
              lang={lang}
              fill={fill}
            />
          ) : (
            <TabBody key={view + rank + (roleObj?.role ?? "")} tab={view} rk={rk} hero={d} map={map.data} go={go} src={d.sources ?? {}} bare all />
          )
        )}
      </div>
    </section>
  );
}

// ── тестовый вариант: две колонки в одной вкладке ──
// face / name / open — для «Нового вида» на телефоне: иконка, имя целиком, нажатие по всей строке
type Line = { key: string; wr: number; pr: number; node: React.ReactNode; face?: React.ReactNode; name?: string; open?: () => void };
type Side2 = { title: string; short?: string; rows: Line[] };
function champLine(r: MatchupRow, map: TencentMap, go: (r: string) => void): Line {
  const h = map.heroes[r.heroId];
  return {
    key: r.heroId,
    wr: r.wr,
    pr: r.pr,
    face: <ChampAvatar id={h?.en ?? ""} size={36} />,
    name: nameOf(h, r.heroId),
    open: () => go(`hero-${r.heroId}`),
    node: (
      <button type="button" onClick={() => go(`hero-${r.heroId}`)} className="flex min-w-0 items-center gap-1.5 text-left">
        <ChampAvatar id={h?.en ?? ""} size={26} />
        <span className="min-w-0 truncate text-xs font-medium sm:text-sm">{nameOf(h, r.heroId)}</span>
      </button>
    ),
  };
}
function TwoCols({ left, right, lang, fill }: { left: Side2; right: Side2; lang: import("@/i18n").Lang; fill?: boolean }) {
  const nw = useNew();
  const phone = useMediaQuery("(max-width: 599px)");
  // Новый вид, телефон: обе колонки рядом, но имя целиком и цифры под ним (раньше имя сжималось до 1–3 букв)
  if (nw && phone)
    return (
      <div className="grid grid-cols-2 gap-2.5">
        <Duo {...left} lang={lang} />
        <Duo {...right} lang={lang} />
      </div>
    );
  return (
    <div className={cn("grid grid-cols-2 gap-3", fill && "h-full min-h-0")}>
      <Col {...left} lang={lang} fill={fill} />
      <Col {...right} lang={lang} fill={fill} />
    </div>
  );
}
// Новый вид, телефон: колонка карточки чемпа. Иконка → имя целиком → WR цветом и пик.
function Duo({ title, short, rows, lang }: Side2 & { lang: import("@/i18n").Lang }) {
  const [asc, setAsc] = useState(false);
  const list = asc ? [...rows].reverse() : rows;
  return (
    <div className="min-w-0">
      <button type="button" onClick={() => setAsc((v) => !v)} title="Win rate · pick rate" className="press nw-duo-head">
        <span className="min-w-0 truncate">{short ?? title}</span>
        <span>WR {asc ? "↑" : "↓"}</span>
      </button>
      {list.length === 0 ? (
        <p className="py-6 text-center text-xs text-txt-3">нет данных</p>
      ) : (
        list.map((r) => {
          const body = (
            <>
              <span className="nw-duo-face">{r.face}</span>
              <span className="min-w-0">
                {r.name && <span className="nw-duo-name">{r.name}</span>}
                <span className="nw-duo-num tnum">
                  <b className={wrTone(r.wr)}>{fix(r.wr, 2, lang)}%</b>
                  <span>{fix(r.pr, 2, lang)}%</span>
                </span>
              </span>
            </>
          );
          return r.open ? (
            <button key={r.key} type="button" onClick={r.open} className="press nw-duo">
              {body}
            </button>
          ) : (
            <div key={r.key} className="nw-duo" data-col={r.name ? undefined : ""}>
              {body}
            </div>
          );
        })
      )}
    </div>
  );
}
// Одна колонка «WR · пик» — как в главной таблице: шапка с наведением (скруглена сверху), полоса через все строки
// (скруглена снизу на последней), нажатие на шапку — сортировка ↓/↑.
function Col({ title, rows, lang, fill }: Side2 & { lang: import("@/i18n").Lang; fill?: boolean }) {
  const nw = useNew();
  const [asc, setAsc] = useState(false);
  const list = asc ? [...rows].reverse() : rows;
  return (
    // Шапка колонки стоит на месте (вне прокрутки, без своей подложки), прокручивается только список под ней
    <div className={cn("flex min-w-0 flex-col", fill && "min-h-0")}>
      <div className={cn("grid shrink-0 grid-cols-[1.1rem_minmax(0,1fr)_4.6rem] items-stretch gap-1.5 border-b border-line/50 px-1 text-xs text-txt-3")}>
        <span />
        <span className="truncate py-1.5">{title}</span>
        <button
          type="button"
          onClick={() => setAsc((v) => !v)}
          title="Win rate · pick rate"
          className="flex items-center justify-center gap-0.5 whitespace-nowrap rounded-t-md bg-txt/[0.06] px-1.5 py-1.5 font-semibold text-txt transition-colors hover:bg-txt/[0.1]"
        >
          {asc ? "↑" : "↓"} WR · пик
        </button>
      </div>
      {/* Полоса прокрутки скрыта (колёсико/палец работают): так столбец WR в шапке и в строках совпадает по ширине до пикселя */}
      <div className={cn("min-w-0", fill && "min-h-0 flex-1 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden")}>
      {list.length === 0 ? (
        <p className="py-6 text-center text-xs text-txt-3">нет данных</p>
      ) : (
        list.map((r, i) => (
          <div key={r.key} className="grid grid-cols-[1.1rem_minmax(0,1fr)_4.6rem] items-center gap-1.5 border-b border-line/40 px-1 py-1.5 transition-colors last:border-b-0 hover:bg-txt/[0.06] [&:last-child>[data-band]]:rounded-b-md">
            <span className={cn("tnum text-center text-xs font-bold", i < 3 ? "text-gold" : "text-txt-3")}>{i + 1}</span>
            {r.node}
            <span data-band="" className="-my-1.5 flex flex-col items-center justify-center self-stretch bg-txt/[0.06] px-1.5 py-1.5 leading-tight">
              <b className={cn("tnum text-xs sm:text-sm", nw && wrTone(r.wr))}>{nw ? fix(r.wr, 2, lang) + "%" : pct(r.wr, lang)}</b>
              <span className="tnum text-xs text-txt-3">{nw ? fix(r.pr, 2, lang) + "%" : pct(r.pr, lang)}</span>
            </span>
          </div>
        ))
      )}
      </div>
    </div>
  );
}
