// Кривые Эржана: сила чемпиона и вейв-клир по минутам игры. Он рисует на экране «Кривые чемпионов» (вид — Claude Design),
// здесь рисунок хранится на сервере (писать может только админ) и превращается в то, что читает ИИ драфтера.
import type { ChampKb } from "@/draft/kb";
import { loadIndex } from "@/live/store";
import { SUPABASE_KEY, SUPABASE_URL } from "@/lobby/lobby";

/** Шкала времени: минуты 0..20 с шагом полминуты — 41 точка (Эржан: поздние чемпы раскрываются к 20-й). */
export const MINUTES = 20;
export const STEP = 0.5;
export const N = MINUTES / STEP + 1;
export type Kind = "power" | "wave";
/** 41 значение 0–100; null — там не нарисовано. */
export type Curve = (number | null)[];
export interface CurveSet {
  power: Curve;
  wave: Curve;
}
export const emptyCurve = (): Curve => Array(N).fill(null);
export const emptySet = (): CurveSet => ({ power: emptyCurve(), wave: emptyCurve() });
// Макет: сервера нет, кривые живут в памяти вкладки
const DEMO = import.meta.env.VITE_LOCAL_IMG === "1";
const demo = new Map<string, CurveSet>(); // «патч|heroId»
/** Подпись на экране: где хранится. */
export const STORAGE_NOTE = DEMO ? "Демо — без сервера: рисунок пропадёт, когда перезагрузишь страницу." : "Сохраняется на сервер — ИИ драфтера видит кривые сразу. Сохранить можно, только войдя через Google своим аккаунтом.";

interface Row {
  hero_key: string;
  patch: string;
  kind: Kind;
  points: Curve;
}

