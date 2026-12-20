// Правила драфта: порядок ходов, кто что взял, что ещё можно выбрать.
// Порядок — турнирный (как в лиге и на fearless-draft-wr): 3 бана · 3 пика · 2 бана · 2 пика с каждой стороны.

export type Side = "blue" | "red";
export type Lane = "Baron" | "Jungle" | "Mid" | "Dragon" | "Support";
export const LANES: Lane[] = ["Baron", "Jungle", "Mid", "Dragon", "Support"];

export interface Step {
  side: Side;
  kind: "ban" | "pick";
}

const b = (side: Side): Step => ({ side, kind: "ban" });
const p = (side: Side): Step => ({ side, kind: "pick" });

export const TOURNAMENT: Step[] = [
  b("blue"), b("red"), b("blue"), b("red"), b("blue"), b("red"),
  p("blue"), p("red"), p("red"), p("blue"), p("blue"), p("red"),
  b("red"), b("blue"), b("red"), b("blue"),
  p("red"), p("blue"), p("blue"), p("red"),
];

export const other = (s: Side): Side => (s === "blue" ? "red" : "blue");

// Ход: id чемпиона (heroId Tencent) или null — бан пропущен.
export interface DraftState {
  steps: Step[];
  actions: (string | null)[];
  /** Недоступны обеим командам (фирлес: сыграны в прошлых играх серии). */
  locked: string[];
  /** Зерно партии: у ИИ-капитана в каждом драфте свои любимые чемпионы. */
  seed: number;
}

export const newDraft = (locked: string[] = []): DraftState => ({ steps: TOURNAMENT, actions: [], locked, seed: Math.floor(Math.random() * 1e9) });

export const currentStep = (s: DraftState): Step | null => s.steps[s.actions.length] ?? null;
export const isDone = (s: DraftState) => s.actions.length >= s.steps.length;

export function picksOf(s: DraftState, side: Side): string[] {
  const out: string[] = [];
  s.actions.forEach((a, i) => a && s.steps[i].side === side && s.steps[i].kind === "pick" && out.push(a));
  return out;
}
export function bansOf(s: DraftState, side: Side): (string | null)[] {
  const out: (string | null)[] = [];
  s.actions.forEach((a, i) => s.steps[i].side === side && s.steps[i].kind === "ban" && out.push(a));
  return out;
}
/** Всё, что уже нельзя выбрать: баны, пики обеих сторон, фирлес. */
export function unavailable(s: DraftState): Set<string> {
  const u = new Set(s.locked);
  for (const a of s.actions) if (a) u.add(a);
  return u;
}
/** Сколько пиков у стороны ещё впереди (не считая текущего хода). */
export function picksLeft(s: DraftState, side: Side, from = s.actions.length): number {
  let n = 0;
  for (let i = from; i < s.steps.length; i++) if (s.steps[i].side === side && s.steps[i].kind === "pick") n++;
  return n;
}
/** Номер шага по-человечески: «Бан 3 из 10», «Пик 4 из 10». */
export function stepLabel(s: DraftState, i = s.actions.length): string {
  const st = s.steps[i];
  if (!st) return "Драфт завершён";
  const sameKind = s.steps.slice(0, i + 1).filter((x) => x.kind === st.kind).length;
  const total = s.steps.filter((x) => x.kind === st.kind).length;
  return `${st.kind === "ban" ? "Бан" : "Пик"} ${sameKind} из ${total}`;
}
