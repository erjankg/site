// Разделы, скрытые от посетителей. Владелец видит всё с ?edit=1 (удобно проверять до выкладки).
import { EDIT_ALLOWED } from "@/app/editMode";

const HIDDEN = new Set<string>(["calc", "drafts", "tournaments", "gold", "map", "coach", "curves"]);

export const isHidden = (route: string) => !EDIT_ALLOWED && HIDDEN.has(route);
export const visible = <T,>(list: T[], key: (x: T) => string) => list.filter((x) => !isHidden(key(x)));
