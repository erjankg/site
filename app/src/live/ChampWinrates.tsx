// Винрейт выбранного чемпиона на главной «Винрейт»: вкладки по виду (матчапы, дуэты, предметы, ботинки, руны, заклинания)
// + свой переключатель рангов. Открыта всегда ОДНА вкладка; её список прокручивается целиком (на ПК — внутри панели).
// Другой вид — только сменой вкладки, никаких лент «всё друг под другом».
import { useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import { ChampAvatar } from "@/components/ChampAvatar";
import { RoleIcon } from "@/components/RoleIcon";
import { RankIcon } from "@/components/RankIcon";
import { legQClass, textOnlyRank } from "@/components/rankOption";
import type { RankKey } from "@/data/tierStats";
import { t, pct, useLang } from "@/i18n";
import { useHero, useMap } from "./hooks";
import { LANE_ROLE, RANKS } from "./resolve";
import { TabBody, type Tab } from "./HeroPage";
import type { IndexChampion, TRank, TRole } from "./types";

const VIEWS: { key: Tab; label: string }[] = [
  { key: "matchups", label: "tab.matchups" },
  { key: "partners", label: "tab.partners" },
  { key: "core", label: "tab.items" },
  { key: "boots", label: "tab.boots" },
  { key: "runes", label: "tab.runes" },
  { key: "spells", label: "tab.spells" },
];
const RANK_TKEY: Record<TRank, string> = { diamond_plus: "diamond", master_plus: "master", challenger: "challenger", apex: "apex", all: "all" };

export function ChampWinrates({
  heroId,
  c,
  place,
  lane,
  rank: pageRank,
  go,
  fill,
}: {
  heroId: string;
  c?: IndexChampion;
  place?: number;
  lane: TRole;
  rank: TRank;
  go: (r: string) => void;
  /** ПК: панель на всю высоту, прокрутка только внутри открытой вкладки */
  fill?: boolean;
}) {
  const lang = useLang();
  const hero = useHero(heroId);
  const map = useMap();
  const [view, setView] = useState<Tab>("matchups");
  const [rank, setRank] = useState<TRank>(pageRank);
  const [laneSel, setLaneSel] = useState<TRole>(lane);
  // Сменили ранг/линию в таблице или выбрали другого чемпа — панель подстраивается под таблицу
  useEffect(() => setRank(pageRank), [pageRank, heroId]);
  useEffect(() => setLaneSel(lane), [lane, heroId]);

  const d = hero.data;
  const roles = d?.roles ?? [];
  const roleObj = roles.find((r) => r.role === laneSel) ?? roles[0];
  const rk = roleObj?.ranks[rank];
  const name = (lang === "ru" ? c?.nameRU : c?.nameEN) || c?.nameEN || d?.nameEN || heroId;
  const shown = rk && !rk.notInRating;

  return (
    <section aria-label={name} className={cn("surface flex min-w-0 flex-col gap-2.5 rounded-xl p-3", fill && "h-full min-h-0")}>
      {/* Шапка: чемп, место, WR/Пик/Бан, ссылка на полную страницу */}
      <header className="flex items-center gap-2.5">
        <ChampAvatar id={c?.nameEN ?? d?.nameEN ?? ""} size={44} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-display text-lg font-extrabold leading-tight">{name}</h2>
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
        </div>
        <button type="button" onClick={() => go(`hero-${heroId}`)} title="Открыть страницу чемпиона" className="press glass-ctl flex h-9 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold text-txt-2">
          <span className="hidden sm:inline">Страница</span>
          <ExternalLink className="size-3.5" />
        </button>
      </header>

      {/* Вид винрейта — одна вкладка открыта. 6 кнопок: телефон/узкая панель 3×2, широкая — в ряд */}
      <div role="tablist" aria-label="Вид винрейта" className="grid shrink-0 grid-cols-3 gap-1 sm:grid-cols-6">
        {VIEWS.map((v) => (
          <button
            key={v.key}
            type="button"
            role="tab"
            aria-selected={view === v.key}
            onClick={() => setView(v.key)}
            className={cn("press h-9 min-w-0 truncate rounded-md px-1.5 text-xs font-semibold sm:text-[13px]", view === v.key ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}
          >
            {t(v.label)}
          </button>
        ))}
      </div>

      {/* Ранги (как на странице чемпа) + линия, если чемп играется на нескольких */}
      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
        {roles.length > 1 && (
          <div className="flex gap-1" role="group" aria-label="Линия">
            {roles.map((r) => (
              <button
                key={r.role}
                type="button"
                aria-pressed={roleObj?.role === r.role}
                title={t("role." + LANE_ROLE[r.role])}
                onClick={() => setLaneSel(r.role)}
                className={cn("press grid size-9 place-items-center rounded-md", roleObj?.role === r.role ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}
              >
                <RoleIcon role={LANE_ROLE[r.role]} className="size-4" />
              </button>
            ))}
          </div>
        )}
        <div className="flex min-w-0 flex-1 gap-1" role="group" aria-label="Ранг">
          {RANKS.map((r) => {
            const on = rank === r.key;
            const has = !!roleObj?.ranks[r.key];
            return (
              <button
                key={r.key}
                type="button"
                aria-pressed={on}
                disabled={!has}
                title={t("rank." + RANK_TKEY[r.key])}
                aria-label={t("rank." + RANK_TKEY[r.key])}
                onClick={() => setRank(r.key)}
                className={cn("press flex h-9 min-w-0 flex-1 items-center justify-center rounded-md px-1 text-xs font-semibold disabled:opacity-30", on ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}
              >
                {textOnlyRank(r.key) ? <span className={legQClass(r.key, on)}>{t("rank." + RANK_TKEY[r.key])}</span> : <RankIcon rank={r.key as RankKey} size={18} />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Открытая вкладка — единственный список; на ПК прокручивается внутри панели */}
      <div className={cn("min-w-0", fill && "scroll-thin -mr-1.5 min-h-0 flex-1 overflow-y-auto pr-1.5")}>
        {hero.loading || map.loading ? (
          <p className="py-10 text-center text-sm text-txt-3">{t("common.loading")}</p>
        ) : !d || !map.data ? (
          <p className="py-10 text-center text-sm text-bad">{t("hero.loadErr")}</p>
        ) : (
          <TabBody key={view + rank + (roleObj?.role ?? "")} tab={view} rk={rk} hero={d} map={map.data} go={go} src={d.sources ?? {}} bare all />
        )}
      </div>
    </section>
  );
}
