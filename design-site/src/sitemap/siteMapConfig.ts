// "Карта сайта" (site map) page content: per-section plan cards. Bundle lines 1451–1455.
// min: by (cards), s0 (section labels), wy (status labels)
import { SECTIONS } from "@/nav/sections"; // min: Sd

export type SiteMapStatus = "done" | "mock" | "todo";

export interface SiteMapCard {
  key: string;
  what: string;
  inside: string[];
  data: string;
  phone: string;
  pc: string;
  links: string[];
  status: SiteMapStatus;
}

// min: by
export const SITE_MAP_CARDS: SiteMapCard[] = [
  {
    key: "champions",
    what: "Все чемпы: три вида одного списка.",
    inside: ["Винрейт — по рангам и ролям ✓", "Статы — база + рост, ползунок уровня ✓", "Сетка — все портреты"],
    data: "wr-stats.json, base-stats.json",
    phone: "таблица 3 колонки (чемп · тир · WR), шапка липнет",
    pc: "все колонки, сортировка по клику на заголовок",
    links: ["champion"],
    status: "done",
  },
  {
    key: "champion",
    what: "Страница одного чемпа. Своя ссылка /champion/ahri — её находит Гугл.",
    inside: [
      "Шапка: тир, WR, пик, бан, тренд · переключатель роли и ранга · ☆ избранное ✓",
      "Сборка ✓ — предметы, руны, заклинания, порядок прокачки",
      "Умения ✓ — формулы с ползунками ранга и силы",
      "Статы ✓ — по уровню, сравнение со средним по роли",
      "Контры — данные в работе · Гайды, Патчи — впереди",
      "Фон — сплэш этого чемпа ✓",
    ],
    data: "wr-stats, base-stats, champion-abilities, guides, counters, qualities, tags",
    phone: "вкладки в 2 ряда, правая колонка уходит вниз",
    pc: "вкладки + правая колонка (инструменты, WR по рангам)",
    links: ["calc", "draft", "items", "runes", "patch"],
    status: "done",
  },
  {
    key: "tiers",
    what: "Тир-листы.",
    inside: [
      "Мета-тир: роль + ранг ✓",
      "Свой тир-лист: перетаскивание / тап → шторка, сохранение, «Поделиться» ссылкой ✓",
      "Тир предметов и рун по частоте в сборках ✓",
      "Картинка тир-листа для сторис — позже",
    ],
    data: "wr-stats, guides; свой — в браузере (потом в профиле)",
    phone: "свой тир: тап по чемпу → шторка «в тир S/A/B»",
    pc: "перетаскивание мышкой",
    links: ["champion", "items", "runes"],
    status: "done",
  },
  {
    key: "items",
    what: "Магазин предметов как в игре.",
    inside: [
      "213 предметов с иконками и официальными названиями ✓",
      "Категории + поиск RU/EN ✓",
      "Страница предмета: статы, активка цветными терминами, у кого в сборке, похожие ✓",
      "Цифры для остальных ~180 — из админки",
    ],
    data: "icons/manifest, glossary, calc-data, guides",
    phone: "сетка 4–5 в ряд, категории 4×2",
    pc: "наведение → подсказка, клик → страница предмета",
    links: ["calc", "champion"],
    status: "done",
  },
  {
    key: "runes",
    what: "Руны как экран рун в игре.",
    inside: ["55 рун по 4 веткам, ключевые сверху ✓", "Страница руны: у каких чемпов в сборке ✓", "Описания — из админки"],
    data: "icons/manifest, glossary, guides",
    phone: "ветки друг под другом",
    pc: "ветки колонками (4 на 1600+)",
    links: ["champion"],
    status: "done",
  },
  {
    key: "calc",
    what: "Калькулятор урона — твой calc-app.",
    inside: [
      "Урон · Сборка · Сравнение · Авто-атаки · Арена",
      "Броня/пробитие, усиление и снижение урона, хил, крит, он-хит",
    ],
    data: "base-stats, abilities, items, wr-formulas.md",
    phone: "«Мой чемп» и «Цель» сворачиваются, итог прилип снизу, выбор предмета — шторка",
    pc: "3 колонки: я · результат · цель",
    links: ["champion", "items"],
    status: "mock",
  },
  {
    key: "draft",
    what: "Драфт — полный экран.",
    inside: ["Соло + ИИ-подсказки", "Серии и лобби: Bo1–Bo7, фирлес, таймер, чат лобби", "Мини-игра"],
    data: "drafter-champions, draft-ai, Firestore лобби",
    phone: "сверху 2 полосы по 5, снизу сетка чемпов",
    pc: "3 колонки: синие · сетка · красные",
    links: ["champion"],
    status: "mock",
  },
  {
    key: "map",
    what: "Карта — то, чего нет у других.",
    inside: [
      "Экономика леса: 14 объектов, минута, таймеры, золото",
      "Страта: тактическая доска, поделиться",
      "Мап-коучинг (твой)",
    ],
    data: "jungle-economy.json, strata-board.js",
    phone: "карта на весь экран, панель снизу сворачивается",
    pc: "карта + боковая панель",
    links: ["champion"],
    status: "mock",
  },
  {
    key: "patch",
    what: "Патч — одна лента вместо «Патч» + «Изменения».",
    inside: ["Бафы/нерфы по патчам", "Фильтр: чемп, роль, предмет"],
    data: "Firestore patchnotes",
    phone: "лента, оглавление шторкой",
    pc: "лента + липкое оглавление сбоку",
    links: ["champion", "items"],
    status: "todo",
  },
  {
    key: "tournaments",
    what: "Турниры.",
    inside: ["Сетки SE / DE / GSL", "Прогнозы (Sovereign Cup III)", "Команды и составы"],
    data: "cybersport.js, tournament/*.json, Firestore",
    phone: "один раунд на экран + переключатель раундов",
    pc: "вся сетка с линиями",
    links: [],
    status: "todo",
  },
  {
    key: "profile",
    what: "Профиль и Настройки.",
    inside: [
      "Вход Google, роль, ранг, соцсети",
      "Избранные чемпы, мои тир-листы и серии",
      "Настройки: язык RU/EN, вид, плотность, установить приложение",
    ],
    data: "Firestore users",
    phone: "страница",
    pc: "страница",
    links: ["tiers", "draft"],
    status: "todo",
  },
];

// min: s0
export const SITE_MAP_LABEL: Record<string, string> = {
  ...Object.fromEntries(SECTIONS.map((s) => [s.key, s.label])),
  champion: "Страница чемпа",
  profile: "Профиль",
};

// [text, className]. min: wy
export const SITE_MAP_STATUS: Record<SiteMapStatus, [string, string]> = {
  done: ["✓ готово", "text-good"],
  mock: ["◐ макет", "text-txt-2"],
  todo: ["○ впереди", "text-txt-3"],
};
