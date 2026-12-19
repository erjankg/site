// Карточка выбранного чемпиона справа от таблицы винрейтов (только ПК, lg+).
// Данные: строка рейтинга (ratings.json) + файл чемпиона (hero-tech) для выбранной линии и ранга.
import { ChampAvatar } from "@/components/ChampAvatar";
import { GameIcon } from "@/components/GameIcon";
import { TierBadge } from "@/components/TierBadge";
import { cn } from "@/lib/utils";
import { t, pct, type Lang } from "@/i18n";
import { useHero, useMap } from "./hooks";
import { CHAMP_RENDERS } from "@/data/champRenders";
import { LANE_ROLE, nameOf, iconOf } from "./resolve";
import type { IndexChampion, MatchupRow, RatingRow, TencentMap, TRank, TRole } from "./types";

export function ChampCard({
  x,
  c,
  place,
  lane,
  rank,
  go,
  lang,
}: {
  x: RatingRow;
  c?: IndexChampion;
  place: number;
  lane: TRole;
  rank: TRank;
  go: (r: string) => void;
  lang: Lang;
}) {
  const hero = useHero(x.heroId);
  const map = useMap();
  const name = (lang === "ru" ? c?.nameRU : c?.nameEN) || c?.nameEN || x.heroId;
  const roles = (c?.roles ?? []).map((r) => t("role." + LANE_ROLE[r], lang)).join(" · ");
  const rk = hero.data?.roles.find((r) => r.role === lane)?.ranks[rank];
  const mu = (rk?.matchups ?? []).filter((m) => m.wr != null);
  const best = [...mu].sort((a, b) => b.wr - a.wr).slice(0, 5);
  const worst = [...mu].sort((a, b) => a.wr - b.wr).slice(0, 5);
  const builds = [...(rk?.core ?? [])].sort((a, b) => b.pr - a.pr).slice(0, 2);
  const boots = [...(rk?.boots ?? [])].sort((a, b) => b.pr - a.pr)[0];

  const render = c?.nameEN ? CHAMP_RENDERS[c.nameEN] : undefined;
  return (
    <div className="surface flex flex-col gap-4 rounded-xl p-4">
      <div className="flex items-center gap-3">
        {render ? (
          <video
            key={render}
            src={render}
            autoPlay
            muted
            loop
            playsInline
            className="h-[96px] w-[56px] shrink-0 rounded-md object-cover object-top"
          />
        ) : (
          <ChampAvatar id={c?.nameEN ?? ""} size={56} />
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-lg font-bold">{name}</p>
          {roles && <p className="truncate text-xs text-txt-3">{roles}</p>}
        </div>
        {x.tier && <TierBadge tier={x.tier} />}
      </div>

      <div className="grid grid-cols-4 gap-1.5">
        <Stat label="WR" value={pct(x.wr, lang)} accent />
        <Stat label="PR" value={pct(x.pr, lang)} />
        <Stat label="BR" value={pct(x.br, lang)} />
        <Stat label={t("card.place", lang)} value={`#${place}`} />
      </div>

      {hero.loading || map.loading ? (
        <p className="py-6 text-center text-sm text-txt-3">{t("hero.loading", lang)}</p>
      ) : hero.error || !map.data ? (
        <p className="py-6 text-center text-sm text-bad">{t("hero.loadErr", lang)}</p>
      ) : !rk ? (
        <p className="py-6 text-center text-sm text-txt-3">{t("card.noData", lang)}</p>
      ) : (
        // Правило отступов: цифры стоят рядом с иконками. Если карточка широкая — делим на 2 колонки,
        // а не растягиваем строки на всю ширину.
        // Сборки сверху; ниже две колонки рядом: «лучше всего против» и «хуже всего против», по топ-5 (на любой ширине карточки).
        <div className="@container">
        <div className="grid gap-4">
          <div className="min-w-0 max-w-sm">
          {builds.length > 0 && (
            <Block title={t("card.builds", lang)}>
              {builds.map((b, i) => (
                <div key={i} className="flex items-center gap-2 py-1">
                  <span className="flex min-w-0 flex-1 items-center gap-1.5">
                    {b.items.map((id, k) => (
                      <Icon key={k} kind="items" id={id} map={map.data!} />
                    ))}
                  </span>
                  <WrPr wr={b.wr} pr={b.pr} lang={lang} />
                </div>
              ))}
              {boots && (
                <div className="flex items-center gap-2 border-t border-line/50 py-1">
                  <span className="flex min-w-0 flex-1 items-center gap-2">
                    <Icon kind="items" id={boots.item} map={map.data} />
                    <span className="text-xs text-txt-3">{t("card.boots", lang)}</span>
                  </span>
                  <WrPr wr={boots.wr} pr={boots.pr} lang={lang} />
                </div>
              )}
            </Block>
          )}
          </div>
          <div className="grid min-w-0 grid-cols-2 gap-3">
          {best.length > 0 && (
            <Block title={t("card.best", lang)} className="min-w-0">
              {best.map((m) => (
                <Opp key={m.heroId} m={m} map={map.data!} go={go} lang={lang} />
              ))}
            </Block>
          )}
          {worst.length > 0 && (
            <Block title={t("card.worst", lang)} className="min-w-0 col-start-2">
              {worst.map((m) => (
                <Opp key={m.heroId} m={m} map={map.data!} go={go} lang={lang} />
              ))}
            </Block>
          )}
          </div>
        </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => go(`hero-${x.heroId}`)}
        className="press h-10 rounded-md bg-txt text-sm font-semibold text-txt-inv"
      >
        {t("card.open", lang)} →
      </button>
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="glass-inset rounded-md px-2 py-1.5 text-center">
      <p className="text-[10px] font-semibold uppercase text-txt-3">{label}</p>
      <p className={cn("tnum text-sm font-bold", accent && "text-good")}>{value}</p>
    </div>
  );
}

function Block({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <p className="caps mb-1 text-[10px] text-txt-3">{title}</p>
      {children}
    </div>
  );
}

function WrPr({ wr, pr, lang }: { wr: number; pr: number; lang: Lang }) {
  return (
    <span className="shrink-0 text-right leading-tight">
      <span className={cn("tnum block text-sm font-bold", wr >= 50 ? "text-good" : "text-bad")}>{pct(wr, lang)}</span>
      <span className="tnum block text-[10px] text-txt-3">
        {t("card.pick", lang)} {pct(pr, lang)}
      </span>
    </span>
  );
}

function Icon({ kind, id, map }: { kind: "items"; id: string; map: TencentMap }) {
  const e = map.items[id];
  return (
    <span className="shrink-0" title={nameOf(e)}>
      <GameIcon kind={kind} name={e?.en ?? ""} size={30} fallbackSrc={iconOf(e)} />
    </span>
  );
}

function Opp({ m, map, go, lang }: { m: MatchupRow; map: TencentMap; go: (r: string) => void; lang: Lang }) {
  const h = map.heroes[m.heroId];
  const nm = (lang === "ru" ? h?.ru : h?.en) || nameOf(h, m.heroId);
  return (
    <button
      type="button"
      onClick={() => go(`hero-${m.heroId}`)}
      title={nm}
      className="flex w-full min-w-0 max-w-[14rem] items-center gap-1.5 rounded-md px-1 py-1 text-left hover:bg-txt/[0.06]"
    >
      <ChampAvatar id={h?.en ?? ""} size={26} />
      <span className="min-w-0 flex-1 truncate text-[13px]">{nm}</span>
      <WrPr wr={m.wr} pr={m.pr} lang={lang} />
    </button>
  );
}
