// min: jS — каркас приложения: фон-арт, боковая rail, верхняя панель, роутинг по хэшу, слоты рекламы, нижняя навигация телефона.
//
// Хэш-маршруты:
//   #winrate (по умолчанию), #meta → replaceState в #winrate
//   #stats #coach #users #champions #items #runes #tiers #patch #calc #map #draft #drafts #sitemap #tournaments
//   #champion-<id>[:<tab>]   (tab "build" не пишется в хэш)
//   #item-<id>  #rune-<id>
//   #map:strata[?b=…] → replaceState в #coach[?b=…] (старые ссылки на страту); всё "map*" → раздел map
//   иное → заглушка «Профиль»
import { useEffect } from "react";
import { cn } from "@/lib/utils"; // min: E
import { Rail } from "@/nav/Rail"; // min: $6
import { MobileTabBar as PhoneNav } from "@/nav/MobileTabBar"; // min: eS
import { navVariantsRich as useCtlStyle, navVariantsCompact as useDensity } from "@/nav/navConfig"; // min: _9, $9
import { SiteMapPage as Sitemap } from "@/sitemap/SiteMapPage"; // min: ky
import { ScreenDraftsPage as DraftsPage } from "@/pages/ScreenDraftsPage"; // min: u9
import { ItemPage } from "@/pages/ItemPage"; // min: kx
import { RunePage } from "@/pages/RunePage"; // min: vx
import { ChampionPage } from "@/champion/ChampionPage"; // min: jx
import { TierListsPage as TiersPage } from "@/pages/TierListsPage"; // min: sx
import { ItemsPage } from "@/pages/ItemsPage"; // min: fx
import { RunesPage } from "@/pages/RunesPage"; // min: yx
import { DamageCalculator as CalcPage } from "@/calc/DamageCalculator"; // min: H9
import { MapPage } from "@/pages/MapPage"; // min: d9
import { PatchPage } from "@/pages/PatchPage"; // min: f9
import { DiffPage } from "@/pages/DiffPage";
import { GoldPage } from "@/pages/GoldPage";
import { CompareHost } from "@/components/compare/CompareHost";
import { RailLabeled } from "@/nav/RailLabeled";
import { TopNav } from "@/nav/TopNav";
import { BackgroundArt } from "./BackgroundArt";
import { DesignStrip, useLab } from "./lab";
import { TopBar } from "./TopBar";
import { AdSlot } from "./AdSlot";
import { useHashRoute } from "./useHashRoute";
import { useRailMode } from "./useRailMode";
import { useFavs, toggleFav } from "./favorites";
import { useVariants } from "./variants";
import { ChampionsPage } from "./ChampionsPage";
import { StatsPage } from "./StatsPage";
import { WinRatePage } from "@/live/WinRatePage";
import { HeroPage } from "@/live/HeroPage";
import { CoachLobby } from "./CoachLobby";
import { UsersPage } from "./UsersPage";
import { DraftPage } from "./DraftPage";
import { Placeholder } from "./Placeholder";

