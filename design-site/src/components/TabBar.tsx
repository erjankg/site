// min: b9 — segmented tab bar (role=tablist) with optional "soon" dot. Source: index.html line 1739.
// Probably used by the calculator (next range, 1745+) — not used inside 1715–1745.
import { cn } from "@/lib/utils"; // min: E
import { MineBadge } from "@/components/MineBadge";

export function TabBar<T extends string>({
  tabs,
  value,
  onChange,
  label,
  cols,
}: {
  tabs: { value: T; label: string; soon?: boolean }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  cols?: string;
}) {
  return (
    <div role="tablist" aria-label={label} data-tabs-var="" className={cn("surface relative grid gap-1 rounded-lg p-1 shadow-raised", cols)}>
      <MineBadge n={2} abs />
      {tabs.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "press relative flex h-9 coarse:h-11 min-w-0 items-center justify-center gap-1.5 rounded-[calc(var(--r-md)-4px)] px-2 text-sm font-medium [--press-r:calc(var(--r-md)-4px)]",
            value === o.value ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2 hover:text-txt",
          )}
        >
          <span className="truncate">{o.label}</span>
          {o.soon && <span aria-label="в работе" className="size-1.5 shrink-0 rounded-pill bg-txt-3" />}
        </button>
      ))}
    </div>
  );
}
