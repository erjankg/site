// «Новый вид» — вариант дизайна на выбор Эржана (просьба 31.12: «прокачай стёкла, но в новых вкладках, отдельно»).
// Живёт рядом с текущим видом и переключается полосой сверху (LookBar.tsx). ТОЛЬКО в макете (VITE_LOCAL_IMG=1):
// на сайте LOOK_LAB = false → всегда «Сейчас», полосы нет, стили look.css в сборку сайта не попадают.
// После «да» Эржана: сделать новый вид основным (useNew() → true, класс nw на <html>), старые ветки и эту полосу удалить.
import { useSyncExternalStore } from "react";

export type LookTab = "now" | "new" | "audit";
export const LOOK_LAB = import.meta.env.VITE_LOCAL_IMG === "1";
const KEY = "wr-look-v1";

const read = (): LookTab => {
  if (!LOOK_LAB) return "now";
  const q = /[?&]look=(now|new|audit)\b/.exec(location.search + location.hash)?.[1] as LookTab | undefined;
  if (q) return q;
  try {
    const v = localStorage.getItem(KEY);
    if (v === "now" || v === "new") return v; // «Аудит» не запоминаем — открываем сразу сайт
  } catch {}
  return "new";
};
let tab: LookTab = read();
let look: "now" | "new" = tab === "now" ? "now" : "new";
const subs = new Set<() => void>();
const apply = () => document.documentElement.classList.toggle("nw", look === "new");
if (LOOK_LAB) apply();

export function setLookTab(t: LookTab) {
  tab = t;
  if (t !== "audit") {
    look = t;
    try {
      localStorage.setItem(KEY, t);
    } catch {}
  }
  apply();
  subs.forEach((f) => f());
}
const sub = (f: () => void) => {
  subs.add(f);
  return () => subs.delete(f);
};
export const useLookTab = () => useSyncExternalStore(sub, () => tab);
/** Новый вид включён? На сайте — всегда false. */
export const useNew = () => useSyncExternalStore(sub, () => LOOK_LAB && look === "new");
