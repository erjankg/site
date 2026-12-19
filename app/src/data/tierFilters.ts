// Фильтры тир-листов предметов и рун (общие для «Мета» и «Свой»).
import { items, runes, type CatalogItem, type CatalogRune } from "@/data/catalog";

export type CatalogKind = "items" | "runes";

export const ITEM_FILTERS = [
  { key: "all", label: "Все" },
  { key: "AD", label: "AD" },
  { key: "AP", label: "AP" },
  { key: "Защита", label: "Защита" },
  { key: "Поддержка", label: "Поддержка" },
  { key: "Ботинки", label: "Ботинки" },
  { key: "Чары", label: "Чары" },
  { key: "Прочее", label: "Прочее" },
] as const;

// Мейн — ключевые руны (главная руна ветки), доп — остальные.
export const RUNE_FILTERS = [
  { key: "all", label: "Все" },
  { key: "main", label: "Мейн (ключевые)" },
  { key: "extra", label: "Доп" },
] as const;

export const filtersOf = (kind: CatalogKind) => (kind === "items" ? ITEM_FILTERS : RUNE_FILTERS);

export function entriesOf(kind: CatalogKind, filter: string): (CatalogItem | CatalogRune)[] {
  if (kind === "items") return items.filter((i) => filter === "all" || i.cat === filter);
  return runes.filter((r) => filter === "all" || (filter === "main" ? r.key : !r.key));
}
