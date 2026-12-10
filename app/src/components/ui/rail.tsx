import {
  LayoutGrid, Users, Swords, Package, Hexagon, ListOrdered, Calculator, ScrollText, Trophy, CircleUser, Settings, Map,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

/* Рельс: один набор ЛИНЕЙНЫХ иконок одной толщины (без эмодзи). Разделы — по брифу.
   Свёрнут = 72px, только иконки; раскрыт = 240px, с подписями (подписи всегда в DOM, плавно
   проявляются — без рывка). Активный пункт = светлая плашка, не цветная рамка. */
export interface RailItem { key: string; label: string; icon: LucideIcon; group?: "main" | "tools" | "social" }

export const RAIL_ITEMS: RailItem[] = [
  { key: "meta", label: "Мета", icon: LayoutGrid, group: "main" },
  { key: "champions", label: "Чемпионы", icon: Users, group: "main" },
  { key: "tiers", label: "Тир-листы", icon: ListOrdered, group: "main" },
  { key: "items", label: "Предметы", icon: Package, group: "tools" },
  { key: "runes", label: "Руны", icon: Hexagon, group: "tools" },
  { key: "calc", label: "Калькулятор", icon: Calculator, group: "tools" },
  { key: "draft", label: "Драфт", icon: Swords, group: "tools" },
  { key: "map", label: "Карта", icon: Map, group: "tools" },
  { key: "patch", label: "Патч", icon: ScrollText, group: "social" },
  { key: "tournaments", label: "Турниры", icon: Trophy, group: "social" },
];
// Внутри «Сборок»: вкладки Предметы / Руны / Калькулятор (иконки для вкладок).
export const BUILD_TAB_ICONS = { items: Package, runes: Hexagon, calc: Calculator };
export const PROFILE_ICON = CircleUser;

/* Три вида рельса (LAYOUT.md):
   expanded — ≥1200: 240px, иконка + подпись в строку;
   compact  — 600–1199: 92px, иконка + подпись ПОД ней (на планшете нет ховера → подсказка-тултип не годится);
   mini     — телефон боком (низкий экран): 64px, только иконки, чтобы влезли все пункты. */
export type RailMode = "expanded" | "compact" | "mini";

export function Rail({
  active, onSelect, mode, className,
}: { active: string; onSelect?: (key: string) => void; mode: RailMode; className?: string }) {
  const groups: RailItem["group"][] = ["main", "tools", "social"];
  const exp = mode === "expanded";
  const width = exp ? "var(--rail-w)" : mode === "compact" ? "92px" : "64px";
  // обычная функция, а не компонент: иначе каждый рендер — новый тип и кнопки пересоздаются
  const Item = ({ k, label, Icon, on, onClick, extra }: { k: string; label: string; Icon: LucideIcon; on: boolean; onClick?: () => void; extra?: string }) => (
    <button
      key={k}
      type="button"
      onClick={onClick}
      aria-current={on ? "page" : undefined}
      aria-label={mode === "mini" ? label : undefined}
      title={mode === "mini" ? label : undefined}
      className={cn(
        "press flex shrink-0 rounded-md transition-colors duration-fast",
        exp ? "h-11 items-center gap-3 px-3 text-left" : mode === "compact" ? "h-14 flex-col items-center justify-center gap-1 px-1" : "h-11 items-center justify-center",
        on ? "bg-surface-3 text-txt" : "text-txt-2 hover:bg-surface-2 hover:text-txt",
        extra
      )}
    >
      <Icon aria-hidden="true" className="size-5 shrink-0" strokeWidth={on ? 2.1 : 1.75} />
      {exp && <span className="whitespace-nowrap text-base">{label}</span>}
      {mode === "compact" && <span className="w-full truncate text-center text-[11px] leading-tight">{label}</span>}
    </button>
  );
  return (
    <nav
      aria-label="Разделы"
      className={cn("surface no-scrollbar flex h-full flex-col gap-1 overflow-y-auto overflow-x-hidden rounded-xl shadow-raised", exp ? "p-3" : "p-2", className)}
      style={{ width }}
    >
      <div className={cn("mb-2 flex h-11 shrink-0 items-center gap-3", exp ? "px-2.5" : "justify-center")}>
        <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-sm bg-txt font-display text-sm font-extrabold text-txt-inv">P</span>
        {exp && <span className="whitespace-nowrap font-display font-extrabold tracking-tight">PRO-WILDRIFT</span>}
      </div>
      {groups.map((g, gi) => (
        <div key={g} className={cn("flex flex-col gap-1", gi > 0 && "mt-1 border-t border-line pt-2")}>
          {RAIL_ITEMS.filter((i) => i.group === g).map((it) => (
            Item({ k: it.key, label: it.label, Icon: it.icon, on: it.key === active, onClick: () => onSelect?.(it.key) })
          ))}
        </div>
      ))}
      <div className="mt-auto flex flex-col gap-1 pt-2">
        {Item({ k: "profile", label: "Профиль", Icon: CircleUser, on: active === "profile", onClick: () => onSelect?.("profile") })}
        {Item({ k: "settings", label: "Настройки", Icon: Settings, on: active === "settings", onClick: () => onSelect?.("settings") })}
      </div>
    </nav>
  );
}
