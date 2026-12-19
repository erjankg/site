// min: HS — маршрут из location.hash (без "#" и без "?query"), по умолчанию "winrate".
import { useEffect, useState } from "react";
import { isHidden } from "@/nav/hidden";

export function useHashRoute(): [string, (route: string) => void] {
  // Скрытый раздел (nav/hidden.ts) по прямой ссылке не открываем — ведём на «Винрейт».
  const read = () => {
    const r = location.hash.slice(1).split("?")[0] || "winrate";
    return isHidden(r) ? "winrate" : r;
  };
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const onHash = () => setRoute(read());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  return [
    route,
    (r) => {
      location.hash = r;
      window.scrollTo(0, 0);
    },
  ];
}
