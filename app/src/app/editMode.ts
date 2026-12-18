// Глобальный режим «Раскладка»: одна плавающая кнопка на весь сайт.
// Включён — на текущем экране можно таскать/тянуть блоки. Выключен — обычная навигация.
// Кнопку видит только Эржан: режим доступен лишь с ?edit=1 в адресе
// (до # — /?edit=1#winrate, или после — #winrate?edit=1). Проверяется один раз при загрузке.
import { useSyncExternalStore } from "react";

const readEditFlag = (): boolean => {
  if (typeof window === "undefined") return false;
  const q = new URLSearchParams(window.location.search);
  const h = new URLSearchParams(window.location.hash.split("?")[1] ?? "");
  return q.get("edit") === "1" || h.get("edit") === "1";
};
export const EDIT_ALLOWED = readEditFlag();

let on = false;
const subs = new Set<() => void>();

export function toggleEditMode() {
  if (!EDIT_ALLOWED) return;
  on = !on;
  subs.forEach((f) => f());
}
export function setEditMode(v: boolean) {
  if (!EDIT_ALLOWED) v = false;
  if (v === on) return;
  on = v;
  subs.forEach((f) => f());
}
export function getEditMode() {
  return on;
}
export function useEditMode() {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => on,
    () => on,
  );
}
