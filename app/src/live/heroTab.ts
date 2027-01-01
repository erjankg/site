// Вкладка страницы чемпиона. Живёт в адресе (#hero-10001:stats): обновил страницу или прислал ссылку — открыта та же.
// Выбранная рукой открывается и у следующего чемпиона; из «Статов» и «Патча» чемпион открывается сразу на нужной вкладке.
import { useCallback, useEffect } from "react";
import { lastPick, setLastPick, useKept } from "@/lib/navMemory";

export type HeroTab = "wr" | "skills" | "stats" | "patch";
const ALL: string[] = ["wr", "skills", "stats", "patch"];

/** given — вкладка из адреса, def — с какой страница начинается. */
export function useHeroTab(given: string | undefined, def: HeroTab) {
  const [tab, set] = useKept<HeroTab>("heroTab", () => (given && ALL.includes(given) ? (given as HeroTab) : lastPick<HeroTab>("heroTab") ?? def));
  useEffect(() => {
    const base = location.hash.split("?")[0].split(":")[0];
    const want = tab === def ? base : `${base}:${tab}`;
    if (location.hash !== want) history.replaceState(history.state, "", want);
  }, [tab, def]);
  const pick = useCallback(
    (t: HeroTab) => {
      setLastPick("heroTab", t);
      set(t);
    },
    [set],
  );
  return [tab, pick] as const;
}
