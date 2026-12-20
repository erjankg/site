import type * as React from "react";
// Stats table columns + row grid. min: si (columns), u5 (grid). Bundle line 1451.
import { type BaseStatKey } from "@/data/champBaseStats";

// min: si
export const STATS_COLUMNS: { key: BaseStatKey; label: string; icon: string; vis: string }[] = [
  { key: "hp", label: "Здоровье", icon: "hp", vis: "" },
  { key: "ad", label: "Сила атаки", icon: "ad", vis: "" },
  { key: "armor", label: "Броня", icon: "armor", vis: "" },
  { key: "mr", label: "Сопр. магии", icon: "mr", vis: "" },
  { key: "mana", label: "Мана", icon: "mana", vis: "" },
  { key: "as", label: "Скор. атаки", icon: "as", vis: "hidden sm:flex" },
  { key: "range", label: "Дальность", icon: "range", vis: "hidden sm:flex" },
  { key: "ms", label: "Скорость", icon: "ms", vis: "hidden sm:flex" },
  { key: "hpregen", label: "Реген здоровья", icon: "hp", vis: "hidden sm:flex" },
  { key: "mpregen", label: "Реген маны", icon: "mana", vis: "hidden sm:flex" },
];

// Сколько колонок статов влезает в ширину таблицы (первые 5 — всегда). Лишние справа прячутся, чтобы не было прокрутки вбок.
export function statsColsFor(width: number): number {
  if (width <= 0) return 10;
  const nameMin = width < 600 ? 110 : width < 900 ? 160 : 180;
  const colW = width < 900 ? 52 : 64; // колонка + промежуток
  return Math.min(10, Math.floor((width - 24 - nameMin) / colW));
}

export function statsGridStyle(n: number, wide: boolean): React.CSSProperties | undefined {
  if (!wide) return { gridTemplateColumns: "minmax(0,1fr) repeat(5,40px)" }; // компактная, как на телефоне
  return n < 10 ? { gridTemplateColumns: `minmax(150px,1.4fr) repeat(${n},minmax(44px,1fr))` } : undefined;
}

// min: u5
export const STATS_GRID =
  "grid grid-cols-[minmax(0,1fr)_repeat(5,40px)] sm:grid-cols-[minmax(120px,1.4fr)_repeat(10,minmax(44px,1fr))] lg:grid-cols-[minmax(160px,2fr)_repeat(10,minmax(56px,1fr))] items-center gap-x-1 sm:gap-x-2 lg:gap-x-3";
