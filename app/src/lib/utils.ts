import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Дев-счётчик ререндеров: открой страницу с ?debug — window.__renders покажет,
 *  сколько раз перерисовался каждый тип компонента. В проде без ?debug — пустая функция. */
const DEBUG = typeof window !== "undefined" && new URLSearchParams(window.location.search).has("debug");
const counts: Record<string, number> = {};
if (DEBUG) (window as unknown as { __renders: typeof counts }).__renders = counts;
export function countRender(name: string) {
  if (DEBUG) counts[name] = (counts[name] ?? 0) + 1;
}
