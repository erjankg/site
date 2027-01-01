// Два общих окна в стекле: «что изменилось» (по клику на значок патча) и «Сравнить» (бок о бок / до и после).
// Открываются событиями из src/lib/compareBus.ts, живут один раз в Shell.
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { freshPatchChange } from "@/lib/patchFresh";
import { isHidden } from "@/nav/hidden";
import { CHANGE_TYPE_LABEL } from "@/lib/patchLookup";
import { historyOf } from "@/lib/patchHistory";
import { openCompare, type CompareMode, type EntRef, type QuickRef } from "@/lib/compareBus";
import { PatchBadge } from "@/components/PatchBadge";
import { PatchLine } from "@/components/PatchLine";
import { CompareWorkspace } from "./CompareWorkspace";
import { EntIcon, findEnt } from "./shared";
import { GameIcon } from "@/components/GameIcon";
import { StatText } from "@/components/StatText";
import { StatIcon } from "@/components/StatIcon";
import { hasStats, ItemStatTiles } from "@/components/items/ItemStatTiles";
import { itemsById, runesById } from "@/data/catalog";
import { RUNE_TREES } from "@/data/runeTrees";
import { DescText } from "@/components/DescText";
import { ChangeHistory } from "@/live/ChangeHistory";
import { loc } from "@/i18n";

function Shell({ title, onClose, children, wide }: { title: React.ReactNode; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  // В body, а не внутри страницы: предмет открывают и из других окон («Все руны», поиск) — он должен встать поверх них
  return createPortal(
    <div data-scrim="" className="fixed inset-0 z-[70] flex items-end justify-center bg-black/55 sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-label="Окно"
        data-sheet={wide ? "tall" : "auto"}
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "surface pb-safe scroll-thin flex w-full flex-col gap-3 overflow-y-auto border border-line-strong p-4 shadow-pop sm:rounded-xl",
          wide ? "h-[100dvh] max-w-4xl sm:h-auto sm:max-h-[92dvh]" : "max-h-[92dvh] max-w-md rounded-t-xl",
        )}
      >
        <div className="flex items-center gap-2">
          <h2 className="min-w-0 flex-1 font-display text-lg font-bold">{title}</h2>
          <button type="button" aria-label="Закрыть" onClick={onClose} className="press glass-ctl grid size-11 shrink-0 place-items-center rounded-md sm:size-9">
            <X className="size-5 sm:size-4" />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

export function CompareHost() {
  const [info, setInfo] = useState<EntRef | null>(null);
  const [cmp, setCmp] = useState<(EntRef & { mode: CompareMode }) | null>(null);
  const [quick, setQuick] = useState<QuickRef | null>(null);

  useEffect(() => {
    const a = (e: Event) => {
      setCmp(null);
      setQuick(null);
      setInfo((e as CustomEvent<EntRef>).detail);
    };
    const b = (e: Event) => {
      setInfo(null);
      setQuick(null);
      setCmp((e as CustomEvent<EntRef & { mode: CompareMode }>).detail);
    };
    const c = (e: Event) => {
      setInfo(null);
      setCmp(null);
      setQuick((e as CustomEvent<QuickRef>).detail);
    };
    window.addEventListener("wr-patch-info", a);
    window.addEventListener("wr-compare", b);
    window.addEventListener("wr-quick", c);
    return () => {
      window.removeEventListener("wr-patch-info", a);
      window.removeEventListener("wr-compare", b);
      window.removeEventListener("wr-quick", c);
    };
  }, []);
  // закрываем окна при смене страницы
  useEffect(() => {
    const h = () => {
      setInfo(null);
      setCmp(null);
      setQuick(null);
    };
    window.addEventListener("hashchange", h);
    return () => window.removeEventListener("hashchange", h);
  }, []);

  if (quick) {
    if (quick.kind === "items") {
      const it = itemsById[quick.id];
      if (it)
        return (
          <Shell
            onClose={() => setQuick(null)}
            title={
              <span className="flex items-center gap-3">
                <GameIcon kind="items" name={it.en} size={48} />
                <span className="min-w-0">
                  <span className="block leading-tight">{loc(it)}</span>
                  {it.price ? (
                    <span className="tnum mt-1 flex items-center gap-1.5 text-sm font-semibold text-gold">
                      <StatIcon stat="gold" size={14} />
                      {it.price}
                    </span>
                  ) : null}
                </span>
              </span>
            }
          >
            {hasStats(it) ? <ItemStatTiles it={it} /> : <p className="text-sm text-txt-2">Без прибавки к характеристикам.</p>}
            {/* Описание — в своём блоке, чтобы было видно, где оно начинается и кончается */}
            {(it.desc.ru.length > 0 || it.act) && (
            <div className="glass-inset flex flex-col gap-2 rounded-lg p-3">
              <p className="caps text-txt-3">Описание</p>
            {it.desc.ru.length > 0 && <DescText desc={it.desc} small />}
            {it.act && (
              <div className="rounded-lg border border-line p-3">
                <p className="text-sm text-txt-3">
                  Активный эффект · {it.act.n}
                  {it.act.cd ? ` · перезарядка ${it.act.cd} с` : ""}
                </p>
                <p className="mt-1 text-base">
                  <StatText text={it.act.d} />
                </p>
              </div>
            )}
            </div>
            )}
            {/* Внутри сайта страница предмета не открывается (она только для поиска Google) — всё в этом окне, вместе с изменениями */}
            <div className="border-t border-line pt-3">
              <p className="caps mb-2 text-txt-3">Изменения</p>
              <ChangeHistory kind="item" id={it.id} nameEn={it.en} />
            </div>
          </Shell>
        );
    } else {
      const r = runesById[quick.id];
      const tree = r ? RUNE_TREES.find((t) => t.key === r.tree) : undefined;
      if (r)
        return (
          <Shell
            onClose={() => setQuick(null)}
            title={
              <span className="flex items-center gap-3">
                <GameIcon kind="runes" name={r.en} size={48} round />
                <span className="min-w-0">
                  <span className="block leading-tight">{loc(r)}</span>
                  <span className={cn("mt-0.5 block font-sans text-[13px] font-medium", tree?.color ?? "text-txt-3")}>
                    {tree ? `${loc(tree)} · ` : ""}{r.key ? "ключевая руна" : "обычная руна"}
                  </span>
                </span>
              </span>
            }
          >
            {r.desc.ru.length > 0 && (
              <div className="glass-inset flex flex-col gap-2 rounded-lg p-3">
                <p className="caps text-txt-3">Описание</p>
                <DescText desc={r.desc} small />
              </div>
            )}
            <div className="border-t border-line pt-3">
              <p className="caps mb-2 text-txt-3">Изменения</p>
              <ChangeHistory kind="rune" id={r.id} nameEn={r.en} />
            </div>
          </Shell>
        );
    }
  }

  if (info) {
    const ent = findEnt(info.kind, info.key);
    const ch = info.kind === "system" ? null : freshPatchChange(info.kind, info.key);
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
          {/* «Сравнение» скрыто от посетителей (nav/hidden.ts) — и отсюда в него не зовём; владелец видит с ?edit=1 */}
          {!isHidden("diff") && (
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
          )}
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
          <CompareWorkspace
            key={`${cmp.kind}${cmp.key}${cmp.mode}`}
            kind={cmp.kind}
            lockKind
            presetA={cmp.key}
            presetB={cmp.mode === "patch" ? cmp.key : null}
          />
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
