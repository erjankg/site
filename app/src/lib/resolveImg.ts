// resolveImg(url): 1) если у нас есть своя копия иконки (public/ic, см. scripts/fetch-icons.mjs) — отдаёт её:
// сайт не зависит от чужих серверов, а в Claude Design картинки видны; 2) новой иконки ещё нет в списке — исходный адрес.
// В сборке-артефакте (VITE_LOCAL_IMG=1) сперва смотрит в пачку картинок из манифеста
// (public-img/manifest.json, см. scripts/fetch-images.mjs); в обычной сборке манифест в бандл не попадает
// (виртуальный модуль в vite.config.ts пустой).
import { useSyncExternalStore } from "react";
import manifest from "virtual:img-manifest";
import localIcons from "@/data/generated/local-icons.json";

const LOCAL = import.meta.env.VITE_LOCAL_IMG === "1";
const EMPTY = "data:,"; // нет локального файла → пустой src: сработает onError (инициалы/фолбэк) без сетевого запроса

const OWN = new Set(Object.entries(localIcons as Record<string, string[]>).flatMap(([dir, list]) => list.map((f) => `${dir}-${f}`)));
// Имя файла по адресу — та же формула, что в scripts/fetch-icons.mjs
function ownIcon(url: string): string | null {
  if (!/^https?:\/\//.test(url)) return null;
  // Арты чемпионов на боевом идут через свой домен (сервер сайта берёт их у Riot и хранит у себя): VITE_OWN_SPLASH=1 ставит выкладка
  const splash = import.meta.env.VITE_OWN_SPLASH === "1" && url.match(/^https:\/\/ddragon\.leagueoflegends\.com\/cdn\/img\/champion\/splash\/(\w+_\d+\.jpg)$/);
  if (splash) return `/splash/${splash[1]}`;
  const name = url.replace(/[?#].*$/, "").split("/").slice(-2).join("-").replace(/\.(png|jpe?g|webp)$/i, "").replace(/[^\w.-]/g, "_");
  return OWN.has(name) ? `${LOCAL ? "./" : import.meta.env.BASE_URL}ic/${name}.webp` : null;
}

// Пачка картинок (img-pack.json: {"img/x.webp": "data:..."}) — грузится один раз до старта приложения (main.tsx).
let pack: Record<string, string> = {};
let ver = 0;
const subs = new Set<() => void>();
export async function loadImgPack(): Promise<void> {
  if (!LOCAL) return;
  try {
    const r = await fetch("./img-pack.json");
    if (!r.ok) return;
    pack = await r.json();
    ver++;
    subs.forEach((f) => f());
  } catch {
    /* без пачки — инициалы */
  }
}
const watch = (f: () => void) => {
  subs.add(f);
  return () => void subs.delete(f);
};
/** Макет: пачка картинок приходит уже после первого кадра. Картинки перерисовываются сами, остальное на экране не сбрасывается.
 *  На сайте пачки нет — число всегда 0. */
export const useImgPack = (): number => useSyncExternalStore(watch, () => ver);

export function resolveImg<T extends string | undefined | null>(url: T): T | string {
  if (!url) return url;
  const own = ownIcon(url);
  if (!LOCAL) return own ?? url;
  const m = (manifest as Record<string, string>)[url];
  if (m) {
    const key = m.replace(/^\.?\//, "");
    return pack[key] ?? (key.startsWith("img/") ? (own ? pack[own.replace(/^\.\//, "")] ?? own : EMPTY) : "./" + key);
  }
  // сборка-артефакт: свои иконки (public/ic) тоже лежат в пачке под ключом «ic/…» — так не надо выкладывать 1300 файлов
  if (own) return pack[own.replace(/^\.\//, "")] ?? own;
  return /^(https?:)?\/\//.test(url) || url.startsWith("/icons/") ? EMPTY : url;
}
