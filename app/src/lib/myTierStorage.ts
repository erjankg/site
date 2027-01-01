// min: A5
export const MY_TIER_KEY = "wr-my-tier";

export type MyTierBoard = Record<string, string>; // champId -> tier
export type MyTierBoards = Record<string, MyTierBoard>; // role -> board

/** Свои списки — только из памяти браузера. Список, открытый по чужой ссылке, сюда не попадает (раньше он стирал свои). */
export function loadMyTiers(): MyTierBoards {
  try {
    const v = JSON.parse(localStorage.getItem(MY_TIER_KEY + "-roles") || "{}");
    return v && typeof v === "object" && !Array.isArray(v) ? v : {};
  } catch {
    return {};
  }
}

export interface SharedTier {
  role: string; // "top", "items:AD", "runes:main"…
  board: MyTierBoard;
}
/** Список по ссылке «Поделиться»: #tiers?t=<base64>. Показываем, но не сохраняем, пока человек не нажмёт «Забрать себе». */
export function sharedTier(): SharedTier | null {
  try {
    const t = new URLSearchParams(location.hash.split("?")[1] ?? "").get("t");
    if (!t) return null;
    const v = JSON.parse(decodeURIComponent(atob(t)));
    return v?.r && v.b && typeof v.b === "object" ? { role: String(v.r), board: v.b } : null;
  } catch {
    return null;
  }
}
export const tierKind = (role: string): "champs" | "items" | "runes" => (role.startsWith("items:") ? "items" : role.startsWith("runes:") ? "runes" : "champs");