// ── Чтение: без входа, лёгким запросом ──
const rest = async (query: string): Promise<Row[]> => {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/champ_curves?${query}`, { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } });
  if (!r.ok) throw new Error("curves " + r.status);
  return (await r.json()) as Row[];
};
const q = (s: string) => encodeURIComponent(s);

// На сервере чемпион записан ключом базы знаний (Shyvana), экран работает с heroId
let ids: Promise<{ keyOf: Record<string, string>; idOf: Record<string, string> }> | null = null;
const heroIds = () =>
  (ids ??= loadIndex().then((ix) => ({
    keyOf: Object.fromEntries(ix.champions.map((c) => [c.heroId, c.nameEN])),
    idOf: Object.fromEntries(ix.champions.map((c) => [c.nameEN, c.heroId])),
  })));
const keyOfHero = async (heroId: string) => {
  const k = (await heroIds()).keyOf[heroId];
  if (!k) throw new Error("unknown hero " + heroId);
  return k;
};

/** Кривые чемпа в патче (null — ещё не рисовали). */
export async function loadCurves(patch: string, heroId: string): Promise<CurveSet | null> {
  if (DEMO) return demo.get(`${patch}|${heroId}`) ?? null;
  const rows = await rest(`select=kind,points&hero_key=eq.${q(await keyOfHero(heroId))}&patch=eq.${q(patch)}`);
  if (!rows.length) return null;
  const set = emptySet();
  for (const r of rows) set[r.kind] = r.points;
  return set;
}
/** Чемпы (heroId), у которых в патче уже есть кривые. */
export async function listDrawn(patch: string): Promise<string[]> {
  if (DEMO) return [...demo.keys()].filter((k) => k.startsWith(`${patch}|`)).map((k) => k.split("|")[1]);
  const [rows, { idOf }] = await Promise.all([rest(`select=hero_key&patch=eq.${q(patch)}`), heroIds()]);
  return [...new Set(rows.map((r) => idOf[r.hero_key]).filter(Boolean))];
}

// ── Запись: только админ ──
async function rpc(fn: string, args: Record<string, unknown>) {
  const { sb, fail } = await import("@/lobby/lobby");
  const r = await (await sb()).rpc(fn, args);
  if (r.error) {
    if (r.error.message === "not_admin") throw new Error("not_admin");
    fail(r.error);
  }
  return r.data;
}
/** Не вошёл через Google — показываем быстрый вход Google и ждём (до 2 минут). */
async function ensureGoogle() {
  const { peekMe, oneTap } = await import("@/lobby/lobby");
  const me = await peekMe();
  if (me && !me.guest) return;
  await new Promise<void>((done, no) => {
    let cancel = () => {};
    const t = setTimeout(() => (cancel(), no(new Error("sign_in_timeout"))), 120_000);
    void oneTap(
      () => (clearTimeout(t), done()),
      (code) => (clearTimeout(t), cancel(), no(new Error(code))),
    )
      .then((c) => (cancel = c))
      // Скрипт Google не загрузился (блокировщик, нет сети) — сразу ошибка, а не 2 минуты ожидания
      .catch((e) => (clearTimeout(t), no(e)));
  });
}
/** Можно ли этому браузеру рисовать (вошёл админ). Не вошёл — false, гостя не создаёт. */
export async function isCurveAdmin(): Promise<boolean> {
  const { peekMe } = await import("@/lobby/lobby");
  if (!(await peekMe())) return false;
  return !!(await rpc("is_admin", {}));
}
/** Сохранить кривые чемпа в патче. Пустая кривая (ничего не нарисовано) удаляется. */
export async function saveCurves(patch: string, heroId: string, set: CurveSet): Promise<void> {
  if (DEMO) return void demo.set(`${patch}|${heroId}`, set);
  const key = await keyOfHero(heroId);
  await ensureGoogle();
  for (const kind of ["power", "wave"] as const) {
    const pts = set[kind].map((v) => (v == null ? null : Math.round(Math.max(0, Math.min(100, v)))));
    if (pts.every((v) => v == null)) await rpc("delete_curve", { p_key: key, p_patch: patch, p_kind: kind });
    else await rpc("save_curve", { p_key: key, p_patch: patch, p_kind: kind, p_points: pts });
  }
  // Следующий драфт возьмёт свежие кривые
  const { reloadDraftKb } = await import("@/draft/model");
  reloadDraftKb();
}

// ── Для ИИ ──
/** Свежие кривые чемпиона: последний нарисованный патч для каждой. */
export type ChampCurves = Partial<Record<Kind, { points: Curve; patch: string }>>;

/** Все кривые всех патчей (для ИИ драфтера). */
export const loadCurveRows = () => rest("select=hero_key,patch,kind,points");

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
export function latestCurves(rows: Row[], patch?: string): Record<string, ChampCurves> {
  const out: Record<string, ChampCurves> = {};
  for (const r of rows) {
    if (patch && patchCmp(r.patch, patch) > 0) continue;
    const c = (out[r.hero_key] ??= {});
    const cur = c[r.kind];
    if (!cur || patchCmp(r.patch, cur.patch) > 0) c[r.kind] = { points: r.points, patch: r.patch };
  }
  return out;
}

/** Рисунок → значение на каждой целой минуте 0..20. Где не нарисовано — ближайшее нарисованное. */
export function perMinute(c: Curve): number[] {
  const known = c.map((v, i) => (v == null ? -1 : i)).filter((i) => i >= 0);
  if (!known.length) return [];
  const at = (i: number) => c[i] ?? c[known.reduce((b, k) => (Math.abs(k - i) < Math.abs(b - i) ? k : b), known[0])]!;
  return Array.from({ length: MINUTES + 1 }, (_, m) => at(m / STEP));
}

const avg = (c: number[], from: number, to: number) => {
  let s = 0;
  for (let m = from; m <= to; m++) s += c[m];
  return s / (to - from + 1);
};
/** Стадии игры: начало 1–5 мин, середина 6–12, поздняя 13–20. */
export const STAGES: [number, number][] = [[1, 5], [6, 12], [13, 20]];

/** Кривые Эржана поверх базы знаний: сила → стадии (0–3) и «силён на старте», вейв-клир → тег зачистки (0–3).
 *  Сила — это КАК чемпион раскрывается по времени, а не сила против других (Эржан: «100 у одного и 50 у другого
 *  не значит, что 100 сильнее»). Поэтому кривая силы делится на свой же пик: 100 = момент, когда чемп на максимуме.
 *  Вейв-клир сравним между чемпами (Моргана 100, Вейн 10) — берётся как нарисован.
 *  Нарисованное заменяет старые оценки; ненарисованное остаётся как было. */
export function applyCurves(c: ChampKb, cc: ChampCurves | undefined): ChampKb {
  const raw = cc?.power ? perMinute(cc.power.points) : [];
  const peak = Math.max(0, ...raw);
  const p = peak > 0 ? raw.map((v) => Math.round((v / peak) * 100)) : [];
  const w = cc?.wave ? perMinute(cc.wave.points) : [];
  if (!p.length && !w.length) return c;
  const out: ChampKb = { ...c, t: { ...c.t } };
  if (p.length) {
    out.curve = STAGES.map(([a, b]) => Math.round(((avg(p, a, b) * 3) / 100) * 10) / 10) as [number, number, number];
    out.power = p;
  }
  if (w.length) {
    out.t.waveclear = Math.round(((avg(w, 2, 20) * 3) / 100) * 10) / 10;
    out.wave = w;
  }
  return out;
}
