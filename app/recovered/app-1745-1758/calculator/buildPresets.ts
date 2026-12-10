// Рекомендуемая сборка из гайда чемпиона + подписи слотов сборки.
// Источник: index.html v43, строка ~1745 (начало модуля после портала предыдущего компонента).
import { guidesByChamp } from "@/data/guides"; // min: fc (здесь алиас z5)
import { ITEM_LIST } from "@/data/items"; // min: va — [{ id, en, ... }]
import { ITEMS } from "@/data/items"; // min: Mn — Record<id, { en, ru, cat, ... }>

// min: z5
export const GUIDES = guidesByChamp;

// min: M9 — en (lowercase) → id предмета
export const ITEM_ID_BY_EN: Record<string, string> = Object.fromEntries(
  ITEM_LIST.map((e) => [e.en.toLowerCase(), e.id]),
);

export type BuildSlots = (string | null)[]; // 7 слотов: ботинки, 1..5, активка

// min: Hd — финальная сборка из первого билда гайда: [ботинки, 5 предметов, активка=null]
export function recommendedBuild(champ: string): BuildSlots {
  const finalBuild = GUIDES[champ]?.guide?.builds?.[0]?.items?.finalBuild ?? [];
  const ids = [
    ...new Set(finalBuild.map((c: { en: string }) => ITEM_ID_BY_EN[c.en.toLowerCase()]).filter(Boolean)),
  ] as string[];
  const boots = ids.find((c) => ITEMS[c]?.cat === "Ботинки") ?? null;
  const rest = ids.filter((c) => c !== boots).slice(0, 5);
  return [boots, ...rest, ...Array(5 - rest.length).fill(null), null];
}

// min: Uo — подписи слотов
export const SLOT_LABELS = ["Ботинки", "1", "2", "3", "4", "5", "Активка"];
