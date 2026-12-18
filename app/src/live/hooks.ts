// React-хуки над загрузчиком. Общие файлы — один раз, файл чемпиона — лениво.
import { useEffect, useState } from "react";
import { loadBuilds, loadHero, loadIndex, loadMap, loadRatings } from "./store";
import type { BuildsFile, HeroFile, IndexFile, RatingsFile, TencentMap } from "./types";

interface Async<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

function useAsync<T>(loader: () => Promise<T>, key: string): Async<T> {
  const [state, setState] = useState<Async<T>>({ data: null, loading: true, error: null });
  useEffect(() => {
    let alive = true;
    setState({ data: null, loading: true, error: null });
    loader().then(
      (data) => alive && setState({ data, loading: false, error: null }),
      (e) => alive && setState({ data: null, loading: false, error: String(e?.message ?? e) }),
    );
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return state;
}

export const useRatings = () => useAsync<RatingsFile>(loadRatings, "ratings");
export const useIndex = () => useAsync<IndexFile>(loadIndex, "index");
export const useMap = () => useAsync<TencentMap>(loadMap, "map");
export const useHero = (heroId: string) => useAsync<HeroFile>(() => loadHero(heroId), `hero:${heroId}`);
export const useBuilds = () => useAsync<BuildsFile>(loadBuilds, "builds");
