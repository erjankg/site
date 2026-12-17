// min: A5
export const MY_TIER_KEY = "wr-my-tier";

export type MyTierBoard = Record<string, string>; // champId -> tier
export type MyTierBoards = Record<string, MyTierBoard>; // role -> board

// min: px — initial state: shared link (#tiers?t=<base64>) wins over localStorage
export function loadMyTiers(): MyTierBoards {
  try {
    const e = new URLSearchParams(location.hash.split("?")[1] ?? "").get("t");
    if (e) {
      const a = JSON.parse(decodeURIComponent(atob(e)));
      return a.r ? { [a.r]: a.b } : {};
    }
    return JSON.parse(localStorage.getItem(MY_TIER_KEY + "-roles") || "{}");
  } catch {
    return {};
  }
}
