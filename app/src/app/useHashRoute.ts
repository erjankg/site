// min: HS — маршрут из location.hash (без "#" и без "?query"), по умолчанию "winrate".
import { useEffect, useState } from "react";
import { isHidden } from "@/nav/hidden";
import { historyDepth, usePlaceScroll } from "@/lib/navMemory";

/** Перейти на страницу. Она уже открыта — вернуться к её началу. */
export function go(route: string) {
  if (location.hash === "#" + route || (!location.hash && route === "winrate")) return void window.scrollTo({ top: 0, behavior: "smooth" });
  location.hash = route;
}

/** at — номер записи истории: та же страница, открытая заново, — новая запись. */
export function useHashRoute(): [route: string, go: (route: string) => void, at: number] {
  // Скрытый раздел (nav/hidden.ts) по прямой ссылке не открываем — ведём на «Винрейт».
  const read = () => {
    const r = location.hash.slice(1).split("?")[0] || "winrate";
    return isHidden(r) ? "winrate" : r;
  };
  const now = () => ({ route: read(), at: historyDepth() ?? 0 });
  const [st, setSt] = useState(now);
  useEffect(() => {
    const onHash = () => setSt(now());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  usePlaceScroll(st);
  return [st.route, go, st.at];
}
