// Шина событий: любой значок патча или кнопка «Сравнить» открывает общие окна (их рисует CompareHost в Shell).
import type { DiffKind } from "@/lib/patchHistory";

export type CompareMode = "patch" | "other";
export interface EntRef {
  kind: DiffKind;
  key: string; // ключ для historyOf: id чемпиона / английское имя предмета и руны
}

export const openPatchInfo = (ref: EntRef) => window.dispatchEvent(new CustomEvent("wr-patch-info", { detail: ref }));
export const openCompare = (ref: EntRef, mode: CompareMode = "other") =>
  window.dispatchEvent(new CustomEvent("wr-compare", { detail: { ...ref, mode } }));
