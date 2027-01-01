// Left navigation rail: expanded (labels) / compact (icon + caption, 92px) / mini (2-col icon grid, 100px).
// min: $6. Bundle line 1449.
import { type LucideIcon } from "lucide-react";
import { CircleUser, Search, Settings } from "lucide-react"; // min: Ou
import { cn } from "@/lib/utils"; // min: E
import { SECTIONS } from "./sections"; // min: Sd
import { t, useLang } from "@/i18n";

export type RailMode = "expanded" | "compact" | "mini";

interface RailProps {
  active?: string;
  onSelect?: (key: string) => void;
  mode: RailMode;
  className?: string;
  /** порядок разделов и лупа рядом с логотипом — для нового меню (телефон боком) */
  order?: string[];
  onFind?: () => void;
}

// min: $6
export function Rail({ active, onSelect, mode, className, order, onFind }: RailProps) {
  useLang(); // перерисовать при смене языка
  const groups = ["main", "tools", "social"] as const;
  const expanded = mode === "expanded";
  const width = expanded ? "var(--rail-w)" : mode === "compact" ? "92px" : "100px";

  const item = ({
    k,
    label,
    Icon,
    on,
    onClick,
    extra,
  }: {
    k: string;
    label: string;
    Icon: LucideIcon;
    on: boolean;
    onClick: () => void;
    extra?: string;
  }) => (
    <button
      key={k}
      type="button"
      data-rail-item=""
      onClick={onClick}
      aria-current={on ? "page" : undefined}
      aria-label={mode === "mini" ? label : undefined}
      title={mode === "mini" ? label : undefined}
      className={cn(
        "press flex shrink-0 rounded-md transition-colors duration-fast",
        expanded
          ? "h-11 items-center gap-3 px-3 text-left"
          : mode === "compact"
            ? "h-14 flex-col items-center justify-center gap-1 px-1 [@media(max-height:860px)]:h-12 [@media(max-height:860px)]:gap-0.5"
            : "h-10 items-center justify-center",
        on ? "bg-surface-3 text-txt" : "text-txt-2 hover:bg-surface-2 hover:text-txt",
        extra,
      )}
    >
      <Icon aria-hidden="true" className="size-5 shrink-0" strokeWidth={on ? 2.1 : 1.75} />
      {expanded && <span className="whitespace-nowrap text-base">{label}</span>}
      {mode === "compact" && (
        <span className="w-full truncate text-center text-xs leading-tight">{label}</span>
      )}
    </button>
  );

  return (
    <nav
      aria-label="Разделы"
      className={cn(
        "surface flex h-full flex-col gap-1 overflow-hidden rounded-xl shadow-raised",
        expanded ? "p-3" : "p-2",
        className,
      )}
      style={{ width }}
    >
      <div
        className={cn(
          "flex shrink-0 items-center gap-3",
          mode === "mini" ? cn("mb-1 h-9", onFind ? "justify-between pl-1.5" : "justify-center") : "mb-2 h-11",
          expanded ? "px-2.5" : "justify-center",
        )}
      >
        <span
          aria-hidden="true"
          className="grid size-7 shrink-0 place-items-center rounded-sm bg-txt font-display text-sm font-extrabold text-txt-inv"
        >
          P
        </span>
        {expanded && <span className="whitespace-nowrap font-display font-extrabold tracking-tight">PRO-WILDRIFT</span>}
        {mode === "mini" && onFind && (
          <button type="button" aria-label="Поиск по сайту" title="Поиск по сайту" onClick={onFind} className="press glass-ctl grid size-10 place-items-center rounded-md">
            <Search className="size-5" strokeWidth={2} />
          </button>
        )}
      </div>

      {mode === "mini" ? (
        <div className="grid grid-cols-2 gap-1">
          {[
            ...SECTIONS,
            { key: "profile", icon: CircleUser },
            { key: "settings", icon: Settings },
          ]
            .sort((a, b) => (order ? order.indexOf(a.key) - order.indexOf(b.key) : 0))
            .map((s) =>
            item({ k: s.key, label: t("nav." + s.key), Icon: s.icon, on: s.key === active, onClick: () => onSelect?.(s.key) }),
          )}
        </div>
      ) : (
        groups.map((g, gi) => (
          <div key={g} className={cn("flex flex-col gap-1", gi > 0 && "mt-1 border-t border-line pt-2")}>
            {SECTIONS.filter((s) => s.group === g).map((s) =>
              item({ k: s.key, label: t("nav." + s.key), Icon: s.icon, on: s.key === active, onClick: () => onSelect?.(s.key) }),
            )}
          </div>
        ))
      )}

      {mode !== "mini" && (
        <div className="mt-auto flex flex-col gap-1 pt-2">
          {item({ k: "profile", label: t("nav.profile"), Icon: CircleUser, on: active === "profile", onClick: () => onSelect?.("profile") })}
          {item({ k: "settings", label: t("nav.settings"), Icon: Settings, on: active === "settings", onClick: () => onSelect?.("settings") })}
        </div>
      )}
    </nav>
  );
}
