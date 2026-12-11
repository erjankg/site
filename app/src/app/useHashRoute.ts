// min: HS — маршрут из location.hash (без "#" и без "?query"), по умолчанию "winrate".
import { useEffect, useState } from "react";

export function useHashRoute(): [string, (route: string) => void] {
  const read = () => location.hash.slice(1).split("?")[0] || "winrate";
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
