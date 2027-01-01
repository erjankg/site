// Линия и ранг — одни на Винрейт, Тир-листы, Чемпионов и страницу чемпиона: выбрал один раз — стоит везде,
// не сбрасывается, когда вернулся назад, и помнится до следующего захода.
import type { TRank, TRole } from "@/live/types";

interface Saved {
  lane?: TRole;
  rank?: TRank;
}
const KEY = "wr-filters";
const LANE_KEYS: TRole[] = ["Baron", "Jungle", "Mid", "Dragon", "Support"];
const RANK_KEYS: TRank[] = ["diamond_plus", "master_plus", "challenger", "apex", "all"];

function read(): Saved {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Saved;
    return { lane: LANE_KEYS.includes(v.lane!) ? v.lane : undefined, rank: RANK_KEYS.includes(v.rank!) ? v.rank : undefined };
  } catch {
    return {};
  }
}
let cur = read();

export const savedLane = () => cur.lane;
export const savedRank = () => cur.rank;
/** Запомнить выбор. Зовём только на нажатие человека, не на автоматическую смену линии. */
export function remember(p: Saved) {
  cur = { ...cur, ...p };
  try {
    localStorage.setItem(KEY, JSON.stringify(cur));
  } catch {
    /* память браузера закрыта — помним до закрытия вкладки */
  }
}
