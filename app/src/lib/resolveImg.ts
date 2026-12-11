// resolveImg(url): в сборке-артефакте (VITE_LOCAL_IMG=1) заменяет удалённый URL на локальный файл из манифеста
// (public-img/manifest.json, см. scripts/fetch-images.mjs); в обычной сборке возвращает url без изменений,
// а манифест в бандл не попадает (виртуальный модуль в vite.config.ts пустой).
import manifest from "virtual:img-manifest";

const LOCAL = import.meta.env.VITE_LOCAL_IMG === "1";
const EMPTY = "data:,"; // нет локального файла → пустой src: сработает onError (инициалы/фолбэк) без сетевого запроса

export function resolveImg<T extends string | undefined | null>(url: T): T | string {
  if (!LOCAL || !url) return url;
  const m = (manifest as Record<string, string>)[url];
  if (m) return "./" + m.replace(/^\.?\//, "");
  return /^(https?:)?\/\//.test(url) || url.startsWith("/icons/") ? EMPTY : url;
}
