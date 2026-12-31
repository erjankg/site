// min: fx — Items catalog page (hash route #items)
import { useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Info } from "lucide-react"; // min: Vp
import { SectionHeader as PageHeader } from "@/components/SectionHeader"; // min: wa
import { Panel as Card } from "@/components/Panel"; // min: q
import { FilterChip as Chip } from "@/components/FilterChip"; // min: Ad
import { EmptyState } from "@/components/EmptyState"; // min: bl
import { SearchField } from "@/components/SearchField";
import { normalizeSearch } from "@/lib/normalizeSearch"; // min: ca
import { catalog, items, itemsById, type ItemCategory } from "@/data/catalog"; // min: va, Mn
import { ITEM_CATEGORY_TABS } from "@/data/itemCategories"; // min: rx
import { ItemCell } from "@/components/items/ItemCell"; // min: bx
import { ItemTooltip, type ItemTooltipHandle } from "@/components/items/ItemTooltip"; // min: wx
import { useNarrow } from "@/look/parts";

export function ItemsPage({ go: e }: { go: (route: string) => void }) {
  const [cat, setCat] = useState<ItemCategory>("AD");
  const [query, setQuery] = useState("");
  const [desc, setDesc] = useState(true); // дорогие сверху; повторный тап по активной категории разворачивает
  const counts = useMemo(() => {
    const l: Record<string, number> = { all: items.length };
    for (const d of items) l[d.cat === "Чары" ? "AP" : d.cat] = (l[d.cat === "Чары" ? "AP" : d.cat] ?? 0) + 1;
    return l;
  }, []);
  const list = useMemo(() => {
    const l = normalizeSearch(query);
    const sel = items.filter((d) =>
      l ? normalizeSearch(d.ru).includes(l) || normalizeSearch(d.en).includes(l) : (d.cat === "Чары" ? "AP" : d.cat) === cat,
    );
    const byPrice = (a: (typeof sel)[number], b: (typeof sel)[number]) => {
      if (a.price == null && b.price == null) return 0;
      if (a.price == null) return 1;
      if (b.price == null) return -1;
      return desc ? b.price - a.price : a.price - b.price;
    };
    // Сначала всегда полноценные предметы, ниже разделитель и компоненты (кусочки: basic/epic).
    // Сортировка «дорогие ↓ / дешёвые ↑» работает внутри каждой группы отдельно.
    const isComp = (d: (typeof sel)[number]) => d.tier === "basic" || d.tier === "epic";
    return { full: sel.filter((d) => !isComp(d)).sort(byPrice), comps: sel.filter(isComp).sort(byPrice) };
  }, [cat, query, desc]);
  const tip = useRef<ItemTooltipHandle>(null);
  // полные названия видов — только если влезают в сам ряд (на узком планшете ряд уже, чем на большом телефоне)
  const [catRow, tight] = useNarrow<HTMLDivElement>(530);

  return (
    <>
      <PageHeader
        title="Предметы"
        subtitle={`${items.length} предметов · официальные названия · сначала то, что чаще собирают. Клик — страница предмета.`}
      />
      <div className="sticky top-[var(--sticky-top)] z-[6]">
        <div className="surface flex flex-col gap-1 rounded-lg p-1 shadow-raised">
          <SearchField value={query} onValueChange={setQuery} label="Поиск предмета" placeholder="Найти предмет…" />
          <div ref={catRow} role="group" aria-label="Категория" data-tray="" className="grid grid-cols-5 gap-0.5 sm:flex sm:flex-wrap sm:gap-1.5">
            {ITEM_CATEGORY_TABS.map((l) => (
              <Chip
                key={l.key}
                className="!h-9 !w-full !flex-row !items-center !justify-center !px-0 !text-xs whitespace-nowrap sm:!w-auto sm:!px-3 sm:!text-sm"
                active={cat === l.key}
                onClick={() => (cat === l.key ? setDesc((v) => !v) : setCat(l.key))}
              >
                <span>{tight ? l.short : l.label}</span>
                {cat !== l.key && <span className="tnum hidden pl-1 text-sm opacity-60 md:inline">{counts[l.key] ?? 0}</span>}
                {cat === l.key && (desc ? <ArrowDown className="ml-0.5 inline size-3.5 shrink-0" /> : <ArrowUp className="ml-0.5 inline size-3.5 shrink-0" />)}
              </Chip>
            ))}
          </div>
        </div>
      </div>
      <Card>
        {list.full.length + list.comps.length ? (
          <div
            data-item-grid=""
            className="grid grid-cols-4 gap-x-2 gap-y-3 min-[420px]:grid-cols-5 sm:grid-cols-[repeat(auto-fill,minmax(72px,1fr))]"
            onPointerOver={(l) => {
              if (l.pointerType !== "mouse") return;
              const onBadge = !!(l.target as HTMLElement).closest("[role=button][aria-label]");
              const d = onBadge ? null : (l.target as HTMLElement).closest<HTMLElement>("[data-item]");
              d ? tip.current?.show(itemsById[d.dataset.item!], d) : tip.current?.hide();
            }}
            onPointerLeave={() => tip.current?.hide()}
          >
            {list.full.map((l) => (
              <ItemCell key={l.id} it={l} go={e} />
            ))}
            {list.comps.length > 0 && (
              <div role="separator" className={"col-span-full flex items-center gap-3 " + (list.full.length ? "pt-3" : "")}>
                <span className="shrink-0 text-xs font-semibold text-txt-3">Компоненты · {list.comps.length}</span>
                <span className="h-px flex-1 bg-line" />
              </div>
            )}
            {list.comps.map((l) => (
              <ItemCell key={l.id} it={l} go={e} />
            ))}
          </div>
        ) : (
          <EmptyState title="Ничего не нашлось" hint="Попробуй другое название." />
        )}
      </Card>
      <p className="flex items-start gap-2 text-sm text-txt-3">
        <Info className="mt-0.5 size-4 shrink-0" />
        Цены, характеристики и описания — из игровых данных Tencent, патч {catalog.patch}. Обновляются каждую ночь.
      </p>
      <ItemTooltip ref={tip} />
    </>
  );
}
