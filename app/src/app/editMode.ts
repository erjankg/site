// ?edit=1 в адресе (до # — /?edit=1#winrate, или после — #winrate?edit=1) показывает скрытые разделы
// (nav/hidden.ts). Проверяется один раз при загрузке.
const readEditFlag = (): boolean => {
  if (typeof window === "undefined") return false;
  const q = new URLSearchParams(window.location.search);
  const h = new URLSearchParams(window.location.hash.split("?")[1] ?? "");
  return q.get("edit") === "1" || h.get("edit") === "1";
};
export const EDIT_ALLOWED = readEditFlag();

// Сдвинутые блоки, сохранённые редактором раскладки, стираем из браузера: вид у всех стандартный.
try {
  for (const k of Object.keys(localStorage)) if (/^wr-(free|layout)-/.test(k)) localStorage.removeItem(k);
} catch {}
