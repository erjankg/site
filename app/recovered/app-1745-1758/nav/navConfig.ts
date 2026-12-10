// Конфиг нижней мобильной навигации и листа «Ещё».
import type { LucideIcon } from "lucide-react";
// Иконки — минифицированные имена из сборки (точные lucide-имена по этому диапазону не определить):
import {
  ChampionsIcon, // min: yt
  ItemsIcon, // min: Wp
  TierIcon, // min: Vg
  WinrateIcon, // min: Yg
  StatsIcon, // min: Jp
  RunesIcon, // min: Jg
  CalcIcon, // min: Up
  PatchIcon, // min: Yp
  MapIcon, // min: Og
  CoachIcon, // min: Ni
  DraftIcon, // min: Ka (то же, что «мечи» в калькуляторе)
  UsersIcon, // min: pl
  TournamentsIcon, // min: Kg
  ProfileIcon, // min: cd
  DraftsIcon, // min: z2
  SitemapIcon, // min: Wg
} from "@/components/icons";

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
export const MORE_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: "Игра",
    items: [
      ["runes", "Руны", RunesIcon],
      ["calc", "Калькулятор", CalcIcon],
      ["patch", "Патч", PatchIcon],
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
// min: q9 — служебные ссылки внизу листа
export const MORE_FOOTER: [string, string, LucideIcon][] = [
  ["drafts", "Черновики", DraftsIcon],
  ["sitemap", "Карта сайта", SitemapIcon],
];

// min: _9, $9 — остатки вариантов из лаба (возвращают константы; в этом диапазоне не вызываются)
export function navVariantsRich() {
  return ["rich"];
}
export function navVariantsCompact() {
  return ["compact"];
}