export function Shell() {
  const [route, go] = useHashRoute();
  const [champ, champTab] = route.startsWith("champion-") ? route.slice(9).split(":") : [null, undefined];
  const favs = useFavs();
  const itemId = route.startsWith("item-") ? route.slice(5) : null;
  const runeId = route.startsWith("rune-") ? route.slice(5) : null;
  const heroId = route.startsWith("hero-") ? route.slice(5) : null;

  useEffect(() => {
    route === "map:strata" &&
      history.replaceState(
        history.state,
        "",
        "#coach" + location.hash.slice(location.hash.indexOf("?") >= 0 ? location.hash.indexOf("?") : location.hash.length),
      );
  }, [route]);
  // Прямо в рендере (как в сборке): старый #meta → #winrate
  route === "meta" && history.replaceState(history.state, "", "#winrate");

  const active =
    route === "meta"
      ? "winrate"
      : heroId
        ? "winrate"
        : champ
        ? "champions"
        : itemId
          ? "items"
          : runeId
            ? "runes"
            : route.startsWith("map:strata")
              ? "coach"
              : route.startsWith("map")
                ? "map"
                : route;

  const railMode = useRailMode();
  const lab = useLab();
  const topNav = lab.desktop && (lab.nav === "top" || lab.nav === "two");
  const labRail = lab.desktop && lab.nav === "rail";
  const [ctl] = useCtlStyle();
  useEffect(() => {
    document.documentElement.setAttribute("data-ctl", ctl);
  }, [ctl]);
  const [density] = useDensity();
  useEffect(() => {
    document.documentElement.setAttribute("data-density", density);
  }, [density]);
  const v = useVariants();
  useEffect(() => {
    document.documentElement.toggleAttribute("data-art", v.bg === "splash");
  }, [v.bg]);

  return (
    <>
      <BackgroundArt champ={champ} />
      {lab.desktop && lab.visible && <DesignStrip lab={lab} />}
      {topNav && <TopNav active={active} go={go} two={lab.nav === "two"} />}
      <div data-shell="" className="relative z-[1] mx-auto min-h-dvh w-full max-w-[1840px] sm:flex short:flex">
        <div
          aria-hidden="true"
          className="top-veil pointer-events-none fixed inset-x-0 top-0 z-[15] hidden h-[80px] sm:block short:hidden"
        />
        {!topNav && (
          <aside className="sticky top-0 z-20 hidden h-svh shrink-0 py-3 pl-2 pr-3 sm:block short:block short:p-2">
            {labRail ? (
              <RailLabeled
                active={active}
                onSelect={(r) => go(r)}
                collapsed={lab.railOpen === "closed"}
                onToggle={() => lab.setRailOpen(lab.railOpen === "closed" ? "open" : "closed")}
              />
            ) : (
              <Rail active={active} onSelect={(r) => go(r)} mode={railMode} />
            )}
          </aside>
        )}
        <div className="min-w-0 flex-1">
          <div className="w-full">
            {!topNav && <TopBar go={go} />}
            <div
              data-page=""
              className={cn(
                "px-4 pb-28 pt-2 sm:px-6 sm:pb-10 sm:pl-3 short:pb-10",
                v.ads === "sticky" && "pb-44",
                v.ads === "side" && "xl:grid xl:grid-cols-[minmax(0,1fr)_300px] xl:gap-6",
              )}
            >
              <main className="flex min-w-0 flex-col gap-6">
                {v.ads === "top" && <AdSlot kind="top" />}
                {active === "sitemap" ? (
                  <Sitemap go={go} />
                ) : active === "drafts" ? (
                  <DraftsPage />
                ) : itemId ? (
                  <ItemPage key={itemId} id={itemId} go={go} />
                ) : runeId ? (
                  <RunePage key={runeId} id={runeId} go={go} />
                ) : heroId ? (
                  <HeroPage key={heroId} id={heroId} go={go} />
                ) : champ ? (
                  <ChampionPage
                    key={champ}
                    id={champ}
                    tab={champTab}
                    onTab={(t: string) => {
                      history.replaceState(history.state, "", `#champion-${champ}${t === "build" ? "" : ":" + t}`);
                      window.dispatchEvent(new HashChangeEvent("hashchange"));
                    }}
                    onBack={() => go("champions")}
                    go={go}
                    fav={favs.includes(champ)}
                    onFav={() => toggleFav(champ)}
                  />
                ) : active === "champions" ? (
                  <ChampionsPage />
                ) : active === "winrate" ? (
                  <WinRatePage go={go} />
                ) : active === "stats" ? (
                  <StatsPage kind="stats" favs={favs} />
                ) : active === "coach" ? (
                  <CoachLobby />
                ) : active === "users" ? (
                  <UsersPage go={go} />
                ) : active === "tiers" ? (
                  <TiersPage go={go} />
                ) : active === "items" ? (
                  <ItemsPage go={go} />
                ) : active === "runes" ? (
                  <RunesPage go={go} />
                ) : active === "calc" ? (
                  <CalcPage />
                ) : active === "draft" ? (
                  <DraftPage />
                ) : active === "map" ? (
                  <MapPage />
                ) : active === "patch" ? (
                  <PatchPage favs={favs} />
                ) : active === "diff" ? (
                  <DiffPage />
                ) : active === "gold" ? (
                  <GoldPage go={go} />
                ) : active === "tournaments" ? (
                  <Placeholder
                    title="Турниры"
                    text="Сетки SE/DE/GSL. Телефон: один раунд на экран + переключатель раундов, сетка листается страницей. ≥840: 2–3 раунда с линиями. ≥1200: вся сетка. Движок — твой cybersport.js."
                  />
                ) : (
                  <Placeholder
                    title="Профиль"
                    text="Вход через Google, главная роль, макс. ранг, соцсети, избранные чемпы, мои тир-листы и серии драфта."
                  />
                )}
              </main>
              {v.ads === "side" && (
                <aside className="hidden xl:block">
                  <div className="sticky top-[var(--sticky-top)]">
                    <AdSlot kind="side" />
                  </div>
                </aside>
              )}
            </div>
          </div>
        </div>
        {v.ads === "sticky" && (
          <div className="fixed inset-x-0 bottom-[calc(69px+env(safe-area-inset-bottom))] z-30 flex justify-center bg-bg/0 px-4 py-2 sm:hidden">
            <AdSlot kind="sticky" className="w-[320px] bg-[rgb(20_22_26)]" />
          </div>
        )}
        <PhoneNav active={active} go={go} />
        <CompareHost />
      </div>
    </>
  );
}
