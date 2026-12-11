import { type ItemCategory } from "./catalog";

// min: rx — category tabs on the Items page
export const ITEM_CATEGORY_TABS: { key: ItemCategory; label: string; short: string }[] = [
  { key: "AD", label: "Физические", short: "Физ." },
  { key: "AP", label: "Магические", short: "Маг." },
  { key: "Защита", label: "Защитные", short: "Защ." },
  { key: "Поддержка", label: "Поддержка", short: "Сапп." },
  { key: "Ботинки", label: "Ботинки", short: "Бот." },
  { key: "Чары", label: "Чары", short: "Чары" },
  { key: "Прочее", label: "Без категории", short: "Др." },
];

// min: xm — category label on the Item page
export const ITEM_CATEGORY_LABEL: Record<ItemCategory, string> = {
  AD: "Физический",
  AP: "Магический",
  Защита: "Защитный",
  Поддержка: "Поддержка",
  Ботинки: "Ботинки",
  Чары: "Чары для ботинок",
  Прочее: "Прочее",
};
