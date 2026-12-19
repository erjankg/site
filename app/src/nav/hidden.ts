// Разделы, скрытые от посетителей. Владелец видит всё с ?edit=1 (удобно проверять до выкладки).
// patch / diff — пока на демо-данных: выкладывать с демо нельзя. Убрать отсюда, когда станут живыми.
import { EDIT_ALLOWED } from "@/app/editMode";

const HIDDEN = new Set<string>(["patch", "diff", "calc", "draft", "drafts", "users", "tournaments", "profile"]);

export const isHidden = (route: string) => !EDIT_ALLOWED && HIDDEN.has(route);
export const visible = <T,>(list: T[], key: (x: T) => string) => list.filter((x) => !isHidden(key(x)));
