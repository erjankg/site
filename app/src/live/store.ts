// Загрузка и кэш реальных данных. См. DATA-BRIEF.md.
// В артефакте данные лежат рядом с index.html (относительный путь).
// На боевом Claude Code переключает DATA_BASE на CDN:
//   https://cdn.jsdelivr.net/gh/erjankg/site@data-hero-tech/
// через переменную окружения VITE_DATA_BASE (см. .env), иначе — относительный путь.
import type { HeroFile, IndexFile, RatingsFile, TencentMap } from "./types";

export const DATA_BASE: string = (import.meta.env.VITE_DATA_BASE as string | undefined)?.replace(/\/?$/, "/") ?? "";

const json = async <T,>(path: string): Promise<T> => {
  const res = await fetch(`${DATA_BASE}${path}`, { cache: "default" });
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return (await res.json()) as T;
};

// Общие файлы грузятся один раз (кэш промисов).
let ratingsP: Promise<RatingsFile> | null = null;
let indexP: Promise<IndexFile> | null = null;
let mapP: Promise<TencentMap> | null = null;
const heroP = new Map<string, Promise<HeroFile>>();

export const loadRatings = () => (ratingsP ??= json<RatingsFile>("ratings.json"));
export const loadIndex = () => (indexP ??= json<IndexFile>("index.json"));
export const loadMap = () => (mapP ??= json<TencentMap>("tencent-map.json"));
export const loadHero = (heroId: string) => {
  let p = heroP.get(heroId);
  if (!p) {
    p = json<HeroFile>(`hero-tech/hero_${heroId}_stats.json`);
    heroP.set(heroId, p);
  }
  return p;
};
