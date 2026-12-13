// Реестр «моих улучшений» (Claude). Каждый элемент в UI помечен зелёным значком <MineBadge n={N} />
// (класс `wr-mine`, data-mine="N"). Значки скрываются тумблером «Значки Claude» в Дизайн-полосе.
// Чтобы откатить улучшение — см. поле `revert`.
export interface MineEntry {
  n: number;
  title: string;
  where: string;
  revert: string;
}

export const MINE: MineEntry[] = [
  {
    n: 1,
    title: "Верхняя навигация ПК (полоса / две строки) + рельс с подписями",
    where: "src/nav/TopNav.tsx, src/nav/RailLabeled.tsx; подключено в src/app/Shell.tsx; стили в src/lab.css",
    revert:
      "В Дизайн-полосе: «Навигация ПК» → «Рельс с подписями» (или в Shell.tsx вернуть <Rail mode={railMode}/> + <TopBar/> без условий). Полностью: удалить TopNav.tsx, RailLabeled.tsx и ветки nav в Shell.tsx.",
  },
  {
    n: 2,
    title: "Подчёркнутые вкладки страницы (ПК)",
    where: "атрибут data-tabs-var на tablist в ChampionPage.tsx, TabBar.tsx, SegmentedControl.tsx (проп tabs); стили [data-tabs-var] в src/lab.css",
    revert:
      "В Дизайн-полосе: «Вкладки страницы» → «Сегменты». Полностью: убрать data-tabs-var / проп tabs и блок «UNDERLINED TABS» из src/lab.css.",
  },
  {
    n: 3,
    title: "Переключатель ширины контента (1200 / 1440 / во всю ширину)",
    where: "src/app/Shell.tsx (атрибуты data-wr-width, data-shell), переменная --content-max в src/lab.css",
    revert: "В Дизайн-полосе: «Ширина контента» → «Во всю ширину». Полностью: убрать data-shell и блок «CONTENT WIDTH» из src/lab.css.",
  },
  {
    n: 4,
    title: "Дизайн-полоса (сама полоса настроек)",
    where: "src/app/lab.tsx (DesignStrip), подключена в src/app/Shell.tsx; стили .wr-strip в src/lab.css",
    revert:
      "Скрыть: localStorage wr-lab=0 (показать снова: ?lab в хэше, напр. #winrate?lab). Полностью: убрать <DesignStrip/> из Shell.tsx и удалить src/app/lab.tsx.",
  },
  {
    n: 5,
    title: "«Ещё» на телефоне: во весь экран над таб-баром, карточки с пояснениями, анимация выезда",
    where: "src/nav/MoreFull.tsx, src/nav/MobileTabBar.tsx; стили «Ещё» в src/lab.css",
    revert: "Вернуть лист: в MobileTabBar.tsx вместо <MoreFull/> снова блок с <MoreSheet/> внутри <nav> (MoreSheet.tsx сохранён).",
  },
  {
    n: 6,
    title: "Страница «До / после»: сравнение любых двух патчей для чемпионов, предметов, рун и системы",
    where: "src/pages/DiffPage.tsx, src/lib/patchHistory.ts; маршрут #diff в Shell.tsx; пункт в sections.ts и navConfig.ts",
    revert: "Убрать ветку active === \"diff\" в Shell.tsx и пункты diff в sections.ts / navConfig.ts / MoreFull.tsx; удалить DiffPage.tsx и patchHistory.ts.",
  },
];
