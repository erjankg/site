// min: vx — single rune page (hash route #rune-<id>)
import { cn } from "@/lib/utils"; // min: E
import { useLang } from "@/i18n";
import { pickShort } from "@/components/DescText";
import { Button } from "@/components/ui/button"; // min: Z
import { Panel as Card } from "@/components/Panel"; // min: q
import { EmptyState } from "@/components/EmptyState"; // min: bl
import { GameIcon } from "@/components/GameIcon"; // min: be
import { BackLink } from "@/components/BackLink"; // min: kc
import { runes, runesById } from "@/data/catalog"; // min: on, Bd
import { RUNE_TREES } from "@/data/runeTrees"; // min: at
import { CompareButton } from "@/components/compare/CompareHost";
import { UsedBy } from "@/components/items/UsedBy";
import { PatchCompare } from "@/components/compare/PatchCompare";
import { findEnt } from "@/components/compare/shared";
import { DescText } from "@/components/DescText";

export function RunePage({ id: e, go: a }: { id: string; go: (route: string) => void }) {
  const n = runesById[e];
  if (!n) return <EmptyState title="Руна не найдена" action={<Button onClick={() => a("runes")}>К рунам</Button>} />;
  const t = RUNE_TREES.find((o) => o.key === n.tree);
  const s = runes.filter((o) => o.tree === n.tree && o.key === n.key && o.id !== n.id);
  const lang = useLang();

  return (
    <>
      <BackLink fallback="Руны" onFallback={() => a("runes")} />
      <Card>
        <div className="flex flex-wrap items-center gap-4">
          <GameIcon kind="runes" name={n.en} size={88} round />
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">{n.ru}</h1>
            <p className={cn("mt-1 text-base", t?.color ?? "text-txt-3")}>
              {t ? t.ru : n.key ? "любая ветка" : "вне веток"} · {n.key ? "ключевая руна" : "обычная руна"}
            </p>
            {n.short && <p className="mt-2 text-base text-txt-2">{pickShort(n.short, lang)}</p>}
            <CompareButton kind="runes" keyName={n.en} className="mt-2 !h-8" />
          </div>
        </div>
      </Card>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Card title="Описание">
            {n.desc.ru.length ? <DescText desc={n.desc} /> : <p className="text-base text-txt-2">Описания пока нет.</p>}
          </Card>
          <UsedBy title="Кто берёт" ids={n.used} total={n.usedN} />
          {findEnt("runes", n.en) && (
            <Card title="Изменения по патчам" subtitle="Выбери два патча: слева до, справа после">
              <PatchCompare kind="runes" ent={findEnt("runes", n.en)!} />
            </Card>
          )}
        </div>
        <Card inset title={n.key ? "Другие ключевые руны ветки" : "Другие руны ветки"}>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(64px,1fr))] gap-2">
            {s.map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => a(`rune-${o.id}`)}
                className="flex min-w-0 flex-col items-center gap-1 rounded-md p-1 text-center"
              >
                <span data-zoom="">
                  <GameIcon kind="runes" name={o.en} size={40} round patch />
                </span>
                <span className="line-clamp-2 h-8 w-full text-[11px] leading-4 text-txt-2">{o.ru}</span>
              </button>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}
