// Раскладка рун по веткам + стартовая страница рун (пустая — см. buildPresets.ts).
import { runes as RUNES } from "@/data/catalog"; // min: on
import { RUNE_TREES } from "@/data/runeTrees"; // min: at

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

// min: U5 — руны ветки по 3 рядам, как в игре (ряд и порядок — из данных Tencent)
export const treeRows = (tree: string) => {
  const a = treeRunes(tree);
  return [0, 1, 2].map((r) => a.filter((x) => x.row === r).sort((x, y) => x.order - y.order));
};

// min: Xm — стартовая страница рун: ветки по умолчанию, руны не выбраны
export function recommendedRunes(_champ: string): RunePage {
  const primary = "Domination";
  const secondary = RUNE_TREES.find((f) => f.key !== primary)!.key;
  return { key: null, primary, rows: treeRows(primary).map(() => null), secondary, extra: null };
}
