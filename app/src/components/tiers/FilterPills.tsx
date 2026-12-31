// Ряд фильтров-пилюль (как кнопки линий и рангов на «Винрейте»). Без горизонтальной прокрутки: не влезает — перенос строки.
import { cn } from "@/lib/utils";

export function FilterPills({
  options,
  value,
  onChange,
  label,
}: {
  options: readonly { key: string; label: string }[];
  value: string;
  onChange: (key: string) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} data-tray="wrap" className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          key={o.key}
          type="button"
          aria-pressed={value === o.key}
          onClick={() => onChange(o.key)}
          className={cn(
            "press h-9 shrink-0 whitespace-nowrap rounded-md px-3 text-sm font-semibold",
            value === o.key ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
