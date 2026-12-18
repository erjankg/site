// Макет вкладки «Патч» с перемоткой (ДЕМО). Выбор патча → список изменений:
// баф зелёным, нерф красным, правка — нейтрально, новое — пилюля, удалённое — зачёркнуто.
import { useState } from "react";
import { cn } from "@/lib/utils";
import { SectionHeader as PageHeader } from "@/components/SectionHeader";
import { DemoBanner } from "@/components/DemoBanner";
import { PATCHES, CHANGES, type Change, type ChangeKind } from "@/demo/patchDemo";
import { fmtDateISO } from "@/i18n";

const KIND: Record<ChangeKind, { label: string; cls: string }> = {
  buff: { label: "Баф", cls: "text-good" },
  nerf: { label: "Нерф", cls: "text-bad" },
  adjust: { label: "Правка", cls: "text-txt-2" },
  new: { label: "Новое", cls: "text-gold" },
  removed: { label: "Удалено", cls: "text-txt-3" },
};

export function PatchMockPage() {
  const [sel, setSel] = useState<string>(PATCHES[0].id);
  const changes = CHANGES[sel] ?? [];

  return (
    <section className="mx-auto flex w-full max-w-[860px] flex-col gap-3">
      <PageHeader title="Патч" subtitle="Что изменилось в каждом патче: бафы, нерфы, правки, новое и удалённое." />
      <DemoBanner />

      {/* Перемотка патчей */}
      <div className="scroll-thin -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {PATCHES.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setSel(p.id)}
            className={cn(
              "press flex h-11 shrink-0 flex-col items-center justify-center rounded-lg px-4 leading-tight",
              sel === p.id ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2",
            )}
          >
            <span className="flex items-center gap-1 text-sm font-semibold">
              {p.id}
              {p.current && <span className="rounded-sm bg-good/20 px-1 text-[9px] font-bold text-good">ТЕКУЩИЙ</span>}
            </span>
            <span className="text-[10px] opacity-70">{fmtDateISO(p.date)}</span>
          </button>
        ))}
      </div>

      <div className="surface flex flex-col divide-y divide-line/60 rounded-xl">
        {changes.length === 0 ? (
          <p className="py-10 text-center text-sm text-txt-3">В этом патче изменений нет.</p>
        ) : (
          changes.map((c, i) => <ChangeRow key={i} c={c} />)
        )}
      </div>
    </section>
  );
}

function ChangeRow({ c }: { c: Change }) {
  const k = KIND[c.kind];
  const removed = c.kind === "removed";
  return (
    <div className="flex gap-3 px-3 py-2.5">
      <span className={cn("mt-0.5 w-14 shrink-0 text-xs font-bold uppercase", k.cls)}>{k.label}</span>
      <div className="min-w-0 flex-1">
        <p className={cn("text-sm font-semibold", removed && "text-txt-3 line-through")}>{c.target}</p>
        {c.sub && <p className="text-xs text-txt-3">{c.sub}</p>}
        {(c.before || c.after) && (
          <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs">
            {c.before && <span className="text-txt-3 line-through">{c.before}</span>}
            {c.before && c.after && <span className="text-txt-3">→</span>}
            {c.after && <span className={cn("font-medium", k.cls)}>{c.after}</span>}
          </p>
        )}
      </div>
    </div>
  );
}
