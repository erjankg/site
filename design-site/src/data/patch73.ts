// Patch-change log 7.3 – 7.3f (champions / items / runes / system / notes).
// Source: index.html lines ~918–942 (vars E4, M4, T4, I4, C4, D4, N4, G4, L4, il, Ca).
// Data transcribed verbatim to ./raw/patch-7.3.json (same shape as L4).
import patchData from "./raw/patch-7.3.json";

export type ChangeType = "new" | "buff" | "nerf" | "adjust";

// Element shape of I4 (champions), C4 (items), D4 (runes)
export interface PatchChange {
  en: string;
  ru: string;
  type: ChangeType;
  patch: string; // patch of the LAST change in range, e.g. "7.3d"
  summary_ru: string;
  details: string[]; // each prefixed "7.3x: "
  source: string; // page of the last change
  sources: string[]; // all patch pages where the object changed
}

// Element shape of N4
export interface SystemChange {
  title_ru: string;
  summary_ru: string;
  patch: string;
  source: string;
}

// min: L4
export interface PatchLog {
  patch: string; // min: E4 = "7.3f"
  range: string[]; // min: M4 = ["7.3","7.3f"]
  fetched: string; // min: T4 = "2026-11-15"
  champions: PatchChange[]; // min: I4 (85 entries)
  items: PatchChange[]; // min: C4 (88 entries)
  runes: PatchChange[]; // min: D4 (8 entries)
  system: SystemChange[]; // min: N4 (18 entries)
  notes: string[]; // min: G4 (11 entries)
}

// min: il (alias Ca also points to the same object)
export const patchLog = patchData as PatchLog;
export default patchLog;
