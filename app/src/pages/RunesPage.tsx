// min: yx — runes catalog page (hash route #runes). Keystones on top, then minor runes per tree.
// Нажатие на руну открывает окно с описанием и изменениями (и на ПК, и на телефоне).
import { soft } from "@/lib/soft";
import { cn } from "@/lib/utils"; // min: E
import { SectionHeader as PageHeader } from "@/components/SectionHeader"; // min: wa
import { Panel as Card } from "@/components/Panel"; // min: q
import { GameIcon } from "@/components/GameIcon"; // min: be
import { runes, type CatalogRune } from "@/data/catalog"; // min: on
import { RUNE_TREES } from "@/data/runeTrees"; // min: at
import { openQuick } from "@/lib/compareBus";
import { loc } from "@/i18n";

// Build signature is `function yx(e)` — props received but unused.
export function RunesPage(_props: { go?: (route: string) => void }) {
  const trees = RUNE_TREES.map((p) => ({
    ...p,
    minor: runes.filter((c) => c.tree === p.key && !c.key).sort((a, b) => a.order - b.order),
  }));
  const keystones = runes.filter((p) => p.key); // ключевые — общие для всех веток
  const noTree = runes.filter((p) => !p.tree && !p.key);

  const runeBtn = (p: CatalogRune, c: number) => (
    <button
      key={p.id}
      type="button"
      title={loc(p)}
      // окно с описанием и изменениями — и на ПК, и на телефоне (страница руны — только для Google)
      onClick={() => openQuick({ kind: "runes", id: p.id })}
      className="press flex w-full flex-col items-center gap-1 rounded-md p-0.5"
    >
      <GameIcon kind="runes" name={p.en} size={c} round patch />
      <span lang="ru" data-rune-name="" className="line-clamp-2 w-full break-words text-center text-xs leading-4 text-txt-2">
        {soft(loc(p))}
      </span>
    </button>
  );

  return (
    <>
      <PageHeader title="Руны" subtitle="Как в игре: ключевые сверху, ветки ниже. Нажми на руну — откроется её описание." />
      <Card title="Ключевые руны">
        <div data-key-runes="" className="grid grid-cols-[repeat(auto-fill,minmax(84px,1fr))] justify-items-center gap-x-2 gap-y-3">
          {keystones.map((p) => runeBtn(p, 42))}
        </div>
      </Card>
      <Card title="Ветки">
        <div className="flex flex-col gap-3">
          {trees.map((p) => (
            <div key={p.key}>
              <div className={cn("caps mb-1", p.color)}>{loc(p)}</div>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(84px,1fr))] justify-items-center gap-x-2 gap-y-3">
                {p.minor.map((c) => runeBtn(c, 36))}
              </div>
            </div>
          ))}
          {noTree.length > 0 && (
            <div>
              <div className="caps mb-1 text-txt-3">Вне веток</div>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(84px,1fr))] justify-items-center gap-x-2 gap-y-3">
                {noTree.map((p) => runeBtn(p, 36))}
              </div>
            </div>
          )}
        </div>
      </Card>
    </>
  );
}
