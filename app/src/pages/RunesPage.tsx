// min: yx — runes catalog page (hash route #runes). Keystones on top, then minor runes per tree.
// Clicking a rune selects it into the sticky info bar (does NOT navigate).
import { useState } from "react";
import { cn } from "@/lib/utils"; // min: E
import { SectionHeader as PageHeader } from "@/components/SectionHeader"; // min: wa
import { Panel as Card } from "@/components/Panel"; // min: q
import { GameIcon } from "@/components/GameIcon"; // min: be
import { runes, type CatalogRune } from "@/data/catalog"; // min: on
import { RUNE_TREES } from "@/data/runeTrees"; // min: at
import { openQuick, isDesktop } from "@/lib/compareBus";
import { useLang } from "@/i18n";
import { pickShort } from "@/components/DescText";

// Build signature is `function yx(e)` — props received but unused.
export function RunesPage({ go }: { go?: (route: string) => void }) {
  const trees = RUNE_TREES.map((p) => ({
    ...p,
    minor: runes.filter((c) => c.tree === p.key && !c.key).sort((a, b) => a.order - b.order),
  }));
  const keystones = runes.filter((p) => p.key); // ключевые — общие для всех веток
  const noTree = runes.filter((p) => !p.tree && !p.key);
  const [sel, setSel] = useState<CatalogRune | null>(null);
  const lang = useLang();
  const treeOf = (p: CatalogRune) => RUNE_TREES.find((c) => c.key === p.tree);

  const runeBtn = (p: CatalogRune, c: number) => (
    <button
      key={p.id}
      type="button"
      title={p.ru}
      aria-pressed={sel?.id === p.id}
      onClick={() => (isDesktop() ? openQuick({ kind: "runes", id: p.id }) : setSel(p))}
      className={cn(
        "press grid place-items-center rounded-pill p-0.5 transition-transform duration-200",
        sel?.id === p.id ? "z-[1] scale-[1.15] ring-2 ring-txt" : "",
      )}
    >
      <GameIcon kind="runes" name={p.en} size={c} round patch />
    </button>
  );

  return (
    <>
      <PageHeader title="Руны" subtitle="Как в игре: ключевые сверху, ветки ниже. Нажми на руну — она сверху." />
      <div className="sticky top-[var(--sticky-top)] z-[6]">
        <div className="surface flex h-[76px] items-center gap-3 rounded-lg px-3 shadow-raised">
          {sel ? (
            <>
              <GameIcon kind="runes" name={sel.en} size={48} round />
              <span className="min-w-0 flex-1">
                <b className="block truncate">{sel.ru}</b>
                <span className={cn("block truncate text-sm", treeOf(sel)?.color ?? "text-txt-3")}>
                  {treeOf(sel)?.ru ?? (sel.key ? "любая ветка" : "вне веток")} · {sel.key ? "ключевая" : "обычная"}
                </span>
                <span className="block truncate text-xs text-txt-3">{pickShort(sel.short, lang)}</span>
              </span>
              <button
                type="button"
                onClick={() => (isDesktop() ? openQuick({ kind: "runes", id: sel.id }) : go?.(`rune-${sel.id}`))}
                className="press glass-ctl h-10 shrink-0 rounded-md px-3 text-sm font-semibold text-txt"
              >
                Открыть
              </button>
            </>
          ) : (
            <span className="text-sm text-txt-3">Нажми на руну — тут будет её название и ветка</span>
          )}
        </div>
      </div>
      <Card title="Ключевые руны">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(46px,1fr))] justify-items-center gap-1">
          {keystones.map((p) => runeBtn(p, 42))}
        </div>
      </Card>
      <Card title="Ветки">
        <div className="flex flex-col gap-3">
          {trees.map((p) => (
            <div key={p.key}>
              <div className={cn("caps mb-1", p.color)}>{p.ru}</div>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(40px,1fr))] justify-items-center gap-1">
                {p.minor.map((c) => runeBtn(c, 36))}
              </div>
            </div>
          ))}
          {noTree.length > 0 && (
            <div>
              <div className="caps mb-1 text-txt-3">Вне веток</div>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(40px,1fr))] justify-items-center gap-1">
                {noTree.map((p) => runeBtn(p, 36))}
              </div>
            </div>
          )}
        </div>
      </Card>
    </>
  );
}
