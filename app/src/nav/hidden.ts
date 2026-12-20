// Разделы, скрытые от посетителей. Владелец видит всё с ?edit=1 (удобно проверять до выкладки).
import { EDIT_ALLOWED } from "@/app/editMode";

const HIDDEN = new Set<string>(["calc", "draft", "drafts", "users", "tournaments", "profile", "gold", "map", "coach"]);
// В макете (сборка Claude Design, VITE_LOCAL_IMG=1) драфтер виден в меню, чтобы его можно было смотреть и комментировать.
// На боевом сайте это ничего не меняет.
if (import.meta.env.VITE_LOCAL_IMG === "1" || import.meta.env.DEV) HIDDEN.delete("draft");

export const isHidden = (route: string) => !EDIT_ALLOWED && HIDDEN.has(route);
export const visible = <T,>(list: T[], key: (x: T) => string) => list.filter((x) => !isHidden(key(x)));
