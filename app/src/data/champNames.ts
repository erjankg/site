// Официальные имена чемпионов Riot для нерусских языков (scripts/gen-champ-names.mjs).
// Русские имена — свои (roster/index.json), этот файл их не трогает.
import table from "./raw/champion-names.json";

const loose = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const COL: Record<string, number> = Object.fromEntries(table.langs.map((l, i) => [l, i]));
const BY = table.by as Record<string, number>;

/** Имя чемпиона на языке l по любому его написанию («LeeSin», «lee-sin», «Trynda»); не чемпион — undefined. */
export function champNameOf(s: string | null | undefined, l: string): string | undefined {
  if (!s) return undefined;
  const i = BY[loose(s)];
  return i == null ? undefined : table.names[i][COL[l] ?? 0];
}
