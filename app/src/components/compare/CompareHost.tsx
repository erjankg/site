// Два общих окна в стекле: «что изменилось» (по клику на значок патча) и «Сравнить» (бок о бок / до и после).
// Открываются событиями из src/lib/compareBus.ts, живут один раз в Shell.
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { getPatchChange } from "@/lib/patchLookup";
import { CHANGE_TYPE_LABEL } from "@/lib/patchLookup";
import { historyOf } from "@/lib/patchHistory";
import { openCompare, type CompareMode, type EntRef } from "@/lib/compareBus";
import { PatchBadge } from "@/components/PatchBadge";
import { PatchLine } from "@/components/PatchLine";
import { SegmentedControl } from "@/components/SegmentedControl";
import { PatchCompare } from "./PatchCompare";
import { EntityCompare } from "./EntityCompare";
import { EntIcon, KIND_ONE, findEnt } from "./shared";

function useEsc(on: boolean, close: () => void) {
  useEffect(() => {
    if (!on) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, [on, close]);
}

function Shell({ title, onClose, children, wide }: { title: React.ReactNode; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/55 sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-label="Окно"
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "surface pb-safe scroll-thin flex max-h-[92dvh] w-full flex-col gap-3 overflow-y-auto rounded-t-xl border border-line-strong p-4 shadow-pop sm:rounded-xl",
          wide ? "max-w-2xl" : "max-w-md",
        )}
      >
        <div className="flex items-center gap-2">
          <h2 className="min-w-0 flex-1 truncate font-display text-lg font-bold">{title}</h2>
          <button type="button" aria-label="Закрыть" onClick={onClose} className="press glass-ctl grid size-9 place-items-center rounded-md">
            <X className="size-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function CompareHost() {
  const [info, setInfo] = useState<EntRef | null>(null);
  const [cmp, setCmp] = useState<(EntRef & { mode: CompareMode }) | null>(null);

  useEffect(() => {
    const a = (e: Event) => {
      setCmp(null);
      setInfo((e as CustomEvent<EntRef>).detail);
    };
    const b = (e: Event) => {
      setInfo(null);
      setCmp((e as CustomEvent<EntRef & { mode: CompareMode }>).detail);
    };
    window.addEventListener("wr-patch-info", a);
    window.addEventListener("wr-compare", b);
    return () => {
      window.removeEventListener("wr-patch-info", a);
      window.removeEventListener("wr-compare", b);
    };
  }, []);
  // закрываем окна при смене страницы
  useEffect(() => {
    const h = () => {
      setInfo(null);
      setCmp(null);
    };
    window.addEventListener("hashchange", h);
    return () => window.removeEventListener("hashchange", h);
  }, []);
  useEsc(!!info || !!cmp, () => {
    setInfo(null);
    setCmp(null);
  });

  if (info) {
    const ent = findEnt(info.kind, info.key);
    const ch = info.kind === "system" ? null : getPatchChange(info.kind, info.key);
    const hist = historyOf(info.kind, info.key);
    if (ent && ch)
      return (
        <Shell
          onClose={() => setInfo(null)}
          title={
            <span className="flex items-center gap-2.5">
              <EntIcon kind={info.kind} e={ent} px={36} />
              <span className="min-w-0 truncate">{ent.label}</span>
            </span>
          }
        >
          <p className="flex items-center gap-2 text-sm text-txt-2">
            <PatchBadge type={ch.type} size={18} />
            <b className="text-txt">{CHANGE_TYPE_LABEL[ch.type]}</b> · патч {ch.patch}
          </p>
          <ul className="flex flex-col gap-1.5 text-sm">
            {ch.details.map((d) => (
              <li key={d} className="glass-inset rounded-md px-3 py-2">
                <PatchLine d={d} />
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2">
            {hist.rows.length > 0 && (
              <button
                type="button"
                onClick={() => openCompare(info, "patch")}
                className="press h-10 flex-1 basis-40 rounded-md bg-txt px-3 text-sm font-semibold text-txt-inv"
              >
                Сравнить до и после
              </button>
            )}
            <button
              type="button"
              onClick={() => openCompare(info, "other")}
              className="press glass-ctl h-10 flex-1 basis-40 rounded-md px-3 text-sm font-semibold"
            >
              Сравнить с другим
            </button>
          </div>
        </Shell>
      );
  }

  if (cmp) {
    const ent = findEnt(cmp.kind, cmp.key);
    if (ent)
      return (
        <Shell
          wide
          onClose={() => setCmp(null)}
          title={
            <span className="flex items-center gap-2.5">
              <EntIcon kind={cmp.kind} e={ent} px={32} />
              <span className="min-w-0 truncate">Сравнить: {ent.label}</span>
            </span>
          }
        >
          {cmp.kind !== "system" && (
            <SegmentedControl
              size="sm"
              fullWidth
              label="Что сравнивать"
              value={cmp.mode}
              onChange={(m) => setCmp({ ...cmp, mode: m as CompareMode })}
              options={[
                { value: "other", label: `С другим: ${KIND_ONE[cmp.kind]}` },
                { value: "patch", label: "Он же: до и после" },
              ]}
            />
          )}
          {cmp.mode === "patch" || cmp.kind === "system" ? (
            <PatchCompare key={`p${cmp.key}`} kind={cmp.kind} ent={ent} />
          ) : (
            <EntityCompare key={`e${cmp.key}`} kind={cmp.kind} ent={ent} />
          )}
        </Shell>
      );
  }
  return null;
}

/** Кнопка «Сравнить» для страниц чемпиона, предмета и руны. */
export function CompareButton({ kind, keyName, className }: { kind: EntRef["kind"]; keyName: string; className?: string }) {
  return (
    <button
      type="button"
      onClick={() => openCompare({ kind, key: keyName }, "other")}
      className={cn("press glass-ctl inline-flex h-10 items-center gap-2 rounded-md px-3 text-sm font-semibold", className)}
    >
      Сравнить
    </button>
  );
}
