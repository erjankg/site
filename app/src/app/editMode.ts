// Глобальный режим «Раскладка»: одна плавающая кнопка на весь сайт.
// Включён — на текущем экране можно таскать/тянуть блоки. Выключен — обычная навигация.
import { useSyncExternalStore } from "react";

let on = false;
const subs = new Set<() => void>();

export function toggleEditMode() {
  on = !on;
  subs.forEach((f) => f());
}
export function setEditMode(v: boolean) {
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
