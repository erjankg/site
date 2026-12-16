// Выбор ранга: кнопка с иконкой текущего ранга и список только из иконок (без подписей).
import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { RANKS } from "@/data/winrates";
import { type RankKey } from "@/data/tierStats";
import { RankIcon } from "./RankIcon";
import { RANK_LONG_LABEL } from "./rankOption";

const Face = ({ k, size }: { k: RankKey; size: number }) =>
  k === "all" ? <span className="grid place-items-center text-sm font-semibold" style={{ width: size, height: size }}>∗</span> : <RankIcon rank={k} size={size} />;

export function RankSelect({ value, onChange }: { value: RankKey; onChange: (k: RankKey) => void }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", off);
    return () => document.removeEventListener("pointerdown", off);
  }, [open]);
  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-label={`Ранг: ${RANK_LONG_LABEL[value]}`}
        title={RANK_LONG_LABEL[value]}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="press glass-ctl flex h-11 items-center gap-1 rounded-md px-2.5"
      >
        <Face k={value} size={26} />
        <ChevronDown className={cn("size-4 text-txt-3 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div role="listbox" aria-label="Ранг" className="surface absolute right-0 top-[calc(100%+6px)] z-30 flex flex-col gap-1 rounded-lg border border-line-strong p-1.5 shadow-raised backdrop-blur">
          {RANKS.map((r) => (
            <button
              key={r.key}
              type="button"
              role="option"
              aria-selected={r.key === value}
              aria-label={RANK_LONG_LABEL[r.key]}
              title={RANK_LONG_LABEL[r.key]}
              onClick={() => {
                onChange(r.key);
                setOpen(false);
              }}
              className={cn("press grid size-11 place-items-center rounded-md", r.key === value ? "bg-txt/15 ring-1 ring-txt" : "hover:bg-surface-2")}
            >
              <Face k={r.key} size={30} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
