// Рельс с подписями для ПК: 240px, группы «Главное / Инструменты / Сообщество»,
// сворачивается до 76px (подписи скрыты, остаются иконки + title). Улучшение Claude №1.
import {
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils"; // min: E
import { MineBadge } from "@/app/lab";
import { SECTIONS, type SectionGroup } from "./sections";
import { LangSwitch } from "@/components/LangSwitch";
import { t, useLang } from "@/i18n";

const GROUPS: { key: SectionGroup; title: string }[] = [
  { key: "main", title: "Главное" },
  { key: "tools", title: "Инструменты" },
  { key: "social", title: "Сообщество" },
];

export function RailLabeled({
  active,
  onSelect,
  collapsed,
  onToggle,
}: {
  active?: string;
  onSelect: (k: string) => void;
  collapsed: boolean;
  onToggle: () => void;
}) {
  useLang(); // перерисовать при смене языка
  const item = (k: string, label: string, Icon: typeof Settings) => {
    const on = k === active;
    return (
      <button
        key={k}
        type="button"
        onClick={() => onSelect(k)}
        aria-current={on ? "page" : undefined}
        aria-label={collapsed ? label : undefined}
        title={collapsed ? label : undefined}
        className={cn(
          "press flex h-10 [@media(max-height:960px)]:h-8 [@media(max-height:780px)]:h-7 shrink-0 items-center rounded-md transition-colors duration-fast",
          "gap-3 px-3 text-left",
          on
            ? "bg-surface-3 text-txt"
            : "text-txt-2 hover:bg-surface-2 hover:text-txt",
        )}
      >
        <Icon
          aria-hidden="true"
          className="size-5 shrink-0"
          strokeWidth={on ? 2.1 : 1.75}
        />
        <span className={cn("whitespace-nowrap text-base transition-opacity duration-200", collapsed && "opacity-0")}>{label}</span>
      </button>
    );
  };
  return (
    <nav
      aria-label="Разделы"
      data-wr-rail=""
      className="surface flex h-full flex-col gap-1 overflow-hidden rounded-xl p-2.5 shadow-raised transition-[width] duration-300 ease-out"
      style={{ width: collapsed ? "64px" : "var(--wr-rail-w, 240px)" }}
    >
      <div
        className={cn(
          "mb-1 flex h-11 shrink-0 items-center gap-3 px-1.5",
        )}
      >
        <span
          aria-hidden="true"
          className="grid size-7 shrink-0 place-items-center rounded-sm bg-txt font-display text-sm font-extrabold text-txt-inv"
        >
          P
        </span>
        <span className={cn("whitespace-nowrap font-display font-extrabold tracking-tight transition-opacity duration-200", collapsed && "opacity-0")}>
          PRO-WILDRIFT
        </span>
        <MineBadge n={1} className={cn("ml-auto transition-opacity duration-200", collapsed && "opacity-0")} />
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overflow-x-hidden [scrollbar-width:none]">
        {GROUPS.map((g, gi) => (
          <div
            key={g.key}
            className={cn(
              "flex flex-col gap-0.5",
              gi > 0 && "mt-1 border-t border-line pt-2",
            )}
          >
            <div
              aria-hidden={collapsed || undefined}
              className={cn("px-3 pb-1 text-[11px] transition-opacity duration-200 font-semibold uppercase tracking-wider text-txt-3", collapsed && "overflow-hidden whitespace-nowrap opacity-0")}
            >
              {t("group." + g.key)}
            </div>
            {SECTIONS.filter((s) => s.group === g.key).map((s) =>
              item(s.key, t("nav." + s.key), s.icon),
            )}
          </div>
        ))}
      </div>
      <div className="flex shrink-0 flex-col gap-0.5 border-t border-line pt-2">
        {!collapsed && <LangSwitch className="mx-1 mb-1" />}
        {item("settings", t("nav.settings"), Settings)}
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={!collapsed}
          aria-label={collapsed ? "Развернуть меню" : "Свернуть меню"}
          title={collapsed ? "Развернуть меню" : "Свернуть меню"}
          className={cn(
            "press flex h-10 [@media(max-height:960px)]:h-8 [@media(max-height:780px)]:h-7 shrink-0 items-center rounded-md text-txt-3 hover:bg-surface-2 hover:text-txt",
            "gap-3 px-3",
          )}
        >
          {collapsed ? (
            <PanelLeftOpen aria-hidden="true" className="size-5" />
          ) : (
            <PanelLeftClose aria-hidden="true" className="size-5" />
          )}
          <span className={cn("whitespace-nowrap text-base transition-opacity duration-200", collapsed && "opacity-0")}>Свернуть</span>
        </button>
      </div>
    </nav>
  );
}
