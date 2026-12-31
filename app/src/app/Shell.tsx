// min: jS — каркас приложения: фон-арт, боковая rail, верхняя панель, роутинг по хэшу, слоты рекламы, нижняя навигация телефона.
//
// Хэш-маршруты:
//   #winrate (по умолчанию), #meta → replaceState в #winrate
//   #stats #coach #users #champions #items #runes #tiers #patch #calc #map #draft #drafts #sitemap #tournaments
//   #champion-<id>[:<tab>]   (tab "build" не пишется в хэш)
//   #item-<id>  #rune-<id>
//   #map:strata[?b=…] → replaceState в #coach[?b=…] (старые ссылки на страту); всё "map*" → раздел map
//   иное → заглушка «Профиль»
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils"; // min: E
import { Rail } from "@/nav/Rail"; // min: $6
import { DraftScreen } from "@/draft/DraftScreen";
import { MobileTabBar as PhoneNav } from "@/nav/MobileTabBar"; // min: eS
import { navVariantsRich as useCtlStyle, navVariantsCompact as useDensity } from "@/nav/navConfig"; // min: _9, $9
import { SiteMapPage as Sitemap } from "@/sitemap/SiteMapPage"; // min: ky
import { ScreenDraftsPage as DraftsPage } from "@/pages/ScreenDraftsPage"; // min: u9
import { ItemPage } from "@/pages/ItemPage"; // min: kx
import { RunePage } from "@/pages/RunePage"; // min: vx
import { HeroByKey } from "@/live/HeroByKey";
import { TierListsPage as TiersPage } from "@/pages/TierListsPage"; // min: sx
import { ItemsPage } from "@/pages/ItemsPage"; // min: fx
import { RunesPage } from "@/pages/RunesPage"; // min: yx
import { DamageCalculator as CalcPage } from "@/calc/DamageCalculator"; // min: H9
import { MapPage } from "@/pages/MapPage"; // min: d9
import { PatchPage } from "@/pages/PatchPage";
import { PageErrorBoundary } from "./PageErrorBoundary";
import { RiotNotice } from "@/components/RiotNotice";
import { LobbyScreen } from "@/lobby/LobbyScreen";
import { DraftHub } from "@/draft/DraftHub";
import { LOBBY_ROUTE, codeFromRoute } from "@/lobby/lobby";
import { ComparePage } from "@/live/ComparePage";
import { GoldPage } from "@/pages/GoldPage";
import { CompareHost } from "@/components/compare/CompareHost";
import { RailLabeled } from "@/nav/RailLabeled";
import { TopNav } from "@/nav/TopNav";
import { BackgroundArt } from "./BackgroundArt";
import { useLab } from "./lab";
import { AdSlot } from "./AdSlot";
import { useHashRoute } from "./useHashRoute";
import { isHidden } from "@/nav/hidden";
import { useMediaQuery, useRailMode } from "./useRailMode";
import { useFavs } from "./favorites";
import { useVariants } from "./variants";
import { SettingsPage } from "./SettingsPage";
import { ChampionsPage } from "./ChampionsPage";
import { StatsPage } from "./StatsPage";
import { WinRatePage } from "@/live/WinRatePage";
import { HeroPage } from "@/live/HeroPage";
import { CoachBoard } from "@/coach/CoachBoard";
import { PlayersPage } from "@/profile/PlayersPage";
import { ProfilePage } from "@/profile/ProfilePage";
import { CurvesGate } from "@/curves/CurvesGate";
import { OverlayGate } from "@/overlay/OverlayGate";
import { DraftPage } from "./DraftPage";
import { Placeholder } from "./Placeholder";

