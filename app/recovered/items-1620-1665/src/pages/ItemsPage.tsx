// min: fx — Items catalog page (hash route #items)
import { useMemo, useRef, useState } from "react";
import { Info } from "lucide-react"; // min: Vp — exact lucide icon unverified
import { PageHeader } from "@/components/PageHeader"; // min: wa
import { Card } from "@/components/ui/Card"; // min: q
import { Chip } from "@/components/Chip"; // min: Ad (toggle chip with `active`)
import { EmptyState } from "@/components/EmptyState"; // min: bl
import { normalizeSearch } from "@/lib/search"; // min: ca
import { items, itemsById, type ItemCategory } from "@/data/catalog"; // min: va, Mn
import { ITEM_CATEGORY_TABS } from "@/data/itemCategories"; // min: rx
import { ItemCell } from "@/components/items/ItemCell"; // min: bx
import { ItemTooltip, type ItemTooltipHandle } from "@/components/items/ItemTooltip"; // min: wx

export function ItemsPage({ go: e }: { go: (route: string) => void }) {
  const [cat, setCat] = useState<ItemCategory>("AD");
  const query = ""; // search box removed; constant kept in build
  const counts = useMemo(() => {
    const l: Record<string, number> = { all: items.length };
    for (const d of items) l[d.cat] = (l[d.cat] ?? 0) + 1;
    return l;
  }, []);
  const list = useMemo(() => {
    const l = normalizeSearch(query);
    return items.filter((d) =>
      l ? normalizeSearch(d.ru).includes(l) || normalizeSearch(d.en).includes(l) : d.cat === cat,
    );
  }, [cat, query]);
  const tip = useRef<ItemTooltipHandle>(null);

  return (
    <>
      <PageHeader
        title="Предметы"
        subtitle={`${items.length} предметов · официальные названия · сначала то, что чаще собирают. Клик — страница предмета.`}
      />
      <div className="sticky top-[var(--sticky-top)] z-[6]">
        <div className="surface rounded-lg p-1 shadow-raised">
          <div role="group" aria-label="Категория" className="grid grid-cols-7 gap-0.5 sm:flex sm:flex-wrap sm:gap-1.5">
            {ITEM_CATEGORY_TABS.map((l) => (
              <Chip
                key={l.key}
                className="!h-9 !w-full !px-0 !text-[11.5px] sm:!w-auto sm:!px-3 sm:!text-sm"
                active={cat === l.key}
                onClick={() => setCat(l.key)}
              >
                <span className="sm:hidden">{l.short}</span>
                <span className="hidden sm:inline">{l.label}</span>
                <span className="tnum hidden pl-1 text-sm opacity-60 sm:inline">{counts[l.key] ?? 0}</span>
              </Chip>
            ))}
          </div>
        </div>
      </div>
      <Card>
        {list.length ? (
          <div
            data-item-grid=""
            className="grid grid-cols-4 gap-x-2 gap-y-3 min-[420px]:grid-cols-5 sm:grid-cols-[repeat(auto-fill,minmax(84px,1fr))]"
            onPointerOver={(l) => {
              if (l.pointerType !== "mouse") return;
              const d = (l.target as HTMLElement).closest<HTMLElement>("[data-item]");
              d ? tip.current?.show(itemsById[d.dataset.item!], d) : tip.current?.hide();
            }}
            onPointerLeave={() => tip.current?.hide()}
          >
            {list.map((l) => (
              <ItemCell key={l.id} it={l} go={e} />
            ))}
          </div>
        ) : (
          <EmptyState title="Ничего не нашлось" hint="Попробуй другое название." />
        )}
      </Card>
      <p className="flex items-start gap-2 text-sm text-txt-3">
        <Info className="mt-0.5 size-4 shrink-0" />
        Цена и статы есть пока у {items.filter((l) => l.stats).length} предметов (из калькулятора). Остальные цифры
        подключатся из админки. Категория у части предметов определена по тому, кто их собирает, — помечено на
        странице предмета.
      </p>
      <ItemTooltip ref={tip} />
    </>
  );
}
