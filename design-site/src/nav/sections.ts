// Site sections for the left rail. min: Sd. Bundle line 1449.
// Lucide mapping (span-956-1352/lucide-used.txt): yt=Users, Yg=Percent, Jp=ChartColumn, Vg=ListOrdered,
// Wp=Package, Jg=Hexagon, Up=Calculator, Ka=Swords, Og=Map, Ni=Radio, Yp=ScrollText, Kg=Trophy, pl=UserPlus.
import { type LucideIcon } from "lucide-react";
import { Calculator, ChartColumn, Coins, GitCompare, Hexagon, ListOrdered, Map, Package, Percent, Radio, ScrollText, Swords, Trophy, UserPlus, Users } from "lucide-react";

export type SectionGroup = "main" | "tools" | "social";
export interface Section {
  key: string;
  label: string;
  icon: LucideIcon;
  group: SectionGroup;
}

// min: Sd
export const SECTIONS: Section[] = [
  { key: "champions", label: "Чемпионы", icon: Users, group: "main" },
  { key: "winrate", label: "Винрейт", icon: Percent, group: "main" },
  { key: "stats", label: "Статы", icon: ChartColumn, group: "main" },
  { key: "tiers", label: "Тир-листы", icon: ListOrdered, group: "main" },
  { key: "items", label: "Предметы", icon: Package, group: "tools" },
  { key: "runes", label: "Руны", icon: Hexagon, group: "tools" },
  { key: "calc", label: "Калькулятор", icon: Calculator, group: "tools" },
  { key: "diff", label: "Сравнение", icon: GitCompare, group: "tools" },
  { key: "gold", label: "Золото", icon: Coins, group: "tools" },
  { key: "draft", label: "Драфт", icon: Swords, group: "tools" },
  { key: "map", label: "Карта", icon: Map, group: "tools" },
  { key: "coach", label: "Коуч карта", icon: Radio, group: "tools" },
  { key: "patch", label: "Патч", icon: ScrollText, group: "social" },
  { key: "tournaments", label: "Турниры", icon: Trophy, group: "social" },
  { key: "users", label: "Пользователи", icon: UserPlus, group: "social" },
];
