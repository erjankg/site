// Виды предметов и рун: ячейки прямо на стекле шапки списка. Без прокрутки вбок — не влезло, переносится.
import { cn } from "@/lib/utils";

export function FilterPills({
  options,
  value,
  onChange,
  label,
}: {
  options: readonly { key: string; label: string; n?: number }[];
  value: string;
  onChange: (key: string) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="nw-pills">
      {options.map((o) => (
        <button key={o.key} type="button" aria-pressed={value === o.key} onClick={() => onChange(o.key)} className={cn("press", value === o.key ? "bg-txt text-txt-inv" : "text-txt-2")}>
          {o.label}
          {o.n !== undefined && <span className="nw-n ml-1.5">{o.n}</span>}
        </button>
      ))}
    </div>
  );
}
