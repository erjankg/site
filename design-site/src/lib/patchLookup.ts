// Lookup of patch changes by name. Source: index.html line ~942 (Eg, jp, H4, j4, z4, X4, zp, Ks).
import { patchLog, type ChangeType, type PatchChange } from "@/data/patch73";

// min: Eg
export const normalizeName = (e: string) => e.toLowerCase().replace(/[^a-z0-9]/g, "");

// min: jp
const indexByName = (list: PatchChange[]) =>
  Object.fromEntries(list.map((a) => [normalizeName(a.en), a])) as Record<string, PatchChange>;

// min: H4 — normalized patch-log name -> champion id used by the rest of the app
const CHAMPION_ID_ALIASES: Record<string, string> = {
  nunuwillump: "nunu",
  wukong: "monkeyking",
  renataglasc: "renata",
};

// min: j4
const championChanges = Object.fromEntries(
  Object.entries(indexByName(patchLog.champions)).map(([e, a]) => [CHAMPION_ID_ALIASES[e] ?? e, a]),
) as Record<string, PatchChange>;
// min: z4
const itemChanges = indexByName(patchLog.items);
// min: X4
const runeChanges = indexByName(patchLog.runes);

export type PatchKind = "champions" | "items" | "runes";

// min: zp
export const getPatchChange = (kind: PatchKind, name: string): PatchChange | null =>
  (kind === "champions" ? championChanges : kind === "items" ? itemChanges : runeChanges)[normalizeName(name)] ?? null;

// min: Ks
export const CHANGE_TYPE_LABEL: Record<ChangeType, string> = {
  new: "Новое",
  buff: "Усилено",
  nerf: "Ослаблено",
  adjust: "Изменено",
};
