// Кривые Эржана: сила чемпиона и вейв-клир по минутам игры. Он рисует — здесь рисунок становится цифрами,
// сохраняется на сервер (писать может только админ) и превращается в то, что читает ИИ драфтера.
// Вид инструмента — Claude Design; здесь только данные.
import type { ChampKb } from "@/draft/kb";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lobby/lobby";

/** Минуты 0..25 — по одной точке на минуту. */
export const MINUTES = 26;
export type CurveKind = "power" | "wave";
/** 26 чисел 0–100: значение на каждой минуте 0..25. */
export type Curve = number[];
export interface CurveRow {
  hero_key: string;
  patch: string;
  kind: CurveKind;
  points: Curve;
  updated_at: string;
}
/** Свежие кривые чемпиона (последний нарисованный патч для каждой). */
export type ChampCurves = Partial<Record<CurveKind, { points: Curve; patch: string }>>;

/** Рисунок → 26 чисел. На входе — точки линии как нарисовано: x — минута (0–25, дробная), y — 0–100.
 *  Между точками — прямая; где линии нет — ближайшее нарисованное значение; где линия рисовалась дважды — последнее. */
export function toCurve(stroke: { x: number; y: number }[], base?: Curve): Curve {
  const out: (number | null)[] = base ? [...base] : Array(MINUTES).fill(null);
  const pts = stroke.map((p) => ({ x: Math.max(0, Math.min(MINUTES - 1, p.x)), y: Math.max(0, Math.min(100, p.y)) }));
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[i + 1] ?? a;
    const [l, r] = a.x <= b.x ? [a, b] : [b, a];
    for (let m = Math.ceil(l.x); m <= Math.floor(r.x); m++) out[m] = r.x === l.x ? r.y : l.y + ((r.y - l.y) * (m - l.x)) / (r.x - l.x);
    if (pts.length === 1) out[Math.round(a.x)] = a.y;
  }
  // Пустые минуты — ближайшее известное значение
  const known = out.map((v, i) => (v == null ? -1 : i)).filter((i) => i >= 0);
  if (!known.length) return Array(MINUTES).fill(50);
  return out.map((v, i) => Math.round(v ?? out[known.reduce((b, k) => (Math.abs(k - i) < Math.abs(b - i) ? k : b), known[0])]!));
}

/** Сглаживание дрожи руки (скользящее среднее по 3 минутам, края не трогаются). */
export const smooth = (c: Curve): Curve => c.map((v, i) => (i === 0 || i === c.length - 1 ? v : Math.round((c[i - 1] + v + c[i + 1]) / 3)));

// ── Сервер ──
const rest = (path: string, init?: RequestInit) =>
  fetch(`${SUPABASE_URL}/rest/v1/${path}`, { ...init, headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}`, "Content-Type": "application/json", ...init?.headers } });

/** Все кривые (все патчи) — без входа, лёгким запросом без библиотеки входа. */
export async function loadCurveRows(): Promise<CurveRow[]> {
  const r = await rest("champ_curves?select=hero_key,patch,kind,points,updated_at&order=hero_key");
  if (!r.ok) throw new Error("curves " + r.status);
  return (await r.json()) as CurveRow[];
}

/** Сравнение патчей: 7.3 < 7.3b < 7.10. */
export const patchCmp = (a: string, b: string) => {
  const p = (s: string) => {
    const m = s.match(/^(\d+)\.(\d+)([a-z]?)$/);
    return m ? [+m[1], +m[2], m[3] ? m[3].charCodeAt(0) : 0] : [0, 0, 0];
  };
  const [x, y] = [p(a), p(b)];
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
};

/** Для каждого чемпиона — последняя нарисованная кривая не новее patch (не задан — самая свежая). */
export function latestCurves(rows: CurveRow[], patch?: string): Record<string, ChampCurves> {
  const out: Record<string, ChampCurves> = {};
  for (const r of rows) {
    if (patch && patchCmp(r.patch, patch) > 0) continue;
    const c = (out[r.hero_key] ??= {});
    const cur = c[r.kind];
    if (!cur || patchCmp(r.patch, cur.patch) > 0) c[r.kind] = { points: r.points, patch: r.patch };
  }
  return out;
}

// Писать — только админ, нужен вход (тот же, что у лобби)
async function rpc(fn: string, args: Record<string, unknown>) {
  const { sb, fail } = await import("@/lobby/lobby");
  const r = await (await sb()).rpc(fn, args);
  if (r.error) {
    if (r.error.message === "not_admin") throw new Error("not_admin");
    fail(r.error);
  }
  return r.data;
}
/** Можно ли этому браузеру рисовать (вошёл админ). Не вошёл — false, гостя не создаёт. */
export async function isCurveAdmin(): Promise<boolean> {
  const { peekMe } = await import("@/lobby/lobby");
  if (!(await peekMe())) return false;
  return !!(await rpc("is_admin", {}));
}
export const saveCurve = (key: string, patch: string, kind: CurveKind, points: Curve) =>
  rpc("save_curve", { p_key: key, p_patch: patch, p_kind: kind, p_points: points.map((v) => Math.round(Math.max(0, Math.min(100, v)))) });
export const deleteCurve = (key: string, patch: string, kind: CurveKind) => rpc("delete_curve", { p_key: key, p_patch: patch, p_kind: kind });

// ── Для ИИ ──
const avg = (c: Curve, from: number, to: number) => {
  let s = 0;
  for (let m = from; m <= to; m++) s += c[m];
  return s / (to - from + 1);
};
/** Стадии игры (как у ИИ): начало 1–5 мин, середина 6–13, конец 14–25. */
export const STAGES: [number, number][] = [[1, 5], [6, 13], [14, 25]];

/** Кривые Эржана поверх базы знаний: сила → стадии (0–3), 1-я минута → «силён на старте», вейв-клир → тег зачистки (0–3).
 *  Нарисованное заменяет старые оценки; ненарисованное остаётся как было. */
export function applyCurves(c: ChampKb, cc: ChampCurves | undefined): ChampKb {
  if (!cc?.power && !cc?.wave) return c;
  const out: ChampKb = { ...c, t: { ...c.t } };
  if (cc.power) {
    const p = cc.power.points;
    out.curve = STAGES.map(([a, b]) => Math.round((avg(p, a, b) * 3) / 100 * 10) / 10) as [number, number, number];
    out.power = p;
  }
  if (cc.wave) {
    const w = cc.wave.points;
    out.t.waveclear = Math.round((avg(w, 2, 20) * 3) / 100 * 10) / 10;
    out.wave = w;
  }
  return out;
}
