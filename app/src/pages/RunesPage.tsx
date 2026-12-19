// min: yx — runes catalog page (hash route #runes). Keystones on top, then minor runes per tree.
// Нажатие на руну открывает окно с описанием и изменениями (и на ПК, и на телефоне).
import { cn } from "@/lib/utils"; // min: E
import { SectionHeader as PageHeader } from "@/components/SectionHeader"; // min: wa
import { Panel as Card } from "@/components/Panel"; // min: q
import { GameIcon } from "@/components/GameIcon"; // min: be
import { runes, type CatalogRune } from "@/data/catalog"; // min: on
import { RUNE_TREES } from "@/data/runeTrees"; // min: at
import { openQuick } from "@/lib/compareBus";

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
      title={p.ru}
      // окно с описанием и изменениями — и на ПК, и на телефоне (страница руны — только для Google)
      onClick={() => openQuick({ kind: "runes", id: p.id })}
      className="press grid place-items-center rounded-pill p-0.5"
    >
      <GameIcon kind="runes" name={p.en} size={c} round patch />
    </button>
  );

  return (
    <>
      <PageHeader title="Руны" subtitle="Как в игре: ключевые сверху, ветки ниже. Нажми на руну — откроется её описание." />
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
