// min: vx — страница руны (hash #rune-<id>). Внутри сайта руна открывается окном (CompareHost),
// сюда приходят из поиска Google — поэтому здесь то же самое: описание, когда менялась, соседи по ветке.
import { soft } from "@/lib/soft";
import { cn } from "@/lib/utils"; // min: E
import { useLang, loc } from "@/i18n";
import { pickDesc, pickShort, DescText } from "@/components/DescText";
import { Button } from "@/components/ui/button"; // min: Z
import { Panel as Card } from "@/components/Panel"; // min: q
import { EmptyState } from "@/components/EmptyState"; // min: bl
import { GameIcon } from "@/components/GameIcon"; // min: be
import { BackLink } from "@/components/BackLink"; // min: kc
import { runes, runesById } from "@/data/catalog"; // min: on, Bd
import { RUNE_TREES } from "@/data/runeTrees"; // min: at
import { ChangeHistory } from "@/live/ChangeHistory";

export function RunePage({ id: e, go: a }: { id: string; go: (route: string) => void }) {
  const lang = useLang();
  const n = runesById[e];
  if (!n)
    return (
      <Card>
        <EmptyState title="Руна не найдена" action={<Button onClick={() => a("runes")}>К рунам</Button>} />
      </Card>
    );
  const t = RUNE_TREES.find((o) => o.key === n.tree);
  const same = runes.filter((o) => o.tree === n.tree && o.key === n.key && o.id !== n.id);
  const full = pickDesc(n.desc, lang).length > 0;

  return (
    <>
      <BackLink fallback="Руны" onFallback={() => a("runes")} />
      <section aria-label={loc(n)} className="surface nw-hero nw-hero-page nw-ent">
        <span aria-hidden="true" className="nw-glow">
          <GameIcon kind="runes" name={n.en} size={200} round />
        </span>
        <div className="nw-hero-row">
          <GameIcon kind="runes" name={n.en} size={64} round />
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-2xl font-extrabold leading-tight tracking-tight">{loc(n)}</h1>
            <p className={cn("mt-1 text-[13px] font-medium", t?.color ?? "text-txt-2")}>
              {t ? loc(t) : n.key ? "любая ветка" : "вне веток"} · {n.key ? "ключевая руна" : "обычная руна"}
            </p>
          </div>
        </div>
      </section>
      <div className="grid gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <div className="flex min-w-0 flex-col gap-3 sm:gap-4">
          <Card title="Описание">
            {n.short && <p className="text-base font-medium leading-relaxed">{pickShort(n.short, lang)}</p>}
            {full ? <DescText desc={n.desc} className={n.short ? "mt-2" : undefined} /> : !n.short && <p className="text-base text-txt-2">Описания пока нет.</p>}
          </Card>
          <Card title="Изменения">
            <ChangeHistory kind="rune" id={n.id} nameEn={n.en} />
          </Card>
        </div>
        {same.length > 0 && (
          <Card title={n.key ? "Другие ключевые руны" : `Ещё в ветке${t ? ` «${loc(t)}»` : ""}`}>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(84px,1fr))] justify-items-center gap-x-2 gap-y-3">
              {same.map((o) => (
                <button key={o.id} type="button" title={loc(o)} onClick={() => a(`rune-${o.id}`)} className="press flex w-full flex-col items-center gap-1 rounded-md p-0.5">
                  <GameIcon kind="runes" name={o.en} size={42} round patch />
                  <span lang="ru" data-rune-name="" className="line-clamp-2 w-full break-words text-center text-xs leading-4 text-txt-2">
                    {soft(loc(o))}
                  </span>
                </button>
              ))}
            </div>
          </Card>
        )}
      </div>
    </>
  );
}
