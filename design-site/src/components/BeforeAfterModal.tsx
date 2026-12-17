// "До и после" modal for patch changes (bottom sheet on phone, centred dialog from sm).
// Source: index.html tool-line 1709.
import { Fragment, useEffect } from "react";
import { createPortal } from "react-dom"; // min: ra
import { X } from "lucide-react"; // min: In
import { cn } from "@/lib/utils"; // min: E
import { Button } from "@/components/ui/button"; // min: Z
import { DirIcon, colorize, firstNumber, splitChange } from "./PatchLine";

interface Props {
  title: string;
  details: string[];
  onClose: () => void;
  onCalc: () => void;
}

// min: B5
export function BeforeAfterModal({ title: e, details: a, onClose: n, onCalc: t }: Props) {
  useEffect(() => {
    const o = (i: KeyboardEvent) => i.key === "Escape" && n();
    return document.addEventListener("keydown", o), () => document.removeEventListener("keydown", o);
  }, [n]);
  const s = a.map(splitChange);
  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/55 sm:items-center" onClick={n}>
      <div
        role="dialog"
        aria-label={`До и после: ${e}`}
        onClick={(o) => o.stopPropagation()}
        className="surface pb-safe max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-t-xl border border-line-strong p-4 shadow-pop sm:rounded-xl"
      >
        <div className="mb-3 flex items-center gap-2">
          <h2 className="min-w-0 flex-1 truncate font-display text-lg font-bold">{e}: до и после</h2>
          <Button variant="ghost" size="icon-sm" aria-label="Закрыть" onClick={n}>
            <X />
          </Button>
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-x-3 gap-y-2 text-sm">
          <span className="caps text-txt-3">До</span>
          <span className="caps text-txt-3">После</span>
          <span className="caps text-right text-txt-3">Δ</span>
          {s.map((o, i) => {
            const l = o.before ? firstNumber(o.before) : null,
              d = firstNumber(o.after),
              p = l && d ? Math.round(((d - l) / l) * 100) : null;
            return (
              <Fragment key={i}>
                <span className="col-span-3 mt-1 border-t border-line pt-2 font-semibold">
                  {o.label || "Изменение"} <span className="text-xs font-normal text-txt-3">{o.patch}</span>
                </span>
                <span className="text-txt-2">{o.before ? colorize(o.before) : "—"}</span>
                <span className="flex gap-1">
                  <DirIcon dir={o.dir} className="mt-0.5" />
                  <span>{colorize(o.after)}</span>
                </span>
                <span
                  className={cn(
                    "tnum text-right",
                    o.dir === "up" ? "text-good" : o.dir === "down" ? "text-bad" : "text-txt-3",
                  )}
                >
                  {p != null ? `${p > 0 ? "+" : ""}${p}%` : "—"}
                </span>
              </Fragment>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-txt-3">
          Δ — разница по первому числу (обычно 1-й уровень умения). Сравнение урона комбо с рунами и предметами по цели — в
          калькуляторе.
        </p>
        <Button variant="secondary" className="mt-3 w-full" onClick={t}>
          Посчитать комбо в калькуляторе
        </Button>
      </div>
    </div>,
    document.body,
  );
}
