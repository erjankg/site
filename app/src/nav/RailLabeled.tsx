// Рельс с подписями для ПК: 240px, группы «Главное / Инструменты / Сообщество»,
// сворачивается до 76px (подписи скрыты, остаются иконки + title). Улучшение Claude №1.
// small — планшет 600–959px: узкий столбик «иконка + подпись под ней», чтобы странице хватало ширины.
import { CircleUser, Settings } from "lucide-react";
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
  collapsed: closed,
  small = false,
  groups,
  search,
  onLogo,
}: {
  active?: string;
  onSelect: (k: string) => void;
  collapsed: boolean;
  small?: boolean;
  onToggle?: () => void;
  /** вариант «новое меню» (src/trial): свои группы без заголовков, поле поиска сверху, логотип ведёт на главную */
  groups?: { key: string; items: { key: string; label: string; icon: typeof Settings }[] }[];
  search?: React.ReactNode;
  onLogo?: () => void;
}) {
  useLang(); // перерисовать при смене языка
  const collapsed = closed && !small;
  const item = (k: string, label: string, Icon: typeof Settings) => {
    const on = k === active;
    return (
      <button
        key={k}
        type="button"
        onClick={() => onSelect(k)}
        aria-current={on ? "page" : undefined}
        data-rail-item=""
        aria-label={collapsed ? label : undefined}
        title={collapsed ? label : undefined}
        className={cn(
          "press flex shrink-0 items-center rounded-md transition-colors duration-fast",
          small
            ? "h-[52px] flex-col justify-center gap-[3px] px-0.5 [@media(max-height:820px)]:h-[42px] [@media(max-height:820px)]:gap-px"
            : "h-10 gap-3 px-3 text-left [@media(max-height:960px)]:h-8 [@media(max-height:780px)]:h-7",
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
        <span className={cn("whitespace-nowrap", small ? "text-[11px] font-medium leading-none" : "text-base transition-opacity duration-200", collapsed && "opacity-0")}>{label}</span>
      </button>
    );
  };
  return (
    <nav
      aria-label="Разделы"
      data-wr-rail=""
      className={cn("surface flex h-full flex-col gap-1 overflow-hidden rounded-xl shadow-raised transition-[width] duration-300 ease-out", small ? "p-1.5" : "p-2.5")}
      style={{ width: small ? "88px" : collapsed ? "64px" : "var(--wr-rail-w, 240px)" }}
    >
      <div
        className={cn(
          "mb-1 flex h-11 shrink-0 items-center gap-3 px-1.5",
          small && "justify-center",
          onLogo && "cursor-pointer",
        )}
        {...(onLogo ? { role: "button", tabIndex: 0, title: "На главную", onClick: onLogo, onKeyDown: (e: React.KeyboardEvent) => e.key === "Enter" && onLogo() } : {})}
      >
        <span
          aria-hidden="true"
          className="grid size-7 shrink-0 place-items-center rounded-sm bg-txt font-display text-sm font-extrabold text-txt-inv"
        >
          P
        </span>
        {!small && (
          <>
            <span className={cn("whitespace-nowrap font-display font-extrabold tracking-tight transition-opacity duration-200", collapsed && "opacity-0")}>
              PRO-WILDRIFT
            </span>
            <MineBadge n={1} className={cn("ml-auto transition-opacity duration-200", collapsed && "opacity-0")} />
          </>
        )}
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overflow-x-hidden [scrollbar-width:none]">
        {search}
        {groups?.map((g, gi) => (
          <div key={g.key} className={cn("flex flex-col gap-0.5", gi > 0 && "mt-1 border-t border-line pt-2")}>
            {g.items.map((s) => item(s.key, s.label, s.icon))}
          </div>
        ))}
        {!groups && GROUPS.map((g, gi) => (
          <div
            key={g.key}
            className={cn(
              "flex flex-col gap-0.5",
              gi > 0 && "mt-1 border-t border-line pt-2",
            )}
          >
            {!small && (
              <div
                data-rail-title=""
                aria-hidden={collapsed || undefined}
                className={cn("px-3 pb-1 text-xs transition-opacity duration-200 font-semibold text-txt-3", collapsed && "overflow-hidden whitespace-nowrap opacity-0")}
              >
                {t("group." + g.key)}
              </div>
            )}
            {SECTIONS.filter((s) => s.group === g.key).map((s) =>
              item(s.key, t("nav." + s.key), s.icon),
            )}
          </div>
        ))}
      </div>
      <div className="flex shrink-0 flex-col gap-0.5 border-t border-line pt-2">
        {!collapsed && !small && <LangSwitch className="mx-1 mb-1" />}
        {/* Профиль — рядом с настройками (слова Эржана) */}
        {item("profile", t("nav.profile"), CircleUser)}
        {item("settings", t("nav.settings"), Settings)}
      </div>
    </nav>
  );
}
