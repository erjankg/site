// min: kx — страница предмета (hash #item-<id>). Внутри сайта предмет открывается окном (CompareHost),
// сюда приходят из поиска Google — поэтому здесь то же самое: статы, описание, сборка, когда менялся.
import { Button } from "@/components/ui/button"; // min: Z
import { Panel as Card } from "@/components/Panel"; // min: q
import { EmptyState } from "@/components/EmptyState"; // min: bl
import { GameIcon } from "@/components/GameIcon"; // min: be
import { StatIcon } from "@/components/StatIcon"; // min: cn
import { BackLink } from "@/components/BackLink"; // min: kc
import { StatText } from "@/components/StatText"; // min: b5
import { itemsById } from "@/data/catalog"; // min: Mn
import { STAT_FORMATTERS } from "@/data/statFormatters"; // min: vt
import { STAT_BY_KEY, STAT_TEXT_CLASS } from "@/data/statCatalog";
import { DescText } from "@/components/DescText";
import { ChangeHistory } from "@/live/ChangeHistory";
import { Tile } from "@/look/parts";
import { isHidden } from "@/nav/hidden";
import { loc } from "@/i18n";

export function ItemPage({ id: e, go: a }: { id: string; go: (route: string) => void }) {
  const n = itemsById[e];
  if (!n)
    return (
      <Card>
        <EmptyState title="Предмет не найден" action={<Button onClick={() => a("items")}>К предметам</Button>} />
      </Card>
    );
  const stats = Object.entries(n.stats ?? {}).filter(([k]) => STAT_FORMATTERS[k]);

  return (
    <>
      <BackLink fallback="Предметы" onFallback={() => a("items")} />
      {/* Шапка — «витрина», как у чемпа: иконка, имя, цена и статы плитками; сзади — свет от иконки */}
      <section aria-label={loc(n)} className="surface nw-hero nw-hero-page nw-ent">
        <span aria-hidden="true" className="nw-glow">
          <GameIcon kind="items" name={n.en} size={200} />
        </span>
        <div className="nw-hero-row">
          <GameIcon kind="items" name={n.en} size={64} />
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-2xl font-extrabold leading-tight tracking-tight">{loc(n)}</h1>
            {n.price ? (
              <p className="tnum mt-1 flex items-center gap-1.5 text-base font-semibold text-gold">
                <StatIcon stat="gold" size={16} />
                {n.price}
              </p>
            ) : null}
          </div>
        </div>
        {stats.length > 0 && (
          <dl className="nw-tiles" data-wrap="">
            {stats.map(([k, v]) => {
              const def = STAT_BY_KEY[STAT_FORMATTERS[k].stat];
              return (
                <Tile
                  key={k}
                  label={loc(def)}
                  tone={STAT_TEXT_CLASS[def?.color ?? ""]}
                  value={
                    <span className="inline-flex items-center gap-1.5">
                      <StatIcon stat={STAT_FORMATTERS[k].stat} size={16} />
                      {STAT_FORMATTERS[k].fmt(v!)}
                    </span>
                  }
                />
              );
            })}
          </dl>
        )}
      </section>
      <div className="grid gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
        <div className="flex min-w-0 flex-col gap-3 sm:gap-4">
          {(n.desc.ru.length > 0 || n.act) && (
            <Card title="Описание">
              {n.desc.ru.length > 0 && <DescText desc={n.desc} />}
              {n.act && (
                <div className={n.desc.ru.length > 0 ? "glass-inset mt-4 rounded-lg p-3" : "glass-inset rounded-lg p-3"}>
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
          )}
          <Card title="Изменения">
            <ChangeHistory kind="item" id={n.id} nameEn={n.en} />
          </Card>
        </div>
        <aside className="flex min-w-0 flex-col gap-3 sm:gap-4">
          {n.from?.length || n.into?.length ? (
            <Card title="Сборка">
              {n.from?.length ? <ItemRow label="Собирается из" ids={n.from} go={a} /> : null}
              {n.into?.length ? <ItemRow label="Входит в" ids={n.into} go={a} className={n.from?.length ? "mt-4" : ""} /> : null}
            </Card>
          ) : null}
          {/* Калькулятор пока скрыт от посетителей — кнопка на него тоже */}
          {!isHidden("calc") && (
            <Button variant="secondary" className="w-full" onClick={() => a("calc")}>
              Посчитать в калькуляторе
            </Button>
          )}
        </aside>
      </div>
    </>
  );
}

// Ряд предметов-ссылок: из чего собирается / во что входит. Ячейка та же, что в списке «Предметы».
function ItemRow({ label, ids, go, className }: { label: string; ids: string[]; go: (r: string) => void; className?: string }) {
  const list = ids.map((id) => itemsById[id]).filter(Boolean);
  if (!list.length) return null;
  return (
    <div className={className}>
      <p className="mb-2 text-sm text-txt-3">{label}</p>
      <div data-item-grid="" className="grid gap-x-2 gap-y-3">
        {list.map((s) => (
          <button key={s.id} type="button" data-item={s.id} title={loc(s)} onClick={() => go(`item-${s.id}`)} className="press flex min-w-0 flex-col items-center gap-1.5 rounded-md p-1 text-center">
            <span className="block overflow-hidden rounded-md" data-zoom="">
              <GameIcon kind="items" name={s.en} size={52} />
            </span>
            <span lang="ru" data-long={loc(s).split(/[\s-]+/).some((w) => w.length > 10) ? "" : undefined} className="line-clamp-3 w-full break-words text-xs leading-4 text-txt-2 [hyphens:auto]">
              {loc(s)}
            </span>
            {s.price ? (
              <span data-price="" className="tnum text-xs text-gold">
                {s.price}
              </span>
            ) : null}
          </button>
        ))}
      </div>
    </div>
  );
}
