// Новое меню: четыре кнопки снизу, соседние разделы — вкладками сверху (и свайпом). Порядок один на телефоне и ПК.
import { CircleUser, Package, Settings, Swords, TrendingUp, UserPlus, Users, type LucideIcon } from "lucide-react";
import { NAV_ALL } from "@/nav/navConfig";
import { isHidden, visible } from "@/nav/hidden";
import { getLang, t } from "@/i18n";

const ru = (a: string, b: string) => (getLang() === "ru" ? a : b);
export interface Group {
  key: string;
  label: () => string;
  icon: LucideIcon;
  pages: string[];
}
export const GROUPS: Group[] = [
  { key: "meta", label: () => ru("Мета", "Meta"), icon: TrendingUp, pages: ["winrate", "tiers", "patch"] },
  { key: "champs", label: () => t("nav.champions"), icon: Users, pages: ["champions", "stats"] },
  { key: "items", label: () => t("nav.items"), icon: Package, pages: ["items", "runes"] },
  { key: "draft", label: () => t("nav.draft"), icon: Swords, pages: ["draft"] },
];
export const groupOf = (route: string) => GROUPS.find((g) => g.pages.includes(route));
/** Остальное — за кнопкой профиля сверху справа. Скрытые разделы (Кривые, Пульт) видит только Эржан. */
export const MINE: { key: string; icon: LucideIcon }[] = [
  { key: "profile", icon: CircleUser },
  { key: "users", icon: UserPlus },
  { key: "settings", icon: Settings },
];
const placed = new Set([...GROUPS.flatMap((g) => g.pages), ...MINE.map((m) => m.key), "sitemap", "drafts", "tournaments"]);
export const OWNER = visible(NAV_ALL.filter((i) => !placed.has(i[0])), (i) => i[0]);
export const pageName = (k: string) => {
  const s = t("nav." + k);
  return s === "nav." + k ? (NAV_ALL.find((i) => i[0] === k)?.[1] ?? k) : s;
};
/** Меню слева: те же группы и порядок, что внизу на телефоне. */
export const railGroups = () => [
  ...GROUPS.map((g) => ({ key: g.key, items: openPages(g).map((p) => ({ key: p, label: pageName(p), icon: NAV_ALL.find((i) => i[0] === p)?.[2] ?? g.icon })) })),
  { key: "more", items: [...OWNER.map((o) => ({ key: o[0], label: pageName(o[0]), icon: o[2] })), { key: "users", label: pageName("users"), icon: UserPlus }] },
];
export const openPages = (g: Group) => g.pages.filter((p) => !isHidden(p));
