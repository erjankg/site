// Варианты на выбор Эржану (01.01.2027, пп. 3, 4 и 6 аудита: «сделай как вариант тестовый, если не понравится — дам знать»).
// Живут только в макете (VITE_LOCAL_IMG=1), переключаются полоской сверху (TrialBar.tsx). На сайте всегда «now».
// Выбрал — победитель переезжает в обычные файлы, вся папка src/trial удаляется.
import { useSyncExternalStore } from "react";

export const TRIAL = import.meta.env.VITE_LOCAL_IMG === "1";
/** now — как сейчас; low — круглая лупа посередине нижней панели; top — лупа сверху, как в приложениях Музыка и Revolut. */
export type MenuTrial = "now" | "low" | "top";
/** new — страница чемпиона по образцу китайского приложения: один ряд вкладок, в каждом блоке лучшее и «Все». */
export type HeroTrial = "now" | "new";

function read<T extends string>(key: string, list: T[], def: T): T {
  if (!TRIAL) return list[0];
  try {
    const v = localStorage.getItem(key) as T | null;
    return v && list.includes(v) ? v : def;
  } catch {
    return def;
  }
}
let state = { menu: read<MenuTrial>("wr-trial-menu", ["now", "low", "top"], "low"), hero: read<HeroTrial>("wr-trial-hero", ["now", "new"], "new") };
const subs = new Set<() => void>();
const mark = () => document.documentElement.setAttribute("data-menu", state.menu === "now" ? "now" : "new");
if (typeof document !== "undefined") mark();

export function setTrial(p: Partial<typeof state>) {
  state = { ...state, ...p };
  try {
    for (const [k, v] of Object.entries(p)) localStorage.setItem(`wr-trial-${k}`, v);
  } catch {
    /* память закрыта — до перезагрузки */
  }
  mark();
  subs.forEach((f) => f());
}
export const useTrial = () =>
  useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => state,
  );
