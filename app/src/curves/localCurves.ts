// ВРЕМЕННОЕ хранилище кривых (только этот браузер), пока Claude Code не сделал `curves.ts` с сервером.
// Экран (CurvesPage) зовёт только эти 4 функции — Claude Code: сделай их в `curves.ts` с теми же именами и видом
// данных и поменяй импорт в CurvesPage.tsx на "./curves"; этот файл тогда удалить.
//
// Кривая = 51 точка: минуты 0, 0.5, 1 … 25 (шаг полминуты). Значение 0–100 или null (там не нарисовано).

export const MINUTES = 25;
export const STEP = 0.5;
export const N = MINUTES / STEP + 1; // 51
export type Kind = "power" | "wave";
export type Curve = (number | null)[];
export interface CurveSet {
  power: Curve;
  wave: Curve;
}
export const emptyCurve = (): Curve => Array(N).fill(null);
export const emptySet = (): CurveSet => ({ power: emptyCurve(), wave: emptyCurve() });

const KEY = "wr-curves-v1";
type Store = Record<string, Record<string, CurveSet>>; // patch -> heroId -> кривые
const read = (): Store => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}");
  } catch {
    return {};
  }
};

/** Кривые чемпа в патче (null — ещё не рисовали). */
export async function loadCurves(patch: string, heroId: string): Promise<CurveSet | null> {
  return read()[patch]?.[heroId] ?? null;
}
/** Сохранить кривые чемпа в патче. */
export async function saveCurves(patch: string, heroId: string, set: CurveSet): Promise<void> {
  const s = read();
  s[patch] = { ...(s[patch] ?? {}), [heroId]: set };
  localStorage.setItem(KEY, JSON.stringify(s));
}
/** Чемпы, у которых в патче уже есть кривые (для сравнения и отметок в выборе). */
export async function listDrawn(patch: string): Promise<string[]> {
  return Object.keys(read()[patch] ?? {});
}
/** Где хранится — для подписи на экране. */
export const STORAGE_NOTE = "Пока сохраняется только в этом браузере — сервер для кривых делает Claude Code.";
