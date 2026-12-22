// Винрейт выбранного чемпиона на главной «Винрейт»: вкладки по виду (матчапы, дуэты, предметы, ботинки, руны, заклинания)
// Линия и ранг — те же фильтры, что у таблицы (общие, стоят на одном месте). Открыта всегда ОДНА вкладка; её список прокручивается целиком (на ПК — внутри панели).
// Другой вид — только сменой вкладки, никаких лент «всё друг под другом».
import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import { ChampAvatar } from "@/components/ChampAvatar";
import { t, pct, useLang } from "@/i18n";
import { useHero, useMap } from "./hooks";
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
  // Линия и ранг — общие с таблицей: одни фильтры на одном месте для обоих видов
  const rank = pageRank;

  const d = hero.data;
  const roles = d?.roles ?? [];
  const roleObj = roles.find((r) => r.role === lane) ?? roles[0];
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
