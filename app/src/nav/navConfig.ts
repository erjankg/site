// Конфиг нижней мобильной навигации и листа «Ещё».
import { Settings as SettingsIcon } from "lucide-react";
import { type LucideIcon } from "lucide-react";
// Иконки — минифицированные имена из сборки (точные lucide-имена по этому диапазону не определить):
import { Users as ChampionsIcon, Package as ItemsIcon, ListOrdered as TierIcon, Percent as WinrateIcon, ChartColumn as StatsIcon, Hexagon as RunesIcon, Calculator as CalcIcon, ScrollText as PatchIcon, Map as MapIcon, Radio as CoachIcon, Swords as DraftIcon, UserPlus as UsersIcon, Trophy as TournamentsIcon, CircleUser as ProfileIcon, FileStack as DraftsIcon, Network as SitemapIcon, GitCompare as DiffIcon, Coins as GoldIcon } from "lucide-react"; // min: yt, Wp, Vg, Yg, Jp, Jg, Up, Yp, Og, Ni, Ka, pl, Kg, cd, z2, Wg

export type NavItem = [route: string, label: string, icon: LucideIcon];

// min: Q5
export const NAV_LEFT: NavItem[] = [
  ["champions", "Чемпионы", ChampionsIcon],
  ["items", "Предметы", ItemsIcon],
];
// min: V5
export const NAV_RIGHT: NavItem[] = [["tiers", "Тир-лист", TierIcon]];
// min: Ud — сдвоенная центральная кнопка «Таблицы чемпионов»
export const NAV_TABLES: NavItem[] = [
  ["winrate", "Винрейт", WinrateIcon],
  ["stats", "Статы", StatsIcon],
];
// min: Y9 — маршруты, у которых есть своя кнопка в баре (остальные подсвечивают «Ещё»)
export const NAV_BAR_ROUTES = [...NAV_LEFT, ...NAV_TABLES, ...NAV_RIGHT].map(([e]) => e);

// min: K9 — группы в листе «Ещё»
import { visible } from "./hidden";

const ALL_MORE_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: "Игра",
    items: [
      ["runes", "Руны", RunesIcon],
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
      ["profile", "Профиль", ProfileIcon],
    ],
  },
];
export const MORE_GROUPS = ALL_MORE_GROUPS.map((g) => ({ ...g, items: visible(g.items, (i) => i[0]) })).filter((g) => g.items.length);
// min: q9 — служебные ссылки внизу листа
const ALL_MORE_FOOTER: [string, string, LucideIcon][] = [
  ["settings", "Настройки", SettingsIcon],
  ["drafts", "Черновики", DraftsIcon],
  ["sitemap", "Карта сайта", SitemapIcon],
];
export const MORE_FOOTER = visible(ALL_MORE_FOOTER, (i) => i[0]);

// min: _9, $9 — остатки вариантов из лаба (возвращают константы; в этом диапазоне не вызываются)
export function navVariantsRich() {
  return ["rich"];
}
export function navVariantsCompact() {
  return ["compact"];
}
