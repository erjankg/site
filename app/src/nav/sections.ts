// Site sections for the left rail. min: Sd. Bundle line 1449.
// Lucide mapping (span-956-1352/lucide-used.txt): yt=Users, Yg=Percent, Jp=ChartColumn, Vg=ListOrdered,
// Wp=Package, Jg=Hexagon, Up=Calculator, Ka=Swords, Og=Map, Ni=Radio, Yp=ScrollText, Kg=Trophy, pl=UserPlus.
import { type LucideIcon } from "lucide-react";
import { Activity, Calculator, ChartColumn, Coins, GitCompare, Hexagon, ListOrdered, Map, Package, Percent, Radio, ScrollText, SlidersHorizontal, Swords, Trophy, UserPlus, Users } from "lucide-react";

export type SectionGroup = "main" | "tools" | "social";
export interface Section {
  key: string;
  label: string;
  icon: LucideIcon;
  group: SectionGroup;
}

// min: Sd
// Недоделанные разделы скрыты на запуске (Калькулятор, Драфт, Турниры, Пользователи — и Профиль/ИИ-чат отдельно).
// Иконки для скрытых оставлены в импорте, чтобы вернуть одним добавлением строки.
void Calculator;
void Swords;
void Trophy;
void UserPlus;
import { visible } from "./hidden";

const ALL_SECTIONS: Section[] = [
  { key: "champions", label: "Чемпионы", icon: Users, group: "main" },
  { key: "winrate", label: "Винрейт", icon: Percent, group: "main" },
  { key: "stats", label: "Статы", icon: ChartColumn, group: "main" },
  { key: "tiers", label: "Тир-листы", icon: ListOrdered, group: "main" },
  { key: "items", label: "Предметы", icon: Package, group: "tools" },
  { key: "runes", label: "Руны", icon: Hexagon, group: "tools" },
  { key: "diff", label: "Сравнение", icon: GitCompare, group: "tools" },
  { key: "gold", label: "Золото", icon: Coins, group: "tools" },
  { key: "map", label: "Карта", icon: Map, group: "tools" },
  { key: "coach", label: "Коуч карта", icon: Radio, group: "tools" },
  { key: "draft", label: "Драфт", icon: Swords, group: "tools" },
  // «Кривые» — только для Эржана: в меню видны лишь в макете и с ?edit=1 (в nav/hidden.ts)
  { key: "curves", label: "Кривые", icon: Activity, group: "tools" },
  { key: "overlay", label: "Пульт стрима", icon: SlidersHorizontal, group: "tools" },
  { key: "patch", label: "Патч", icon: ScrollText, group: "social" },
  { key: "users", label: "Пользователи", icon: UserPlus, group: "social" },
];
export const SECTIONS: Section[] = visible(ALL_SECTIONS, (s) => s.key);