export function Shell() {
  const [route, go] = useHashRoute();
  const champ = route.startsWith("champion-") ? route.slice(9).split(":")[0] : null;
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

  const active0 =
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
            : route === "draft-ai" || route === "draft-cap"
              ? "draft"
              : route.startsWith("map:strata")
              ? "coach"
              : route.startsWith("map")
                ? "map"
                : route;
  // «map:…» и прочие подадреса скрытого раздела тоже ведут на «Винрейт»
  const active = isHidden(active0) ? "winrate" : active0;
  // Откуда пришли в драфт — туда и возвращает «Назад» (history.back в окне макета/встройке может не сработать)
  const beforeDraft = useRef("winrate");
  if (active !== "draft" && !route.startsWith("lobby")) beforeDraft.current = route;
  // #draft — выбор режима; #draft-ai — против ИИ; #draft-cap — драфт кэп (ИИ-помощник, пулы, тир-листы)
  const draftMode = route === "draft-ai" ? "ai" : route === "draft-cap" ? "cap" : null;

  const stagePage = active === "map" || active === "coach";
  const narrow = useMediaQuery("(max-aspect-ratio: 3/2)"); // планшет: на «Карте» и доске меню сворачивается до иконок, место отдаём карте
  const small = useMediaQuery("(max-width: 959px)"); // планшет: меню — узкий столбик с подписями под иконками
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

  // Лобби «игрок против игрока»: #lobby (главная лобби) и #lobby-<код> (комната по ссылке) — свой экран без меню, как драфт
  if (route === "lobby" || route.startsWith(LOBBY_ROUTE))
    return (
      <>
        <BackgroundArt champ={champ} />
        <div className="relative z-[1] flex min-h-dvh flex-col lg:h-dvh lg:overflow-hidden">
          <div className="min-h-0 flex-1">
            <PageErrorBoundary key="lobby">
              <LobbyScreen code={codeFromRoute(route)} onExit={() => go("draft")} />
            </PageErrorBoundary>
          </div>
          <RiotNotice className="mx-auto w-full max-w-[1600px] shrink-0 px-3 pb-2 text-xs leading-snug sm:px-5 [&>p:not(:first-child)]:hidden" />
        </div>
      </>
    );

  // Пульт стрима — своя страница без меню сайта: живёт в отдельной вкладке или в панели OBS
  if (active === "overlay")
    return (
      <>
        <BackgroundArt champ={null} />
        <main className="relative z-[1] mx-auto min-h-dvh w-full max-w-[1500px] px-3 pb-10 sm:px-5">
          <PageErrorBoundary key="overlay">
            <OverlayGate />
          </PageErrorBoundary>
          <RiotNotice newTab className="mt-6 text-xs leading-snug" />
        </main>
      </>
    );

  // Драфт — отдельная страница на весь экран: без меню сайта и нижних кнопок, только драфт и «Назад»
  if (active === "draft")
    return (
      <>
        <BackgroundArt champ={champ} />
        <div className="relative z-[1] flex min-h-dvh flex-col lg:h-dvh lg:overflow-hidden">
          <div className="min-h-0 flex-1">
            <PageErrorBoundary key="draft">
              {draftMode ? (
                <DraftScreen key={draftMode} mode={draftMode} onExit={() => go("draft")} />
              ) : (
                <DraftHub go={go} onExit={() => go(beforeDraft.current)} />
              )}
            </PageErrorBoundary>
          </div>
          {/* Пометка Riot «фан-проект» — на всех страницах; в драфте одной строкой внизу */}
          <RiotNotice className="mx-auto w-full max-w-[1600px] shrink-0 px-3 pb-2 text-xs leading-snug sm:px-5 [&>p:not(:first-child)]:hidden" />
        </div>
        <CompareHost />
      </>
    );

  return (
    <>
      <BackgroundArt champ={champ} />
      {topNav && <TopNav active={active} go={go} two={lab.nav === "two"} />}
      <div data-shell="" className="relative z-[1] mx-auto min-h-dvh w-full max-w-[1840px] sm:flex short:flex">
        {!topNav && (
          <aside className="sticky top-0 z-20 hidden h-svh shrink-0 py-3 pl-2 pr-3 sm:block short:block short:p-2">
            {labRail ? (
              <RailLabeled
                active={active}
                onSelect={(r) => go(r)}
                collapsed={lab.railOpen === "closed" || (stagePage && narrow)}
                onToggle={() => lab.setRailOpen(lab.railOpen === "closed" ? "open" : "closed")}
                small={small}
              />
            ) : (
              <Rail active={active} onSelect={(r) => go(r)} mode={railMode} />
            )}
          </aside>
        )}
        <div className="min-w-0 flex-1">
          <div className="w-full">
            <div
              data-page=""
              className={cn(
                "px-4 pb-28 pt-2 sm:px-6 sm:pb-10 sm:pl-3 short:pb-10",
                v.ads === "sticky" && "pb-44",
                stagePage && "!p-0", // «Карта» и «Коуч карта» занимают весь экран
                v.ads === "side" && "xl:grid xl:grid-cols-[minmax(0,1fr)_300px] xl:gap-6",
              )}
            >
              <main className="flex min-w-0 flex-col gap-6">
                {v.ads === "top" && <AdSlot kind="top" />}
                <PageErrorBoundary key={active}>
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
                  <HeroByKey key={champ} keyName={champ} go={go} />
                ) : active === "champions" ? (
                  <ChampionsPage />
                ) : active === "winrate" ? (
                  <WinRatePage go={go} />
                ) : active === "stats" ? (
                  <StatsPage kind="stats" favs={favs} />
                ) : active === "coach" ? (
                  <CoachBoard />
                ) : active === "users" ? (
                  <PlayersPage go={go} />
                ) : active === "curves" ? (
                  <CurvesGate />

                ) : active === "profile" ? (
                  <ProfilePage go={go} />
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
                  <PatchPage go={go} />
                ) : active === "diff" ? (
                  <ComparePage />
                ) : active === "gold" ? (
                  <GoldPage go={go} />
                ) : active === "settings" ? (
                  <SettingsPage />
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
                </PageErrorBoundary>
                {/* Подвал: пометка Riot «фан-проект» — на всех страницах */}
                <RiotNotice className="border-t border-line/50 pt-3" />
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
