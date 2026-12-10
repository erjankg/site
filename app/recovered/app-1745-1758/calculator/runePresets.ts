// Раскладка рун по веткам + рекомендуемая страница рун из гайда.
import { RUNES } from "@/data/runes"; // min: on — [{ id, en, ru, tree, key?: boolean }]
import { RUNE_TREES } from "@/data/runes"; // min: at — [{ key, ru }]
import { GUIDES } from "./buildPresets"; // min: z5

export type RunePage = {
  key: string | null;
  primary: string;
  rows: (string | null)[];
  secondary: string;
  extra: string | null;
};

// min: X5 — ключевые руны
export const KEYSTONES = RUNES.filter((e) => e.key);

// min: jd — обычные руны ветки
export const treeRunes = (tree: string) => RUNES.filter((a) => a.tree === tree && !a.key);

// min: U5 — руны ветки, разбитые на 3 ряда «по порядку» (демо-раскладка)
export const treeRows = (tree: string) => {
  const a = treeRunes(tree);
  const n = Math.ceil(a.length / 3);
  return [a.slice(0, n), a.slice(n, 2 * n), a.slice(2 * n)];
};

// min: Xm — страница рун по гайду чемпиона
export function recommendedRunes(champ: string): RunePage {
  const names = (GUIDES[champ]?.guide?.runes ?? []).map((f: { en: string }) => f.en.toLowerCase());
  const has = (f: { en: string }) => names.includes(f.en.toLowerCase());
  const key = KEYSTONES.find(has)?.id ?? null;
  const counts = RUNE_TREES.map((f) => ({ t: f.key, n: treeRunes(f.key).filter(has).length })).sort(
    (f, v) => v.n - f.n,
  );
  const primary = counts[0]?.n ? counts[0].t : "Domination";
  const secondary =
    counts.find((f) => f.t !== primary && f.n)?.t ?? RUNE_TREES.find((f) => f.key !== primary)!.key;
  const rows = treeRows(primary).map((f) => f.find(has)?.id ?? null);
  const extra = treeRunes(secondary).find(has)?.id ?? null;
  return { key, primary, rows, secondary, extra };
}
