// Избранные чемпионы («★ Мои»): localStorage "wr-fav", модуль-стор с подписчиками.
import { useEffect, useState } from "react";

// min: K5
const FAV_KEY = "wr-fav";
// min: Jd
const favListeners = new Set<() => void>();
// min: $t
let favs: string[] = (() => {
  try {
    return JSON.parse(localStorage.getItem(FAV_KEY) || "[]");
  } catch {
    return [];
  }
})();

// min: GS
export function toggleFav(id: string) {
  favs = favs.includes(id) ? favs.filter((x) => x !== id) : [...favs, id];
  try {
    localStorage.setItem(FAV_KEY, JSON.stringify(favs));
  } catch {}
  favListeners.forEach((l) => l());
}

// min: LS
export function useFavs(): string[] {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    favListeners.add(l);
    return () => {
      favListeners.delete(l);
    };
  }, []);
  return favs;
}
