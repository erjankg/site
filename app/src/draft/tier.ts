// Цвет оценки хода 0–100 = цвет буквы тир-листа (токены text-tier-*). Один источник для всплывающего числа и разбора.
import { scoreTier } from "./brain";

const TIER_TEXT: Record<ReturnType<typeof scoreTier>, string> = {
  "S+": "text-tier-splus",
  S: "text-tier-s",
  A: "text-tier-a",
  B: "text-tier-b",
  C: "text-tier-c",
  D: "text-tier-d",
};
export const tierText = (score: number) => TIER_TEXT[scoreTier(score)];

/** Точность стороны за драфт (как в шахматах) — среднее оценок её ходов; null — ходов ещё нет. */
export function accuracy(list: { side: string; score: number }[], side: string): number | null {
  const s = list.filter((c) => c.side === side);
  return s.length ? Math.round(s.reduce((a, c) => a + c.score, 0) / s.length) : null;
}
