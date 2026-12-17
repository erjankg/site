// resolveImg(url): в сборке-артефакте (VITE_LOCAL_IMG=1) заменяет удалённый URL на локальный файл из манифеста
// (public-img/manifest.json, см. scripts/fetch-images.mjs); в обычной сборке возвращает url без изменений,
// а манифест в бандл не попадает (виртуальный модуль в vite.config.ts пустой).
import manifest from "virtual:img-manifest";

const LOCAL = import.meta.env.VITE_LOCAL_IMG === "1";
const EMPTY = "data:,"; // нет локального файла → пустой src: сработает onError (инициалы/фолбэк) без сетевого запроса

// Пачка картинок (img-pack.json: {"img/x.webp": "data:..."}) — грузится один раз до старта приложения (main.tsx).
let pack: Record<string, string> = {};
export async function loadImgPack(): Promise<void> {
  if (!LOCAL) return;
  try {
    const r = await fetch("./img-pack.json");
    if (r.ok) pack = await r.json();
  } catch {
    /* без пачки — инициалы */
  }
}

export function resolveImg<T extends string | undefined | null>(url: T): T | string {
  if (!LOCAL || !url) return url;
  const m = (manifest as Record<string, string>)[url];
  if (m) {
    const key = m.replace(/^\.?\//, "");
    return pack[key] ?? (key.startsWith("img/") ? EMPTY : "./" + key);
  }
  return /^(https?:)?\/\//.test(url) || url.startsWith("/icons/") ? EMPTY : url;
}
