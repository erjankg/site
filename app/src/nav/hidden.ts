// Разделы, скрытые от посетителей. Владелец видит всё с ?edit=1 (удобно проверять до выкладки).
// «Сравнение» скрыто по слову Эржана 2026-12-23 («пока скрой от обычных пользователей»).
import { EDIT_ALLOWED } from "@/app/editMode";

const HIDDEN = new Set<string>(["calc", "drafts", "tournaments", "gold", "map", "coach", "curves", "diff", "overlay"]);

// Макет (VITE_LOCAL_IMG=1): «Кривые» и «Пульт стрима» видны без ?edit=1, чтобы Эржан мог открыть их в превью. На сайте — скрыты.
const MOCK_OPEN = import.meta.env.VITE_LOCAL_IMG === "1" ? new Set(["curves", "overlay"]) : new Set<string>();
export const isHidden = (route: string) => !EDIT_ALLOWED && HIDDEN.has(route) && !MOCK_OPEN.has(route);
export const visible = <T,>(list: T[], key: (x: T) => string) => list.filter((x) => !isHidden(key(x)));
