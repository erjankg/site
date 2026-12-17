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

// Быстрый просмотр предмета/руны (окно на ПК вместо перехода на страницу).
export interface QuickRef {
  kind: "items" | "runes";
  id: string;
}
export const openQuick = (ref: QuickRef) => window.dispatchEvent(new CustomEvent("wr-quick", { detail: ref }));
// ПК = есть мышь и точный указатель. На телефоне окно не открываем — там переход на страницу.
export const isDesktop = () =>
  typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
