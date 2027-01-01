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

// Каждый файл грузится один раз. Готовое отдаём сразу (вернулся «Назад» — без «Загружаю…»),
// а неудачу не запоминаем: пропала связь — следующий заход попробует снова.
const box = new Map<string, { p: Promise<unknown>; v?: unknown }>();
export function once<T>(key: string, load: () => Promise<T>): Promise<T> {
  let b = box.get(key);
  if (!b) {
    const e: { p: Promise<unknown>; v?: unknown } = (b = { p: load() });
    box.set(key, e);
    e.p.then(
      (v) => (e.v = v),
      () => box.delete(key),
    );
  }
  return b.p as Promise<T>;
}
/** Уже загруженное (или undefined). */
export const ready = <T,>(key: string) => box.get(key)?.v as T | undefined;

export const loadRatings = () => once("ratings", () => json<RatingsFile>("ratings.json"));
export const loadIndex = () => once("index", () => json<IndexFile>("index.json"));
export const loadBuilds = () => once("builds", () => json<BuildsFile>("builds.json"));
export const loadMap = () => once("map", () => json<TencentMap>("tencent-map.json"));
export const loadHero = (heroId: string) => once(`hero:${heroId}`, () => json<HeroFile>(`hero-tech/hero_${heroId}_stats.json`));

// Патчи: общий список и файлы версии.
export const loadPatchFile = <T,>(path: string): Promise<T> => once(`patch:${path}`, () => json<T>(path, PATCH_BASE));
