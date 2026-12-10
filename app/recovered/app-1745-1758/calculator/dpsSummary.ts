// Сводка урона умений/АА для «Сравнения» и «Арены».
import { sumItemStats, rankAtLevel, abilityUnlocked, cdWithHaste, abilityDamage, autoAttackAvg } from "@/lib/calc"; // min: Xi, y5, v5, k5, Td, x5
import { CALC_ITEM_BY_IMG } from "./calcData"; // min: to

// min: Xd — burst (все открытые умения разом), perSec (урон/КД), aa (DPS автоатак). Пассивка не считается.
export function dpsSummary(C: any, lvl: number, A: any, T: any) {
  let burst = 0;
  let perSec = 0;
  for (const ab of C.abils) {
    if (ab.k === "P" || !abilityUnlocked(ab.k, lvl)) continue;
    const rank = rankAtLevel(ab.ranks.length, lvl, ab.k === "R");
    const h = abilityDamage(ab, rank, A, T);
    if (!h) continue;
    burst += h.dmg;
    const cd = ab.cd?.length ? cdWithHaste(ab.cd[Math.min(rank, ab.cd.length - 1)], A.ah) : 0;
    if (cd > 0) perSec += h.dmg / cd;
  }
  return { burst, perSec, aa: autoAttackAvg(A, T).dmg * A.as };
}

// min: Q9 — бонусы сборки по списку img-ключей
export const buildBonus = (items: (string | null)[]) =>
  sumItemStats(
    items.map((a) => {
      const n = a ? CALC_ITEM_BY_IMG[a] : null;
      return n ? { ...n, key: a } : null;
    }),
  );
