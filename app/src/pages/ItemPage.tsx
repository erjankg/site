// min: kx — single item page (hash route #item-<id>)
import { Button } from "@/components/ui/button"; // min: Z
import { Panel as Card } from "@/components/Panel"; // min: q
import { EmptyState } from "@/components/EmptyState"; // min: bl
import { GameIcon } from "@/components/GameIcon"; // min: be
import { StatIcon } from "@/components/StatIcon"; // min: cn
import { BackLink } from "@/components/BackLink"; // min: kc
import { StatText } from "@/components/StatText"; // min: b5
import { ItemStat } from "@/components/items/ItemStat"; // min: w5
import { items, itemsById } from "@/data/catalog"; // min: va, Mn
import { ITEM_CATEGORY_LABEL } from "@/data/itemCategories"; // min: xm
import { STAT_FORMATTERS } from "@/data/statFormatters"; // min: vt
import { CompareButton } from "@/components/compare/CompareHost";
import { UsedBy } from "@/components/items/UsedBy";
import { DescText } from "@/components/DescText";

export function ItemPage({ id: e, go: a }: { id: string; go: (route: string) => void }) {
  const n = itemsById[e];
  if (!n)
    return <EmptyState title="Предмет не найден" action={<Button onClick={() => a("items")}>К предметам</Button>} />;
  const similar = items.filter((s) => s.cat === n.cat && s.id !== n.id && s.usedN > 0).slice(0, 8);

  return (
    <>
      <BackLink fallback="Предметы" onFallback={() => a("items")} />
      <Card>
        <div className="flex flex-wrap items-start gap-4">
          <GameIcon kind="items" name={n.en} size={80} />
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">{n.ru}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {n.price ? (
                <span className="tnum inline-flex h-8 items-center gap-1.5 rounded-sm bg-gold/15 px-2.5 font-semibold text-gold">
                  <StatIcon stat="gold" size={16} />
                  {n.price}
                </span>
              ) : null}
              <span className="inline-flex h-8 items-center rounded-sm border border-line px-2.5 text-sm text-txt-2">
                {ITEM_CATEGORY_LABEL[n.cat]}
              </span>
              <CompareButton kind="items" keyName={n.en} className="!h-8" />
              {n.demo && (
                <span className="inline-flex h-8 items-center rounded-sm border border-dashed border-line-strong px-2.5 text-xs text-txt-3">
                  часть цифр — демо
                </span>
              )}
            </div>
          </div>
        </div>
      </Card>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Card title="Статы">
            {n.stats && Object.keys(n.stats).length ? (
              <div className="flex flex-col gap-2.5">
                {Object.entries(n.stats).map(([s, o]) => STAT_FORMATTERS[s] && <ItemStat key={s} k={s} v={o!} />)}
              </div>
            ) : (
              <p className="text-base text-txt-2">Без прибавки к характеристикам.</p>
            )}
            {n.desc.ru.length > 0 && <DescText desc={n.desc} className="mt-4 border-t border-line pt-4" />}
            {n.act && (
              <div className="mt-4 rounded-lg border border-line p-3">
                <p className="text-sm text-txt-3">
                  Активный эффект · {n.act.n}
                  {n.act.cd ? ` · перезарядка ${n.act.cd} с` : ""}
                </p>
                <p className="mt-1 text-base">
                  <StatText text={n.act.d} />
                </p>
              </div>
            )}
          </Card>
          {(n.from?.length || n.into?.length) ? (
            <Card title="Сборка">
              {n.from?.length ? <ItemRow label="Собирается из" ids={n.from} go={a} /> : null}
              {n.into?.length ? <ItemRow label="Входит в" ids={n.into} go={a} className={n.from?.length ? "mt-4" : ""} /> : null}
            </Card>
          ) : null}
          <UsedBy title="Кто собирает" ids={n.used} total={n.usedN} />
        </div>
        <aside className="flex flex-col gap-6">
          <Card inset title="Похожие" subtitle={ITEM_CATEGORY_LABEL[n.cat]}>
            <div className="grid grid-cols-4 gap-2">
              {similar.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  title={s.ru}
                  onClick={() => a(`item-${s.id}`)}
                  className="flex flex-col items-center gap-1 rounded-md p-1"
                >
                  <GameIcon kind="items" name={s.en} size={48} />
                  <span className="line-clamp-2 h-7 w-full text-center text-[10px] leading-[14px] text-txt-3">{s.ru}</span>
                </button>
              ))}
            </div>
          </Card>
          <Card inset title="Инструменты">
            <Button variant="secondary" className="w-full justify-start" onClick={() => a("calc")}>
              Посчитать в калькуляторе
            </Button>
          </Card>
        </aside>
      </div>
    </>
  );
}

// Ряд предметов-ссылок: из чего собирается / во что входит
function ItemRow({ label, ids, go, className }: { label: string; ids: string[]; go: (r: string) => void; className?: string }) {
  const list = ids.map((id) => itemsById[id]).filter(Boolean);
  if (!list.length) return null;
  return (
    <div className={className}>
      <p className="mb-2 text-sm text-txt-3">{label}</p>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(72px,1fr))] gap-2">
        {list.map((s) => (
          <button key={s.id} type="button" title={s.ru} onClick={() => go(`item-${s.id}`)} className="flex min-w-0 flex-col items-center gap-1 rounded-md p-1">
            <GameIcon kind="items" name={s.en} size={48} />
            <span className="line-clamp-2 h-7 w-full text-center text-[10px] leading-[14px] text-txt-3">{s.ru}</span>
            {s.price ? <span className="tnum text-[11px] text-gold">{s.price}</span> : null}
          </button>
        ))}
      </div>
    </div>
  );
}
