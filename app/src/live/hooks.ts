// React-хуки над загрузчиком. Общие файлы — один раз, файл чемпиона — лениво.
import { useEffect, useState } from "react";
import { loadBuilds, loadHero, loadIndex, loadMap, loadRatings, ready } from "./store";
import type { BuildsFile, HeroFile, IndexFile, RatingsFile, TencentMap } from "./types";

interface Async<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

// key — тот же, под которым файл лежит в store.ts: уже загруженное показываем с первого кадра
function useAsync<T>(loader: () => Promise<T>, key: string): Async<T> {
  const have = ready<T>(key);
  const [state, setState] = useState<Async<T> & { key: string }>(() => ({ key, data: have ?? null, loading: !have, error: null }));
  const [again, setAgain] = useState(0);
  useEffect(() => {
    const v = ready<T>(key);
    if (v) return setState((s) => (s.data === v ? s : { key, data: v, loading: false, error: null }));
    let alive = true;
    const online = () => setAgain((n) => n + 1); // связь вернулась — пробуем ещё раз
    setState({ key, data: null, loading: true, error: null });
    loader().then(
      (data) => alive && setState({ key, data, loading: false, error: null }),
      (e) => {
        if (!alive) return;
        setState({ key, data: null, loading: false, error: String(e?.message ?? e) });
        window.addEventListener("online", online, { once: true });
      },
    );
    return () => {
      alive = false;
      window.removeEventListener("online", online);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, again]);
  // сменился файл (другой чемпион), а состояние ещё от прежнего — чужие данные не показываем
  return state.key === key ? state : { data: have ?? null, loading: !have, error: null };
}

export const useRatings = () => useAsync<RatingsFile>(loadRatings, "ratings");
export const useIndex = () => useAsync<IndexFile>(loadIndex, "index");
export const useMap = () => useAsync<TencentMap>(loadMap, "map");
export const useHero = (heroId: string) => useAsync<HeroFile>(() => loadHero(heroId), `hero:${heroId}`);
export const useBuilds = () => useAsync<BuildsFile>(loadBuilds, "builds");
