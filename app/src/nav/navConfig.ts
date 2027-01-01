// Конфиг мобильной навигации: «таблетка» (3 любимых раздела + «Всё») и окно «Всё» (поиск + сетка всех разделов).
import { Settings as SettingsIcon } from "lucide-react";
import { type LucideIcon } from "lucide-react";
import { Users as ChampionsIcon, Package as ItemsIcon, ListOrdered as TierIcon, Percent as WinrateIcon, ChartColumn as StatsIcon, Hexagon as RunesIcon, Calculator as CalcIcon, ScrollText as PatchIcon, Map as MapIcon, Radio as CoachIcon, Swords as DraftIcon, UserPlus as UsersIcon, Trophy as TournamentsIcon, CircleUser as ProfileIcon, FileStack as DraftsIcon, Network as SitemapIcon, GitCompare as DiffIcon, Coins as GoldIcon, Activity as CurvesIcon, SlidersHorizontal as OverlayIcon } from "lucide-react";
import { visible } from "./hidden";

export type NavItem = [route: string, label: string, icon: LucideIcon];

// Группы окна «Всё» (скрытые разделы отфильтрованы через nav/hidden.ts)
const ALL_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: "Главное",
    items: [
      ["winrate", "Винрейт", WinrateIcon],
      ["stats", "Статы", StatsIcon],
      ["tiers", "Тир-лист", TierIcon],
      ["champions", "Чемпионы", ChampionsIcon],
      ["items", "Предметы", ItemsIcon],
      ["runes", "Руны", RunesIcon],
    ],
  },
  {
    title: "Игра",
    items: [
      ["calc", "Калькулятор", CalcIcon],
      ["patch", "Патч", PatchIcon],
      ["diff", "Сравнение", DiffIcon],
      ["gold", "Золото", GoldIcon],
    ],
  },
  {
    title: "Карта",
    items: [
      ["map", "Карта", MapIcon],
      ["coach", "Коуч карта", CoachIcon],
    ],
  },
  {
    title: "Вместе",
    items: [
      ["draft", "Драфт", DraftIcon],
      ["users", "Пользователи", UsersIcon],
      ["tournaments", "Турниры", TournamentsIcon],
      ["curves", "Кривые", CurvesIcon],
      ["overlay", "Пульт стрима", OverlayIcon],
    ],
  },
  {
    title: "Сайт",
    items: [
      ["profile", "Профиль", ProfileIcon],
      ["settings", "Настройки", SettingsIcon],
      ["drafts", "Черновики", DraftsIcon],
      ["sitemap", "Карта сайта", SitemapIcon],
    ],
  },
];
export const NAV_GROUPS = ALL_GROUPS.map((g) => ({ ...g, items: visible(g.items, (i) => i[0]) })).filter((g) => g.items.length);
export const NAV_ALL: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);
export const navItem = (route: string) => NAV_ALL.find((i) => i[0] === route);

// Описания под названием в окне «Всё» — по ним тоже ищет поиск
export const NAV_DESC: Record<string, string> = {
  winrate: "Винрейты, матчапы, сборки",
  stats: "Таблица статов чемпионов",
  tiers: "Тир-листы, свой тир-лист",
  champions: "Все чемпионы и умения",
  items: "Предметы и описания",
  runes: "Все руны и описания",
  calc: "Урон, комбо, сборки",
  patch: "Что изменилось в патче",
  diff: "Два патча или две сущности",
  gold: "Рейтинг предметов по золоту",
  map: "Тайминги и объекты",
  coach: "Лобби для разбора",
  draft: "Против ИИ, игрока, драфт кэп",
  users: "Игроки сайта, пригласить",
  tournaments: "Расписание и сетки",
  curves: "Сила и вейв-клир чемпов",
  overlay: "Счёт, чемпион, сцены OBS",
  profile: "Ник, роль, ранг, история",
  settings: "Фон, язык, вид",
  drafts: "Сохранённые драфты",
  sitemap: "Все разделы сайта",
};

// 4 любимых раздела в «таблетке» (Эржан): по умолчанию — эти, меняются звёздочкой в окне «Всё»
export const FAV_MAX = 4;
export const FAV_DEFAULT = ["winrate", "stats", "tiers", "champions"];
export const FAV_KEY = "wr-nav-fav-v2";

// Совместимость: ПК (TopNav) берёт служебные ссылки отсюда — тот же список, что был; старый MoreSheet — группы без «Главного/Сайта»
export const MORE_FOOTER: NavItem[] = NAV_GROUPS.find((g) => g.title === "Сайт")?.items ?? [];
export const MORE_GROUPS = NAV_GROUPS.filter((g) => g.title !== "Главное" && g.title !== "Сайт");

// min: _9, $9 — остатки вариантов из лаба (возвращают константы)
export function navVariantsRich() {
  return ["rich"];
}
export function navVariantsCompact() {
  return ["compact"];
}
