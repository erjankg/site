// Загрузка и кэш реальных данных. См. DATA-BRIEF.md.
// В артефакте данные лежат рядом с index.html (относительный путь).
// На боевом Claude Code переключает DATA_BASE на CDN:
//   https://cdn.jsdelivr.net/gh/erjankg/site@data-hero-tech/
// через переменную окружения VITE_DATA_BASE (см. .env), иначе — относительный путь.
import type { BuildsFile, HeroFile, IndexFile, RatingsFile, TencentMap } from "./types";

export const DATA_BASE: string = (import.meta.env.VITE_DATA_BASE as string | undefined)?.replace(/\/?$/, "/") ?? "";

// Патчи и счётчик (patches.json, patches/<версия>/…, wr-calc.mjs).
// На боевом всё лежит под одним /data/ → тот же адрес. В превью это ДРУГАЯ ветка CDN:
// …@data-hero-tech/ → …@data-patches/. Можно задать явно через VITE_PATCH_BASE.
export const PATCH_BASE: string = (() => {
  const explicit = (import.meta.env.VITE_PATCH_BASE as string | undefined)?.replace(/\/?$/, "/");
  if (explicit) return explicit;
  return DATA_BASE.includes("@data-hero-tech/") ? DATA_BASE.replace("@data-hero-tech/", "@data-patches/") : DATA_BASE;
})();

const json = async <T,>(path: string, base: string = DATA_BASE): Promise<T> => {
  const res = await fetch(`${base}${path}`, { cache: "default" });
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
let buildsP: Promise<BuildsFile> | null = null;
export const loadBuilds = () => (buildsP ??= json<BuildsFile>("builds.json"));
export const loadMap = () => (mapP ??= json<TencentMap>("tencent-map.json"));
export const loadHero = (heroId: string) => {
  let p = heroP.get(heroId);
  if (!p) {
    p = json<HeroFile>(`hero-tech/hero_${heroId}_stats.json`);
    heroP.set(heroId, p);
  }
  return p;
};

// Патчи: общий список и файлы версии (по одному разу).
const patchP = new Map<string, Promise<unknown>>();
export const loadPatchFile = <T,>(path: string): Promise<T> => {
  let p = patchP.get(path);
  if (!p) {
    p = json<T>(path, PATCH_BASE);
    patchP.set(path, p);
  }
  return p as Promise<T>;
};
