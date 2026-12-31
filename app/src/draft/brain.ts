// ИИ-капитан для компета (5×5, турниры). Прозрачные правила, каждое число объяснено.
// Главное — состав: связки, вход в бой, контроль, типы урона, план победы (comp.ts + kb.json).
// Цифры ранкеда — слабая подсказка (SOLO): на турнире команда играет не так, как соло-очередь.
import type { TTier } from "@/live/types";
import { LANE_LABEL } from "@/live/resolve";
import type { DraftModel } from "./model";
import type { ChampKb, DraftKb } from "./kb";
import { L, laneName, whyOf, winOf } from "./lang";
import { type Tempo, bridgeNote, compScore, fitNotes, holesOf, inits, invadeNote, mech, planOf, planScores, setupsOf, setupsWith, strongStart, tag, tempoOf, versusNotes, weakStart } from "./comp";
import { LANES, type DraftState, type Lane, type Side, currentStep, other, picksLeft, picksOf, unavailable } from "./rules";

/** Игрок команды: линия, пул (null = играет всё), уровень 1..5 (3 = средний). */
export interface Player {
  nick: string;
  lane: Lane;
  pool: string[] | null;
  /** Любимые чемпионы игрока (комфорт) — часть пула. */
  comfort?: string[];
  level: number;
  /** Механика 1–3: 1 — слабые руки (сложных чемпионов не даём), 3 — потянет любого. Макро тут ни при чём. */
  mech?: 1 | 2 | 3;
  /** Буквы капитана: макро (понимание игры) и микро (руки). level/mech выводятся из них. */
  macro?: Grade;
  micro?: Grade;
  /** Личный тир-лист игрока: чемпион → буква. Пул = все чемпионы отсюда. */
  grades?: Record<string, Grade>;
}
export type Grade = "S" | "A+" | "A" | "B";
/** Буква чемпиона у игрока: из его тир-листа, иначе звёздочка = S, просто пул = A. */
export function gradeOf(pl: Player, h: string): Grade | undefined {
  return pl.grades?.[h] ?? (pl.comfort?.includes(h) ? "S" : poolOf(pl)?.includes(h) ? "A" : undefined);
}
/** Пул игрока: его тир-лист, иначе старый список; null — любой чемпион. */
export const poolOf = (pl?: Player | null): string[] | null => (pl?.grades && Object.keys(pl.grades).length ? Object.keys(pl.grades) : pl?.pool ?? null);
const TOP = (g?: Grade) => g === "S" || g === "A+";
/** S-игрок: S и в макро, и в микро — вокруг него строим драфт. */
export const isStar = (pl: Player) => (pl.macro ?? (pl.level >= 5 ? "S" : "")) === "S" && (pl.micro ?? (pl.mech === 3 ? "S" : "")) === "S";
export interface Team {
  name: string;
  players: Player[] | null; // null — состав не задан: любой чемпион, любая линия
}
/** Тир-лист компета: heroId → тир по линиям, или "any" — один тир на все линии. Компет-мета ≠ мета соло-очереди. */
export type CaptainTiers = Partial<Record<Lane | "any", Record<string, TTier>>>;

export interface BrainCtx {
  model: DraftModel;
  teams: Record<Side, Team>;
  /** Свой тир-лист капитана стороны (если капитан выбрал «мой тир-лист»). */
  tiers?: Partial<Record<Side, CaptainTiers>>;
  /** Тир-лист компета сайта — по умолчанию, когда своего нет. Пока сайт его не выпустил, мета = ранкед (слабый вес) + турниры. */
  siteTiers?: CaptainTiers;
  kb: DraftKb;
  /** Линии, которые капитан назначил своим чемпионам сам. Соперник их не видит. */
  pins?: Partial<Record<Side, Record<string, Lane>>>;
}

export interface Part {
  label: string;
  value: number; // п.п.
  /** Какой факт описывает пункт: одинаковые засчитываются один раз (dedupe). */
  k?: string;
  /** Пункт из тир-листа (капитана или компета): турнирная частота тогда не добавляется. */
  src?: "tier";
}
export interface Option {
  hero: string;
  score: number;
  lane: Lane | null;
  /** Свободные линии, куда он может встать. Две и больше — флекс. */
  flex: Lane[];
  parts: Part[];
  /** Почему НЕ стоит (пусто — нет запретов). */
  note?: string;
  /** Его линии уже заняты: кто-то из своих встанет не на свою роль (ИИ так не пикает, пока есть другой вариант). */
  offRole?: boolean;
}

const TIER_PTS: Record<TTier, number> = { "S+": 3, S: 2, A: 1, B: 0, C: -1, D: -2 };
/** Доля, с которой цифры ранкеда входят в оценку. */
const SOLO = 0.35;
/** Винрейт пары из ранкеда — самая шумная цифра, поэтому весит меньше всего. */
const SOLO_PAIR = 0.15;
const r1 = (x: number) => Math.round(x * 10) / 10;
/** Доверие к цифре по доле пиков: редкий чемпион/матчап = мало игр = цифра шумная. */
const trust = (pr: number, half = 1) => pr / (pr + half);
const clamp = (x: number, m: number) => Math.max(-m, Math.min(m, x));
// Претендент — мало игр: крайние цифры матчапов (30–70%) и напарников (18–71%) почти всегда шум.
// Поэтому сильное сжатие к 50% и потолок вклада одной пары.
const MU_HALF = 2.5, MU_CAP = 3, PT_HALF = 4, PT_CAP = 1.5;
// Быстрый поиск про-пар: строится один раз на базу знаний
const proIdx = new WeakMap<DraftKb, { duo: Map<string, DraftKb["pro"]["duos"][number]>; lane: Map<string, DraftKb["pro"]["lanes"][number]>; rule: Map<string, DraftKb["matchups"][number]> }>();
function proOf(kb: DraftKb) {
  let i = proIdx.get(kb);
  if (!i) {
    i = { duo: new Map(kb.pro.duos.map((d) => [`${d[0]}|${d[1]}`, d])), lane: new Map(kb.pro.lanes.map((d) => [`${d[0]}|${d[1]}|${d[2]}`, d])), rule: new Map() };
    for (const m of kb.matchups) i.rule.set(`${m.lane}|${m.a}|${m.b}`, m).set(`${m.lane}|${m.b}|${m.a}`, m);
    proIdx.set(kb, i);
  }
  return i;
}
/** Турнирная встреча a против b на линии: перевес a (п.п.), WR a и число игр. */
function proLane(ctx: BrainCtx, lane: Lane, ka: string, kb: string) {
  const { lane: m } = proOf(ctx.kb);
  const d = m.get(`${lane}|${ka}|${kb}`);
  if (d) return { d: d[5], wr: d[4], n: d[3] };
  const r = m.get(`${lane}|${kb}|${ka}`);
  return r ? { d: -r[5], wr: 100 - r[4], n: r[3] } : null;
}
/** Турнирная пара в одной команде. Про берут вместе то, что работает: частота важнее шумного винрейта. */
function proDuo(ctx: BrainCtx, ka: string, kb: string): Part | null {
  const d = proOf(ctx.kb).duo.get(ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`);
  if (!d) return null;
  const [, , n, lift, over] = d;
  const value = Math.max(0, Math.min(1.1, Math.log2(lift) * 0.6)) * trust(n, 30) + over * 0.07;
  const label =
    lift >= 1.35
      ? L(`Про-пара + ${nameFn(kb)}: их берут вместе в ${lift.toFixed(1)} раза чаще обычного (игр: ${n})`, `Pro duo + ${nameFn(kb)}: picked together ${lift.toFixed(1)}× more often than usual (games: ${n})`)
      : L(`Турниры: в паре + ${nameFn(kb)} ${over > 0 ? "выигрывают" : "проигрывают"} чаще ожидаемого (игр: ${n})`, `Tournaments: paired with ${nameFn(kb)} they ${over > 0 ? "win" : "lose"} more often than expected (games: ${n})`);
  return { label, value };
}
const PRO_LANE = 0.25;
/** Минус за «сейчас не берут на турнирах»: мета патча, не приговор чемпиону. */
const NO_META = 0.3;
/** Турнирная частота = компет-мета (свежие турниры), пока тир-листа компета нет: 40% игр ≈ тир S. */
const PRO_K = 5, PRO_CAP = 2.2;

/** Вклад матчапа a против b на линии: правило механики, потом турниры, потом (слабо) ранкед. */
function muPts(ctx: BrainCtx, lane: Lane, a: string, b: string): number | null {
  const ka = ctx.model.keyOf[a], kb = ctx.model.keyOf[b];
  const rule = proOf(ctx.kb).rule.get(`${lane}|${ka}|${kb}`);
  const d = ctx.model.mu(lane, a, b);
  const solo = d ? clamp((d.wr - 50) * trust(d.pr, MU_HALF), MU_CAP) * SOLO : 0;
  const pro = proLane(ctx, lane, ka, kb);
  if (!rule && !pro && !d) return null;
  return (rule ? (rule.a === ka ? 1 : -1) * rule.w * 0.9 : 0) + (pro ? pro.d * PRO_LANE : 0) + solo;
}
const ruleOf = (ctx: BrainCtx, lane: Lane, a: string, b: string) => proOf(ctx.kb).rule.get(`${lane}|${ctx.model.keyOf[a]}|${ctx.model.keyOf[b]}`);
const keyed = (ctx: BrainCtx, hs: string[]) => hs.map((h) => ctx.model.keyOf[h]);
const kbOf = (ctx: BrainCtx, hs: string[]) => keyed(ctx, hs).map((k) => ctx.kb.champs[k]).filter((c): c is ChampKb => !!c);
/** Доля чемпиона на линии: турниры важнее ранкеда, плюс роли из базы знаний. */
function roleShare(ctx: BrainCtx, h: string, lane: Lane): number {
  const pr = ctx.kb.pro.roles[ctx.model.keyOf[h]];
  const s = pr ? (pr[lane] ?? 0) * 0.65 + ctx.model.laneShare(h, lane) * 0.35 : ctx.model.laneShare(h, lane);
  const roles = ctx.kb.champs[ctx.model.keyOf[h]]?.roles ?? [];
  return roles.includes(lane) ? Math.max(s, 0.2) : s;
}

// ───────── Линии: кто куда встанет ─────────

/** Кому из игроков стороны можно отдать чемпиона на этой линии. */
function canPlay(ctx: BrainCtx, side: Side, h: string, lane: Lane): boolean {
  const pl = ctx.teams[side].players?.find((p) => p.lane === lane);
  const pool = poolOf(pl);
  if (pool && !pool.includes(h)) return false;
  return roleShare(ctx, h, lane) > 0 || !!pool?.includes(h);
}

/** Вес чемпиона не на своей линии: почти ноль, но не ноль — чтобы пятёрка без стрелка не ломала всю раскладку. */
const OFF_LANE = 0.0005;

/** Вес «чемпион на этой линии»: доля его игр там (или 1, если игрок держит его в пуле на этой линии). */
function laneWeight(ctx: BrainCtx, side: Side, h: string, lane: Lane): number {
  if (!canPlay(ctx, side, h, lane)) return 0;
  const pl = ctx.teams[side].players?.find((p) => p.lane === lane);
  const share = roleShare(ctx, h, lane);
  return poolOf(pl) ? Math.max(share, 0.35) : share;
}

/**
 * Распределение уже взятых чемпионов по линиям: перебор всех раскладок (≤ 120),
 * вероятность раскладки = произведение весов. Возвращает для каждой линии: кто там с какой вероятностью.
 * Это и есть «флекс»: пока чемпион может встать на 2 линии, соперник не знает, кого контрить.
 * own — смотрит сама команда: она знает линии, назначенные капитаном. Соперник видит только вероятности.
 */
export function laneOdds(ctx: BrainCtx, side: Side, picks: string[], own = true): Map<Lane, Map<string, number>> {
  const out = new Map<Lane, Map<string, number>>(LANES.map((l) => [l, new Map()]));
  if (!picks.length) return out;
  const pins = own ? ctx.pins?.[side] : undefined;
  const pinnedLane = new Set(picks.map((h) => pins?.[h]).filter(Boolean));
  let total = 0;
  const acc: { lanes: Lane[]; w: number }[] = [];
  const rec = (i: number, used: Lane[], w: number) => {
    if (i === picks.length) {
      acc.push({ lanes: [...used], w });
      total += w;
      return;
    }
    for (const l of LANES) {
      if (used.includes(l)) continue;
      const pin = pins?.[picks[i]];
      if (pin ? pin !== l : pinnedLane.has(l)) continue;
      const lw = pin ? 1 : Math.max(OFF_LANE, laneWeight(ctx, side, picks[i], l));
      used.push(l);
      rec(i + 1, used, w * lw);
      used.pop();
    }
  };
  rec(0, [], 1);
  if (!total) return out;
  for (const a of acc) a.lanes.forEach((l, i) => out.get(l)!.set(picks[i], (out.get(l)!.get(picks[i]) ?? 0) + a.w / total));
  return out;
}

/** Самая вероятная раскладка целиком (для подписи линии в слоте). */
export function likelyLanes(ctx: BrainCtx, side: Side, picks: string[], own = true): Record<string, Lane> {
  const pins = own ? ctx.pins?.[side] : undefined;
  const pinnedLane = new Set(picks.map((h) => pins?.[h]).filter(Boolean));
  let best = -1;
  let res: Record<string, Lane> = {};
  const rec = (i: number, cur: Record<string, Lane>, used: Set<Lane>, w: number) => {
    if (i === picks.length) {
      if (w > best) (best = w), (res = { ...cur });
      return;
    }
    const pin = pins?.[picks[i]];
    for (const l of LANES) {
      if (used.has(l) || (pin ? pin !== l : pinnedLane.has(l))) continue;
      cur[picks[i]] = l;
      used.add(l);
      rec(i + 1, cur, used, w * (pin ? 1 : Math.max(OFF_LANE, laneWeight(ctx, side, picks[i], l))));
      used.delete(l);
      delete cur[picks[i]];
    }
  };
  rec(0, {}, new Set(), 1);
  return res;
}

/**
 * Какие линии ещё можно отдать новому пику: остальные при этом должны разойтись по своим линиям.
 * Олаф, Атрокс и Чо'Гат делят топ, лес и мид — но пока хотя бы одна раскладка освобождает мид, он свободен.
 */
function freeLanes(ctx: BrainCtx, side: Side, picks: string[]): Set<Lane> {
  const pins = ctx.pins?.[side];
  const minOff = (skip: Lane | null) => {
    let best = Infinity;
    const rec = (i: number, used: Set<Lane>, off: number) => {
      if (off >= best) return;
      if (i === picks.length) return void (best = off);
      const pin = pins?.[picks[i]];
      for (const l of LANES) {
        if (l === skip || used.has(l) || (pin && pin !== l)) continue;
        used.add(l);
        rec(i + 1, used, off + (pin || laneWeight(ctx, side, picks[i], l) >= 0.05 ? 0 : 1));
        used.delete(l);
      }
    };
    rec(0, new Set(), 0);
    return best;
  };
  const base = minOff(null);
  return new Set(LANES.filter((l) => minOff(l) <= base));
}

// ───────── Оценка пика ─────────

interface Pov {
  side: Side;
  st: DraftState;
  taken: Set<string>;
  myPicks: string[];
  enPicks: string[];
  myOdds: Map<Lane, Map<string, number>>;
  enOdds: Map<Lane, Map<string, number>>;
  free: Set<Lane>;
}
function pov(st: DraftState, side: Side, ctx: BrainCtx): Pov {
  const myPicks = picksOf(st, side);
  const enPicks = picksOf(st, other(side));
  return {
    side,
    st,
    taken: unavailable(st),
    myPicks,
    enPicks,
    myOdds: laneOdds(ctx, side, myPicks),
    enOdds: laneOdds(ctx, other(side), enPicks, false),
    free: freeLanes(ctx, side, myPicks),
  };
}

/** Мета-сила чемпиона на линии: тир-лист капитана, если задан, иначе WR ранкеда с поправкой на число игр. */
function metaPts(ctx: BrainCtx, side: Side, h: string, lane: Lane): Part | null {
  const own = ctx.tiers?.[side];
  const t = own?.[lane]?.[h] ?? own?.any?.[h];
  if (t) return { label: L(`Тир-лист капитана: ${t}`, `Captain's tier list: ${t}`), value: TIER_PTS[t], src: "tier" };
  const site = ctx.siteTiers?.[lane]?.[h] ?? ctx.siteTiers?.any?.[h];
  if (site) return { label: L(`Тир-лист компета: ${site}`, `Competitive tier list: ${site}`), value: TIER_PTS[site], src: "tier" };
  const s = ctx.model.stat(h, lane);
  if (!s) return null;
  return { label: L(`Ранкед: WR ${s.wr.toFixed(1)}% на линии`, `Ranked: ${s.wr.toFixed(1)}% WR in this lane`), value: (s.wr - 50) * trust(s.pr, 1.5) * SOLO };
}

const counterMemo = new WeakMap<BrainCtx, Map<string, { hero: string; d: number }[]>>();

/** Лучшие ответы соперника на этой линии (кто контрит h), из тех, кого он ещё может взять. */
function bestCounters(ctx: BrainCtx, p: Pov, h: string, lane: Lane, n = 3) {
  const en = other(p.side);
  // Список контрпиков не зависит от хода: считаем один раз, дальше только отсеиваем занятых
  let memo = counterMemo.get(ctx);
  if (!memo) counterMemo.set(ctx, (memo = new Map()));
  const id = `${en}|${lane}|${h}`;
  let list = memo.get(id);
  if (!list) {
    list = [];
    for (const e of ctx.model.heroes) {
      if (e === h || !canPlay(ctx, en, e, lane)) continue;
      const d = muPts(ctx, lane, e, h);
      if (d != null) list.push({ hero: e, d });
    }
    list.sort((a, b) => b.d - a.d);
    memo.set(id, list);
  }
  const out: { hero: string; d: number }[] = [];
  for (const x of list) {
    if (!p.taken.has(x.hero)) out.push(x);
    if (out.length === n) break;
  }
  return out;
}

/** Жёсткий контрпик на линии: перевес матчапа не меньше этого (правило механики ≈ 0.9–1.8, сильный турнирный/ранкед перевес ≈ 0.6+). */
const HARD_D = 0.6;
/** Эржан (полупро, 2026-12-23): имбы патча, которых открывают рано, хотя у них есть контрпики — сила и универсальность важнее.
 *  В данных этого нет (номера пика в турнирных драфтах нет), поэтому список — его слово. Новый патч — спросить Эржана заново. */
const OPEN_EARLY = new Set(["Ezreal", "Skarner", "Aatrox", "Ambessa"]);
/** Сильные чемпионы, которых соперник ещё может взять (турниры ≥ 25%), и линии, на которые он их поставит. Один раз на ход. */
const zoneMemo = new WeakMap<Pov, { h: string; k: string; pres: number; lanes: Lane[] }[]>();
function zoneTargets(ctx: BrainCtx, p: Pov) {
  let out = zoneMemo.get(p);
  if (out) return out;
  const en = other(p.side);
  const free = freeLanes(ctx, en, p.enPicks);
  out = [];
  for (const h of ctx.model.heroes) {
    if (p.taken.has(h)) continue;
    const k = ctx.model.keyOf[h];
    const pres = ctx.kb.pro.presence[k] ?? 0;
    if (pres < 0.25) continue;
    const lanes = LANES.filter((l) => free.has(l) && canPlay(ctx, en, h, l) && roleShare(ctx, h, l) >= 0.3);
    if (lanes.length) out.push({ h, k, pres, lanes });
  }
  zoneMemo.set(p, out);
  return out;
}
/** Сколько ваших банов идёт после этого хода до следующего пика соперника (турнирный порядок: у R3 — два). */
function bansBeforeFoePick(st: DraftState, side: Side): number {
  let n = 0;
  for (let i = st.actions.length + 1; i < st.steps.length; i++) {
    const s = st.steps[i];
    if (s.side !== side && s.kind === "pick") break;
    if (s.side === side && s.kind === "ban") n++;
  }
  return n;
}
/** Сколько у чемпиона жёстких контрпиков на линии среди тех, кого соперник ещё может взять (для замеров и тестов). */
export function hardCounters(ctx: BrainCtx, st: DraftState, side: Side, h: string, lane: Lane) {
  return bestCounters(ctx, pov(st, side, ctx), h, lane, 6).filter((c) => c.d >= HARD_D);
}

// Роль «кончается» (P83): сильных на линию почти не осталось — бери сейчас, второй фазой её добьют
const STRONG = (ctx: BrainCtx, h: string, l: Lane) => (ctx.kb.pro.presence[ctx.model.keyOf[h]] ?? 0) >= 0.08 && roleShare(ctx, h, l) >= 0.35;
const scarceMemo = new WeakMap<DraftState, { ctx: BrainCtx; m: Map<Lane, [number, number]> }>();
function scarcity(ctx: BrainCtx, p: Pov): Map<Lane, [number, number]> {
  const hit = scarceMemo.get(p.st);
  if (hit && hit.ctx === ctx) return hit.m;
  const m = new Map<Lane, [number, number]>();
  for (const l of LANES) {
    let all = 0;
    let left = 0;
    for (const h of ctx.model.heroes) {
      if (!STRONG(ctx, h, l)) continue;
      all++;
      if (!p.taken.has(h)) left++;
    }
    m.set(l, [left, all]);
  }
  scarceMemo.set(p.st, { ctx, m });
  return m;
}

const flexOf = (ctx: BrainCtx, p: Pov, h: string) =>
  LANES.filter((l) => p.free.has(l) && canPlay(ctx, p.side, h, l) && roleShare(ctx, h, l) >= 0.15);

const invCache = new WeakMap<Pov, { enLanes: Record<string, Lane>; was: boolean }>();
function pickParts(ctx: BrainCtx, p: Pov, h: string, lane: Lane, opts: { deny?: Pov } = {}): { score: number; parts: Part[] } {
  const parts: Part[] = [];
  const en = other(p.side);
  const m = metaPts(ctx, p.side, h, lane);
  if (m) parts.push(m);

  // Матчап на линии против уже взятых соперников (с учётом флекса — с вероятностью)
  let muSum = 0;
  let known = 0;
  p.enOdds.get(lane)!.forEach((prob, e) => {
    known += prob;
    muSum += prob * (muPts(ctx, lane, h, e) ?? 0);
  });
  const midKb = lane === "Mid" ? ctx.kb.champs[ctx.model.keyOf[h]] : undefined;
  const mage = !!midKb && midKb.dmg === "AP" && tag(midKb, "front") <= 1 && tag(midKb, "engage") <= 1;
  const brawler = !!midKb && !mage && tag(midKb, "front") + tag(midKb, "engage") >= 3;
  muSum *= mage ? 1.25 : brawler ? 0.8 : 1;
  if (known > 0.05 && Math.abs(muSum) >= 0.05) {
    const opp = [...p.enOdds.get(lane)!.entries()].sort((a, b) => b[1] - a[1])[0][0];
    const rule = ruleOf(ctx, lane, h, opp);
    const pl = proLane(ctx, lane, ctx.model.keyOf[h], ctx.model.keyOf[opp]);
    const laneImm = !!rule && !!ctx.kb.champs[ctx.model.keyOf[h]]?.ccImmune && /контрол/.test(rule.why);
    parts.push({ ...(laneImm ? { k: "ccImmune" } : {}), label: L(`Линия против ${name(ctx, opp)}${known < 0.95 ? " (если он туда встанет)" : ""}${rule ? `: ${rule.why}` : pl && muSum * (pl.wr - 50) > 0 && Math.abs(pl.wr - 50) >= 3 ? `: на турнирах ${pl.wr.toFixed(0)}% побед (игр: ${pl.n})` : ""}`, `Lane vs ${name(ctx, opp)}${known < 0.95 ? " (if he goes there)" : ""}${rule ? `: ${whyOf(rule)}` : pl && muSum * (pl.wr - 50) > 0 && Math.abs(pl.wr - 50) >= 3 ? `: ${pl.wr.toFixed(0)}% wins in tournaments (games: ${pl.n})` : ""}`), value: muSum });
  }

  if (lane === "Jungle") {
    const meJ = ctx.kb.champs[ctx.model.keyOf[h]];
    const [foe, prob] = [...p.enOdds.get("Jungle")!.entries()].sort((a, b) => b[1] - a[1])[0] ?? [];
    const foeJ = foe ? ctx.kb.champs[ctx.model.keyOf[foe]] : undefined;
    const n = meJ && foeJ && prob! >= 0.5 ? invadeNote(meJ, foeJ) : null;
    if (n) parts.push({ label: n.label, value: n.value });
    // P162: свои линии сильны рано и всё время бьются — им нужен гангающий лесник, а не фермер
    const lanesEarly = kbOf(ctx, p.myPicks).filter((c) => !c.clear);
    const early = lanesEarly.length >= 2 ? lanesEarly.reduce((s, c) => s + c.curve[0], 0) / lanesEarly.length : 0;
    const g = (meJ?.v?.ganker ?? 0) - (meJ?.v?.farmer ?? 0);
    if (g && early >= 2.3) parts.push({ label: g > 0 ? L("Ганкер под агрессивные линии: враги часто стоят без здоровья", "Ganker for aggressive lanes: enemies are often low on health") : L("Фермер, а линии агрессивные: ганги, которые они готовят, некому забрать", "A farmer, but the lanes are aggressive: nobody to cash in the ganks they set up"), value: 0.45 * g });
  }

  // Слепой пик: соперник ещё может законтрить на этой линии
  const enLeft = picksLeft(p.st, en, p.st.actions.length + 1);
  const open = 1 - Math.min(1, known);
  let counterAvg = 0;
  // Эржан: пик прямо перед вашими банами (R3) — можно взять то, что страшно брать вслепую, и тут же выбить его контрпики
  const shieldN = open > 0.05 && enLeft > 0 ? bansBeforeFoePick(p.st, p.side) : 0;
  // Тяжесть контрпиков вслепую: насколько лучшие ответы соперника перевешивают порог «жёсткого» (после ваших банов)
  let severity = 0;
  let hardNames: string[] = [];
  if (open > 0.05 && enLeft > 0) {
    const all = bestCounters(ctx, p, h, lane, 3 + shieldN);
    const shielded = all.slice(0, shieldN).filter((x) => x.d >= HARD_D);
    const c = all.slice(shieldN);
    // Вслепую соперник не знает, куда встанет флекс: тяжесть — по всем его линиям с весом «как часто там стоит».
    // Линия без данных о матчапах не считается «безопасной» — её просто нет в расчёте (Камилла в лесу ≠ без контрпиков).
    let wSum = 0;
    let worst: { hero: string; d: number }[] = [];
    let worstSev = -1;
    for (const l of new Set([lane, ...flexOf(ctx, p, h)])) {
      const list = bestCounters(ctx, p, h, l, 3 + shieldN).slice(shieldN);
      if (!list.length) continue;
      const hard = list.filter((x) => x.d >= HARD_D);
      const s = hard.slice(0, 3).reduce((a, x) => a + x.d - HARD_D, 0);
      const w = Math.max(0.05, roleShare(ctx, h, l));
      severity += s * w;
      wSum += w;
      if (s > worstSev) (worstSev = s), (worst = hard);
    }
    severity = wSum ? (severity / wSum) * open : 0;
    hardNames = worst.slice(0, 2).map((x) => name(ctx, x.hero));
    if (shielded.length) parts.push({ label: L(`Следом ваши баны: выбьете его контрпики (${shielded.map((x) => name(ctx, x.hero)).join(", ")})`, `Your bans come next: you can remove his counterpicks (${shielded.map((x) => name(ctx, x.hero)).join(", ")})`), value: 0.25 * shielded.length });
    if (c.length) {
      const avg = c.reduce((s, x) => s + x.d, 0) / c.length;
      counterAvg = Math.max(0, avg);
      // Чем меньше пиков у соперника осталось, тем выше шанс, что контрпик он прибережёт на эту линию
      const risk = -Math.max(0, avg) * open * (enLeft >= 3 ? 0.45 : enLeft === 2 ? 0.6 : 0.8);
      if (risk <= -0.05) parts.push({ label: L(`Риск контрпика (${c.map((x) => name(ctx, x.hero)).join(", ")})`, `Counterpick risk (${c.map((x) => name(ctx, x.hero)).join(", ")})`), value: risk });
    }
  }

  // Напарники: как чемпион играет с уже взятыми союзниками
  for (const a of p.myPicks) {
    const pt = ctx.model.partner(h, a);
    if (!pt) continue;
    const d = clamp((pt.wr - ctx.model.partnerBase(h)) * trust(pt.pr, PT_HALF) * 0.6, PT_CAP) * SOLO_PAIR;
    if (Math.abs(d) >= 0.15) parts.push({ label: L(`Ранкед: в паре + ${name(ctx, a)}: WR ${pt.wr.toFixed(1)}%`, `Ranked: paired with ${name(ctx, a)}: ${pt.wr.toFixed(1)}% WR`), value: d });
  }

  // Состав: связки, чего не хватает, что делает с их командой
  const key = ctx.model.keyOf[h];
  const meKb = ctx.kb.champs[key];
  const allies = keyed(ctx, p.myPicks);
  const foes = keyed(ctx, p.enPicks);
  const links = setupsWith(ctx.kb, key, allies).sort((a, b) => b.w - a.w);
  links.slice(0, 2).forEach((s, i) => {
    const mates = s.champs.filter((c) => c !== key).map((c) => nameFn(c)).join(L(" и ", " and "));
    parts.push({ label: L(`Связка + ${mates}: ${s.why}`, `Combo with ${mates}: ${whyOf(s)}`), value: s.w * (i ? 0.3 : 0.75) * (mage ? 0.8 : brawler ? 1.25 : 1) });
  });
  for (const a of allies) {
    const d = proDuo(ctx, key, a);
    if (d && Math.abs(d.value) >= 0.12) parts.push(d);
  }
  const broken = setupsOf(ctx.kb, foes).find((s) => s.by.includes(key));
  // Против кого работает в драке, независимо от линии (разборы WR-видео)
  for (const f of foes)
    for (const c of ctx.kb.counters ?? []) {
      if (c.a === key && c.b === f) parts.push({ label: L(`Против ${nameFn(f)}: ${c.why}`, `Against ${nameFn(f)}: ${whyOf(c)}`), value: c.w * 0.7 });
      else if (c.a === f && c.b === key) parts.push({ label: L(`${nameFn(f)} у них: ${c.why}`, `Their ${nameFn(f)}: ${whyOf(c)}`), value: -c.w * 0.7 });
    }
  // Эржан: зонирующий пик — красные берут не Галио под Камиллу, а Джакса или Xayah, и синим Камиллу уже не взять.
  // Плюс за то, что пик жёстко контрит сильного чемпа, которого соперник ещё может взять (на той же линии или в драке).
  if (enLeft >= 1 && p.myPicks.length <= 3 && meKb) {
    let zone: { t: string; why: string; v: number } | null = null;
    for (const z of zoneTargets(ctx, p)) {
      if (z.h === h) continue;
      const tKb = ctx.kb.champs[z.k];
      let why = "";
      if (z.lanes.includes(lane) && (muPts(ctx, lane, h, z.h) ?? 0) >= HARD_D) why = L(`${name(ctx, h)} — жёсткий контрпик на линии «${laneRu(lane)}»`, `${name(ctx, h)} is a hard counterpick in the ${laneName(lane)} lane`);
      else if (tKb?.pointEngage && mech(meKb, "untarget")) why = L("неуязвимость ломает этот прицельный вход в драке", "invulnerability breaks this targeted engage in fights");
      else if ((ctx.kb.counters ?? []).some((c) => c.a === key && c.b === z.k && c.w >= 0.6)) why = L(`${name(ctx, h)} контрит в драке`, `${name(ctx, h)} counters him in fights`);
      if (!why) continue;
      const v = 0.7 * Math.min(1, z.pres / 0.4);
      if (!zone || v > zone.v) zone = { t: z.h, why, v };
    }
    if (zone) parts.push({ label: L(`Закрывает им ${name(ctx, zone.t)}: ${zone.why}`, `Takes ${name(ctx, zone.t)} away from them: ${zone.why}`), value: zone.v });
  }
  if (broken) parts.push({ ...(meKb?.ccImmune === 2 ? { k: "ccImmune" } : {}), label: L(`Ломает их связку ${broken.champs.map((c) => nameFn(c)).join(" + ")}`, `Breaks their combo ${broken.champs.map((c) => nameFn(c)).join(" + ")}`), value: broken.w * 0.6 });
  if (meKb) {
    for (const n of fitNotes(kbOf(ctx, p.myPicks), meKb)) parts.push({ label: n.label, value: n.value });
    for (const n of versusNotes(kbOf(ctx, p.enPicks), meKb)) parts.push({ ...(n.id === "ccImmune" ? { k: "ccImmune" } : {}), label: n.label, value: n.value });
    const br = bridgeNote(kbOf(ctx, p.myPicks), kbOf(ctx, p.enPicks), meKb);
    if (br) parts.push({ label: br.label, value: br.value });
    // Эржан: лес + саппорт + ещё один сильны на 1 уровне — «пипец для энеми». Пик, который ЗАМЫКАЕТ такой сетап, — плюс
    if (p.myPicks.length >= 2 && strongStart(meKb)) {
      const en = other(p.side);
      // Раскладка соперника и «сетап уже есть» — одни на весь ход: считаются один раз на ход, а не на каждого чемпиона
      let inv = invCache.get(p);
      if (!inv) {
        const enLanes = likelyLanes(ctx, en, p.enPicks, false);
        inv = { enLanes, was: !!lvl1Invade(ctx, p.side, { [p.side]: likelyLanes(ctx, p.side, p.myPicks), [en]: enLanes } as Record<Side, Record<string, Lane>>, true) };
        invCache.set(p, inv);
      }
      const { enLanes, was } = inv;
      const pinned = { ...ctx, pins: { ...ctx.pins, [p.side]: { ...ctx.pins?.[p.side], [h]: lane } } };
      const now = was ? null : lvl1Invade(ctx, p.side, { [p.side]: likelyLanes(pinned, p.side, [...p.myPicks, h]), [en]: enLanes } as Record<Side, Record<string, Lane>>, true);
      if (now) parts.push({ label: now.sure ? L("Замыкает вторжение на 1 уровне: их лес и саппорт слабы на старте", "Completes a level 1 invade: their jungler and support are weak at the start") : L("Замыкает сетап на вторжение 1 уровня (если у них слабый старт)", "Completes a level 1 invade setup (if their start is weak)"), value: now.sure ? 0.9 : 0.4 });
    }
  }
  // Компет-мета по турнирам — пока нет тир-листа компета (капитана или сайта): его оценка главнее
  if (m?.src !== "tier") {
    const games = ctx.kb.pro.games;
    const pres = games >= 20 ? ctx.kb.pro.presence[key] ?? 0 : 0;
    // Эржан: «часто пикали» не значит «пикай первым» — профи прячут легко контрящихся до 3-го или последнего пика.
    // В первых двух пиках вслепую бонус тем меньше, чем жёстче контрпики; почти не контрящихся сильных — открывают рано.
    const early = p.myPicks.length <= 1 && enLeft >= 3;
    const imba = OPEN_EARLY.has(key);
    const keep = early && !imba ? 1 / (1 + severity / 2) : 1;
    if (pres >= 0.1)
      parts.push({
        label: L(`Турниры: в ${Math.round(pres * 100)}% игр взят или забанен${keep < 0.7 ? ` — но так рано его законтрят (${hardNames.join(", ")}): профи берут его позже` : ""}`, `Tournaments: picked or banned in ${Math.round(pres * 100)}% of games${keep < 0.7 ? ` — but this early he gets countered (${hardNames.join(", ")}): pros pick him later` : ""}`),
        value: Math.min(PRO_CAP, pres * PRO_K) * keep,
      });
    // Профи его почти не трогают: сила в ранкеде не значит силу в компете
    // Не берут сейчас — это мета патча, а не «не компетный»: минус маленький
    else if (games >= 100 && pres < 0.03) parts.push({ label: L("Сейчас на турнирах почти не берут (мета)", "Barely picked in tournaments right now (meta)"), value: -NO_META * Math.min(1, games / 300) });
    if (early && open > 0.5 && imba) parts.push({ label: L("Открывают рано: имба этого патча — контрпики его не спасают (Эржан)", "Opened early: overpowered this patch — counterpicks don't stop him (Erzhan)"), value: 0.6 });
    else if (early && open > 0.5 && severity < 0.4 && pres >= 0.25) parts.push({ label: L("Можно открыть рано: сильный, а жёстких контрпиков почти нет", "Safe to open early: strong, with almost no hard counterpicks"), value: 0.4 });
  }

  // Сайлас крадёт ульты (P350, P192): решающая ульта вслепую — риск, а сам Сайлас ценнее против таких ульт
  const sylas = ctx.model.idOfKey?.Sylas;
  if (sylas && h !== sylas && meKb?.init && enLeft > 0 && !p.taken.has(sylas)) {
    // Риск = насколько Сайлас в ходу: турниры, иначе ранкед (вышел в 7.3, турнирных данных по нему ещё нет)
    const pr = Math.max(0, ...LANES.filter((l) => canPlay(ctx, en, sylas, l)).map((l) => ctx.model.stat(sylas, l)?.pr ?? 0));
    const odds = Math.min(1, Math.max((ctx.kb.pro.presence.Sylas ?? 0) / 0.2, pr / 8));
    if (odds >= 0.2) parts.push({ label: L("Сайлас у них ещё свободен: украдёт решающую ульту", "Sylas is still open for them: he will steal a decisive ult"), value: -0.35 * odds });
  }
  if (h === sylas) {
    const ults = kbOf(ctx, p.enPicks).filter((c) => c.init).length;
    if (ults) parts.push({ label: L(`Украдёт их решающие ульты (${ults})`, `Steals their decisive ults (${ults})`), value: 0.3 * Math.min(2, ults) });
  }

  // Флекс: может встать на 2+ свободные линии и соперник ещё будет пикать
  const flexLanes = flexOf(ctx, p, h);
  // Флекс дороже в первых пиках: пока роли не раскрыты, сопернику не на что отвечать (P75)
  if (flexLanes.length >= 2 && enLeft >= 2)
    parts.push({ label: L(`Флекс: ${flexLanes.map(laneRu).join(" / ")} — соперник не знает, кого контрить`, `Flex: ${flexLanes.map(laneName).join(" / ")} — the opponent doesn't know what to counter`), value: Math.min(0.9, 0.45 * (flexLanes.length - 1) * (p.myPicks.length <= 2 ? 1.3 : 1)) });
  // Предпоследний пик между двумя оставшимися ролями: соперник гадает, какую дыру вы закроете последней (P80)
  else if (p.free.size === 2 && flexLanes.length === 2 && enLeft >= 1) parts.push({ label: L("Закрывает любую из двух оставшихся ролей — соперник не знает, какая останется", "Fits either of the two remaining roles — the opponent doesn't know which one is left"), value: 0.5 });

  const [left, all] = scarcity(ctx, p).get(lane)!;
  if (all >= 4 && left <= Math.max(2, all * 0.4) && p.myPicks.length < 4 && STRONG(ctx, h, lane))
    parts.push({ label: L(`Роль «${laneRu(lane)}»: сильных осталось ${left} из ${all} — бери сейчас, потом не будет`, `${laneName(lane)} role: ${left} of ${all} strong picks left — take it now, they won't be there later`), value: 0.7 });

  // Игрок: буква чемпиона в его личном тир-листе (пул), общий уровень, руки
  const pl = ctx.teams[p.side].players?.find((x) => x.lane === lane);
  if (pl) {
    const lvl = (pl.level - 3) * 0.5;
    const g = gradeOf(pl, h);
    if (g && g !== "B") parts.push({ label: L(`${pl.nick}: ${g} в его тир-листе`, `${pl.nick}: ${g} in their tier list`), value: GRADE_PTS[g] + (TOP(g) ? Math.max(0, lvl) : 0) });
    else if (Math.abs(lvl) >= 0.25) parts.push({ label: L(`Уровень ${pl.nick}`, `${pl.nick}'s level`), value: lvl * 0.5 });
    // «Флип»: буква S/A+ на этом чемпе важнее общих рук — на нём игрок тянет механику
    const sk = ctx.kb.champs[ctx.model.keyOf[h]]?.skill;
    if (pl.mech && sk != null && sk > pl.mech && !TOP(g)) parts.push({ label: L(`Сложный для ${pl.nick}: механически не вытянет`, `Too hard for ${pl.nick}: mechanically out of reach`), value: -(sk - pl.mech) * 1.2 });
    // S-игрок (S в макро и микро): строим вокруг него — мета-пики из его S, ласт-пик или сразу, если контрпика нет
    if (isStar(pl) && TOP(g)) {
      const meta = STRONG(ctx, h, lane);
      parts.push({ label: L(`Строим вокруг ${pl.nick}: S-игрок${meta ? " на мета-чемпе" : ""}`, `Building around ${pl.nick}: S-player${meta ? " on a meta champion" : ""}`), value: meta ? 0.6 : 0.3 });
      const early = p.free.size >= 3 && enLeft > 0 && open > 0.05;
      if (early && counterAvg >= 0.8) parts.push({ label: L(`Оставь ${pl.nick} ласт-пик: этого чемпа законтрят`, `Save the last pick for ${pl.nick}: this champion gets countered`), value: -0.5 });
      else if (early && counterAvg < 0.4 && meta) parts.push({ label: L(`Контрпика нет — ${pl.nick} можно брать сразу`, `No counterpick — ${pl.nick} can take it right away`), value: 0.4 });
    }
  }
  // P353 (Aspira: финал Wild Rounds Bo7; SamCro: WCS Вьетнам; Эржан: «чем глубже, тем проще… если мета похожа — чем легче, тем лучше»):
  // простой в исполнении чемпион ценнее; на первой карте — чуть-чуть, с каждой картой фирлеса сильнее (сыгранные: 10 на карту)
  const skill = ctx.kb.champs[ctx.model.keyOf[h]]?.skill;
  if (skill != null && skill !== 2) {
    const map = Math.floor(p.st.locked.length / 10) + 1;
    const w = Math.min(1, 0.2 + 0.15 * (map - 1));
    const deep = map >= 3;
    parts.push(
      skill < 2
        ? { label: deep ? L(`Прост в исполнении — на ${map}-й карте серии это особенно ценно`, `Easy to execute — especially valuable on map ${map} of the series`) : L("Прост в исполнении: план легче реализовать", "Easy to execute: the plan is easier to carry out"), value: w * (2 - skill) }
        : { label: deep ? L(`Сложен в исполнении — на ${map}-й карте серии ошибки дороже`, `Hard to execute — mistakes cost more on map ${map} of the series`) : L("Сложен в исполнении: план труднее реализовать", "Hard to execute: the plan is harder to carry out"), value: -w * (skill - 2) },
    );
  }

  // Отказ сопернику: этот чемпион нужен и им — по их составу и по их пулам
  if (opts.deny) {
    const ep = opts.deny;
    let best = 0;
    for (const l of LANES) {
      if (!ep.free.has(l) || !canPlay(ctx, en, h, l)) continue;
      const v = pickParts(ctx, ep, h, l).score;
      if (v > best) best = v;
    }
    const owner = ctx.teams[en].players?.find((x) => TOP(gradeOf(x, h)));
    if (owner && best > 0.3) parts.push({ label: L(`Забираем у соперника: у ${owner.nick} он в ${gradeOf(owner, h)}`, `Taking it from the opponent: ${owner.nick} has him at ${gradeOf(owner, h)}`), value: best * (p.myPicks.length ? 0.4 : 0.25) });
    else if (best > 0.6) parts.push({ label: L("Забираем у соперника (он тоже его хочет)", "Taking it from the opponent (they want him too)"), value: best * (p.myPicks.length ? 0.3 : 0.15) });
  }

  return { score: parts.reduce((s, x) => s + x.value, 0), parts: dedupe(parts) };
}

/** Один факт — один зачёт: пункты про одно и то же (k) идут целиком только у сильнейшего, повторы ×0.3. */
function dedupe(parts: Part[]): Part[] {
  const best = new Map<string, Part>();
  for (const x of parts) if (x.k && x.value > 0 && (!best.has(x.k) || x.value > best.get(x.k)!.value)) best.set(x.k, x);
  return best.size ? parts.map((x) => (x.k && x.value > 0 && best.get(x.k) !== x ? { ...x, value: x.value * 0.3 } : x)) : parts;
}

/** Цена пятёрки, где кто-то стоит не на своей линии: никакая связка её не окупает. */
const OFF_ROLE = 6;
/** Цена чемпиона не из пула игрока: играть можно, но хуже. */
const OUT_OF_POOL = 3;
/** Буква в тир-листе игрока → очки (S ≈ прежний «комфорт»). B — играет, но без бонуса. */
const GRADE_PTS: Record<Grade, number> = { S: 0.8, "A+": 0.55, A: 0.3, B: 0 };

/** Варианты пика для стороны, лучшие сверху. */
export function rankPicks(ctx: BrainCtx, st: DraftState, side: Side): Option[] {
  const p = pov(st, side, ctx);
  const ep = pov(st, other(side), ctx);
  const out: Option[] = [];
  for (const h of ctx.model.heroes) {
    if (p.taken.has(h)) continue;
    let best: Option | null = null;
    for (const l of LANES) {
      if (!p.free.has(l) || !canPlay(ctx, side, h, l)) continue;
      const { score, parts } = pickParts(ctx, p, h, l, { deny: ep });
      // Свободных линий может быть мало: пик, который ломает раскладку, хуже
      const fit = laneWeight(ctx, side, h, l);
      const s = score - (fit < 0.15 ? 1.5 : 0);
      if (!best || s > best.score) best = { hero: h, score: s, lane: l, flex: flexOf(ctx, p, h), parts: fit < 0.15 ? [...parts, { label: L("Редко играется на этой линии", "Rarely played in this lane"), value: -1.5 }] : parts };
    }
    if (!best) {
      // Его линии уже заняты: считаем на любой свободной, с честным штрафом
      const l = ctx.teams[side].players ? null : likelyLanes(ctx, side, [...p.myPicks, h])[h] ?? null;
      if (l) {
        const { score, parts } = pickParts(ctx, p, h, l);
        best = { hero: h, score: score - OFF_ROLE, lane: l, flex: [], offRole: true, parts: [...parts, { label: L("Кому-то из своих придётся играть не свою роль", "Someone on your team will have to play off-role"), value: -OFF_ROLE }] };
      }
    }
    if (best) out.push(best);
  }
  // Пул выбит банами (пинч): пропустить пик нельзя — игрок возьмёт чемпиона не из пула
  if (!out.length && ctx.teams[side].players) {
    const loose = { ...ctx, teams: { ...ctx.teams, [side]: { ...ctx.teams[side], players: null } } };
    return rankPicks(loose, st, side).map((o) => ({ ...o, score: o.score - OUT_OF_POOL, parts: [...o.parts, { label: L("Не из пула: его пул выбит банами", "Outside the pool: the player's pool is banned out"), value: -OUT_OF_POOL }] }));
  }
  return out.sort((a, b) => b.score - a.score);
}

/** Варианты бана для стороны: насколько чемпион опасен в руках соперника. */
export function rankBans(ctx: BrainCtx, st: DraftState, side: Side): Option[] {
  const en = other(side);
  const ep = pov(st, en, ctx);
  const mine = pov(st, side, ctx);
  const enTeam = ctx.teams[en].players;
  const out: Option[] = [];
  // Щит-бан: наш взятый чемпион ещё без соперника на линии — баним его худшие контрпики (R3 + два бана после)
  const shield = new Map<string, { of: string; d: number }>();
  if (picksLeft(st, en, st.actions.length + 1) > 0) {
    const myLanes = likelyLanes(ctx, side, mine.myPicks);
    for (const m of mine.myPicks) {
      const lm = myLanes[m];
      if (!lm) continue;
      let known = 0;
      mine.enOdds.get(lm)?.forEach((pr) => (known += pr));
      if (known >= 0.5) continue;
      for (const c of bestCounters(ctx, mine, m, lm, 3)) if (c.d >= 0.3 && (shield.get(c.hero)?.d ?? 0) < c.d) shield.set(c.hero, { of: m, d: c.d });
    }
  }
  for (const h of ctx.model.heroes) {
    if (ep.taken.has(h)) continue;
    if (enTeam && !enTeam.some((pl) => { const pool = poolOf(pl); return !pool || pool.includes(h); })) {
      continue; // ни у кого из соперников нет в пуле — бан впустую
    }
    let best: Option | null = null;
    for (const l of LANES) {
      if (!ep.free.has(l) || !canPlay(ctx, en, h, l)) continue;
      const { score, parts } = pickParts(ctx, ep, h, l);
      const fit = roleShare(ctx, h, l);
      const s = score * Math.max(0.3, fit);
      if (!best || s > best.score) best = { hero: h, score: s, lane: l, flex: flexOf(ctx, ep, h), parts: parts.map((x) => ({ ...x, label: L(`У них: ${x.label}`, `For them: ${x.label}`) })) };
    }
    if (!best) continue;
    // Мета-давление: часто банят и часто берут на высоком ранге = соперник почти наверняка готов на нём играть
    const st0 = best.lane ? ctx.model.stat(h, best.lane) : undefined;
    // Ранкед: часто берут и банят — это соло-мета, вес как у всего ранкеда (SOLO)
    if (st0 && st0.br + st0.pr > 15 && !enTeam) best.parts.push({ label: L(`Ранкед: часто берут/банят (PR ${st0.pr.toFixed(1)}% · BR ${st0.br.toFixed(1)}%)`, `Ranked: often picked/banned (PR ${st0.pr.toFixed(1)}% · BR ${st0.br.toFixed(1)}%)`), value: Math.min(1.2, (st0.br + st0.pr - 15) / 20) * SOLO });
    const sh = shield.get(h);
    // P231: контр-бан = насколько бьёт × как часто его берут
    if (sh) {
      const often = 0.6 + 0.8 * Math.min(1, (ctx.kb.pro.presence[ctx.model.keyOf[h]] ?? 0) / 0.3);
      best.parts.push({ label: L(`Прикрывает нашего ${name(ctx, sh.of)} от контрпика`, `Protects our ${name(ctx, sh.of)} from a counterpick`), value: sh.d * 0.6 * often });
    }
    const phase1 = st.actions.length < 6;
    const key = ctx.model.keyOf[h];
    const hk = ctx.kb.champs[key];
    // P241: бан добивает роль соперника — останется ≤2 сильных, раскрывать её придётся рано
    if (phase1 && best.lane && ep.free.has(best.lane) && STRONG(ctx, h, best.lane)) {
      const [left, all] = scarcity(ctx, ep).get(best.lane)!;
      if (all >= 4 && left - 1 <= 2) best.parts.push({ label: L(`Выжимает их роль «${laneRu(best.lane)}»: сильных останется ${left - 1} — придётся раскрыть её рано`, `Squeezes their ${laneName(best.lane)} role: ${left - 1} strong picks will be left — they'll have to reveal it early`), value: 0.4 });
    }
    // P255: у красных R1–R2 подряд — синие баны разбивают их самую частую турнирную пару
    if (phase1 && side === "blue") {
      let pair: string | null = null;
      for (const d of ctx.kb.pro.duos) {
        if (d[2] < 5 || d[3] < 1.5 || (d[0] !== key && d[1] !== key)) continue;
        const mate = ctx.model.idOfKey?.[d[0] === key ? d[1] : d[0]];
        if (mate && !ep.taken.has(mate)) { pair = d[0] === key ? d[1] : d[0]; break; }
      }
      if (pair) best.parts.push({ label: L(`Разбивает их пару ${name(ctx, h)} + ${nameFn(pair)}: у красных два пика подряд`, `Splits their pair ${name(ctx, h)} + ${nameFn(pair)}: red has two picks in a row`), value: 0.3 });
    }
    // P242 / P193: вторая фаза — защищаем свой план: составу на отход и дальность опасен гарантированный вход
    if (!phase1 && hk && mine.myPicks.length >= 3) {
      const ours = kbOf(ctx, mine.myPicks);
      const plan = planOf(ours)?.id;
      const stand = ours.filter((c) => (c.v?.anti_engage ?? 0) + (c.v?.disengage ?? 0) > 0 || tag(c, "peel") >= 2).length;
      if (hk.v?.unstoppable_engage && stand >= 2) best.parts.push({ label: L("Его вход не остановить отходом, а наш состав держится на отходе", "His engage can't be stopped by disengage, and our comp relies on disengage"), value: 0.6 });
      else if (hk.init && (plan === "poke" || plan === "protect")) best.parts.push({ label: L("Защищает наш план: убирает их гарантированный вход", "Protects our plan: removes their guaranteed engage"), value: 0.5 });
    }
    // Целевой бан: комфорт конкретного игрока соперника
    const target = enTeam?.find((pl) => TOP(gradeOf(pl, h)));
    if (target) {
      const tg = gradeOf(target, h)!;
      best.parts.push({ label: L(`Целевой бан: у ${target.nick} он в ${tg}${isStar(target) ? " (S-игрок)" : ""}`, `Target ban: ${target.nick} has him at ${tg}${isStar(target) ? " (S-player)" : ""}`), value: (tg === "S" ? 1 : 0.7) + Math.max(0, (target.level - 3) * 0.5) + (isStar(target) ? 0.3 : 0) });
    }
    // Не баним своё: если чемпион нужен нам больше, чем им, лучше его взять
    let ownV = 0;
    for (const l of LANES) if (mine.free.has(l) && canPlay(ctx, side, h, l)) ownV = Math.max(ownV, pickParts(ctx, mine, h, l).score);
    if (ownV > 1.5 && pickBeforeThem(st, side)) best.parts.push({ label: L("Он хорош и для нас — может, лучше взять", "He's good for us too — maybe pick him instead"), value: -ownV * 0.25 });
    best.score = best.parts.reduce((s, x) => s + x.value, 0);
    out.push(best);
  }
  // Все чемпионы из пулов соперника уже разобраны — баним сильнейших вне пула, бан не пропадает
  if (!out.length && enTeam) return rankBans({ ...ctx, teams: { ...ctx.teams, [en]: { ...ctx.teams[en], players: null } } }, st, side);
  return out.sort((a, b) => b.score - a.score);
}

/** Наш следующий пик раньше, чем их? Тогда сильного чемпиона выгоднее взять, чем банить. */
function pickBeforeThem(st: DraftState, side: Side): boolean {
  for (let i = st.actions.length + 1; i < st.steps.length; i++) if (st.steps[i].kind === "pick") return st.steps[i].side === side;
  return false;
}

/** Варианты на текущий ход. */
export function rankMoves(ctx: BrainCtx, st: DraftState): Option[] {
  const s = currentStep(st);
  if (!s) return [];
  return s.kind === "ban" ? rankBans(ctx, st, s.side) : rankPicks(ctx, st, s.side);
}

// ───────── Ход ИИ ─────────

/** Вкус капитана: −1…+1 на чемпиона, один и тот же весь драфт. Подсказок игроку не касается. */
function taste(seed: number, hero: string): number {
  let x = seed ^ 0x9e3779b9;
  for (const c of hero) x = Math.imul(x ^ c.charCodeAt(0), 0x5bd1e995) ^ (x >>> 13);
  return ((x >>> 0) % 2001) / 1000 - 1;
}

/** Сила ИИ-соперника: 1 — новичок (часто ошибается), 2 — средний, 3 — сильный кэп. */
export function aiMove(ctx: BrainCtx, st: DraftState, level: 1 | 2 | 3, rnd = Math.random): string | null {
  // Чемпион без своей линии — только если иначе никак (аудит: ИИ собрал пятёрку без стрелка, Мальфит ушёл на дракона)
  const all = rankMoves(ctx, st);
  const fit = all.some((o) => !o.offRole) ? all.filter((o) => !o.offRole) : all;
  const opts = fit
    .map((o) => ({ ...o, score: o.score + taste(st.seed, o.hero) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, level === 3 ? 3 : level === 2 ? 6 : 12);
  if (!opts.length) return null;
  const temp = level === 3 ? 0.25 : level === 2 ? 0.7 : 1.6;
  const w = opts.map((o) => Math.exp((o.score - opts[0].score) / temp));
  let x = rnd() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < opts.length; i++) if ((x -= w[i]) <= 0) return opts[i].hero;
  return opts[0].hero;
}

// ───────── Оценка шансов ─────────

export interface Forecast {
  blue: number; // % шанса синих
  /** Состав каждой стороны словами: план победы, связки, дыры. */
  /** edges — чем состав бьёт именно этого соперника (кто уходит от их входа, кто срывает их план). */
  teams: Record<Side, { plan: string | null; links: string[]; holes: string[]; edges: string[] }>;
  lanes: { lane: Lane; blue: string | null; red: string | null; value: number }[];
}
/** Прикидка шанса по линиям и напарникам. Не точный прогноз: только то, что видно в данных ранкеда. */
export function forecast(ctx: BrainCtx, st: DraftState): Forecast {
  const bl = likelyLanes(ctx, "blue", picksOf(st, "blue"));
  const rd = likelyLanes(ctx, "red", picksOf(st, "red"));
  const byLane = (m: Record<string, Lane>) => Object.fromEntries(Object.entries(m).map(([h, l]) => [l, h])) as Partial<Record<Lane, string>>;
  const B = byLane(bl);
  const R = byLane(rd);
  let total = 0;
  const lanes = LANES.map((lane) => {
    const b = B[lane] ?? null;
    const r = R[lane] ?? null;
    let v = 0;
    const meta = (side: Side, h: string) => metaPts(ctx, side, h, lane)?.value ?? 0;
    if (b) v += meta("blue", b);
    if (r) v -= meta("red", r);
    if (b && r) {
      v += muPts(ctx, lane, b, r) ?? 0;
    }
    total += v;
    return { lane, blue: b, red: r, value: r1(v) };
  });
  const syn = (side: Side) => {
    const ps = picksOf(st, side);
    let s = 0;
    for (let i = 0; i < ps.length; i++)
      for (let j = i + 1; j < ps.length; j++) {
        const pt = ctx.model.partner(ps[i], ps[j]);
        if (pt) s += clamp((pt.wr - ctx.model.partnerBase(ps[i])) * trust(pt.pr, PT_HALF) * 0.3, PT_CAP) * SOLO_PAIR;
      }
    const ks = keyed(ctx, ps);
    for (const l of setupsOf(ctx.kb, ks).sort((a, b) => b.w - a.w).slice(0, 3)) s += l.w * 0.7;
    for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) s += proDuo(ctx, ks[i], ks[j])?.value ?? 0;
    return s + compScore(kbOf(ctx, ps), kbOf(ctx, picksOf(st, other(side))));
  };
  total += syn("blue") - syn("red");
  // Проверка на ~12 000 турнирных игр: по одному драфту победителя не угадать (точность как у монетки).
  // Поэтому перевес держим в пределах ±8 и не выдаём за прогноз матча.
  const blue = 50 + 8 * Math.tanh(total / 12);
  // P112: обе боковые линии проиграны — зажмут с краёв, общий бой не спасёт
  const lv = (l: Lane) => lanes.find((x) => x.lane === l)?.value ?? 0;
  const sidesLost = (side: Side) => (side === "blue" ? lv("Baron") <= -0.8 && lv("Dragon") <= -0.8 : lv("Baron") >= 0.8 && lv("Dragon") >= 0.8);
  const lanesOf = { blue: bl, red: rd };
  const plans = { blue: planOf(kbOf(ctx, picksOf(st, "blue"))), red: planOf(kbOf(ctx, picksOf(st, "red"))) };
  const about = (side: Side) => {
    const ps = picksOf(st, side);
    const cs = kbOf(ctx, ps);
    const en = kbOf(ctx, picksOf(st, other(side)));
    const plan = plans[side];
    const tempo = tempoOf(cs);
    const holes = [...holesOf(cs), ...(ps.length === 5 && sidesLost(side) ? [L("обе боковые линии проигрываются: зажмут с краёв", "both side lanes are losing: you'll get squeezed from the edges")] : [])];
    // Аудит: у обеих «врываться» — и ни слова, у кого вход сильнее. Тот же план — слабейшему говорим прямо
    const foe = plans[other(side)];
    if (plan && foe && plan.id === foe.id && cs.length >= 4 && en.length >= 4) {
      const mine = planScores(cs)[plan.id];
      const theirs = planScores(en)[plan.id];
      if (theirs - mine >= 0.4)
        holes.push(
          plan.id === "engage"
            ? L(`у соперника тоже вход, и он сильнее (начинают бой: у них ${inits(en)}, у вас ${inits(cs)}) — их драку 5 на 5 не принимать`, `the opponent also has engage, and theirs is stronger (fight starters: they have ${inits(en)}, you have ${inits(cs)}) — don't take their 5v5 fight`)
            : L(`у соперника тот же план, и у них он сильнее`, `the opponent has the same plan, and theirs is stronger`),
        );
    }
    // Аудит: ИИ собрал пятёрку без стрелка — кто встал не на свою линию, должно быть видно
    if (ps.length === 5)
      for (const [h, l] of Object.entries(lanesOf[side]))
        if (!ctx.pins?.[side]?.[h] && roleShare(ctx, h, l) < 0.05 && !poolOf(ctx.teams[side].players?.find((p) => p.lane === l))?.includes(h))
          holes.push(L(`${name(ctx, h)} встанет не на свою линию (${laneRu(l)}): своего чемпиона там нет`, `${name(ctx, h)} will play off-lane (${laneName(l)}): no champion of that lane there`));
    const links = setupsOf(ctx.kb, keyed(ctx, ps)).sort((a, b) => b.w - a.w).slice(0, 3).map((l) => `${l.champs.map((c) => nameFn(c)).join(" + ")}: ${whyOf(l)}`);
    const inv = lvl1Invade(ctx, side, lanesOf);
    if (inv?.ours) links.push(inv.ours);
    const invFoe = lvl1Invade(ctx, other(side), lanesOf);
    if (invFoe?.theirs) holes.push(invFoe.theirs);
    return {
      plan: plan && tempo ? L(`${plan.text} · сильнее ${TEMPO_RU[tempo]}`, `${plan.text} · stronger ${TEMPO_EN[tempo]}`) : plan?.text ?? null,
      links,
      holes,
      edges: edgesOf(ctx, ps, en),
    };
  };
  return { blue: r1(blue), lanes, teams: { blue: about("blue"), red: about("red") } };
}

const TEMPO_RU: Record<Tempo, string> = { early: "рано", mid: "в середине игры", late: "поздно" };
const TEMPO_EN: Record<Tempo, string> = { early: "early", mid: "in the mid game", late: "late" };

/** Чем состав бьёт именно этого соперника (аудит: «Шая и Владимир уходят от их ультов» не попадало в итог). */
function edgesOf(ctx: BrainCtx, ps: string[], en: ChampKb[]): string[] {
  if (ps.length < 3 || en.length < 3) return [];
  const all: { h: string; label: string; value: number }[] = [];
  for (const h of ps) {
    const c = ctx.kb.champs[ctx.model.keyOf[h]];
    if (c) for (const n of versusNotes(en, c)) if (n.value >= 0.25) all.push({ h, label: n.label, value: n.value });
  }
  // По одному чемпиону на строку (фразы написаны про одного: «к нему подбегать»); одна мысль и один чемпион — один раз
  const seenLabel = new Set<string>();
  const seenHero = new Set<string>();
  const out: string[] = [];
  for (const x of all.sort((a, b) => b.value - a.value)) {
    if (seenLabel.has(x.label) || seenHero.has(x.h)) continue;
    seenLabel.add(x.label);
    seenHero.add(x.h);
    out.push(`${name(ctx, x.h)}: ${x.label[0].toLowerCase()}${x.label.slice(1)}`);
    if (out.length === 3) break;
  }
  return out;
}

/** Эржан: лес + саппорт + ещё один сильны на 1 уровне — сетап на вторжение; соперник, слабый на старте, не ответит.
 *  «Сильный на старте» = тег вторжения ≥ 2 или пик силы в начале игры (кривая 3). */
function lvl1Invade(ctx: BrainCtx, side: Side, lanesOf: Record<Side, Record<string, Lane>>, unknownFoe = false): { ours: string; theirs: string; sure: boolean } | null {
  const at = (s: Side, l: Lane) => Object.entries(lanesOf[s]).find(([, x]) => x === l)?.[0];
  const kbH = (h?: string) => (h ? ctx.kb.champs[ctx.model.keyOf[h]] : undefined);
  const strong = strongStart;
  const jg = at(side, "Jungle");
  const sp = at(side, "Support");
  if (!jg || !sp || !strong(kbH(jg)) || !strong(kbH(sp))) return null;
  const third = Object.keys(lanesOf[side]).find((h) => h !== jg && h !== sp && strong(kbH(h)));
  if (!third) return null;
  const ejg = kbH(at(other(side), "Jungle"));
  const esp = kbH(at(other(side), "Support"));
  const weak = weakStart;
  const names = [jg, sp, third].map((h) => name(ctx, h)).join(" + ");
  // Их лес ещё не взят — сетап «на всякий случай» (во время драфта); взят и силён на старте — сетапа нет
  const sure = !!ejg && weak(ejg) && (weak(esp) || (ejg.invadeRisk ?? 0) >= 2);
  if (!sure && !(unknownFoe && !ejg)) return null;
  return {
    ours: L(`${names}: сильны с 1 уровня — вторжение в их лес на старте, их лес и саппорт слабо ответят`, `${names}: strong from level 1 — invade their jungle at the start, their jungler and support can barely answer`),
    theirs: L(`к вам придут вторжением на 1 уровне (${names}): лес и саппорт слабы на старте — ставить вард и не встречать их в своём лесу`, `expect a level 1 invade (${names}): your jungler and support are weak at the start — ward and don't meet them in your jungle`),
    sure,
  };
}

// ───────── Комментарий к ходу ─────────

export interface Comment {
  step: number;
  side: Side;
  kind: "ban" | "pick";
  hero: string | null;
  verdict: "best" | "good" | "ok" | "weak";
  text: string;
  why: Part[];
  /** Как взятый чемпион выигрывает игру. */
  win?: string;
  better?: { hero: string; gain: number };
  /** Оценка хода 0–100 (как в шахматах): 100 — лучший ход по нашим данным, чем больше потеряно очков — тем ниже. */
  score: number;
  /** Сколько очков силы состава ход потерял против лучшего варианта (0 — лучший) и кто был лучшим. */
  loss: number;
  top?: string;
}

/** Потеря очков против лучшего варианта → оценка 0–100. 1 очко ≈ 79, 3 ≈ 50, 6 ≈ 25. */
export const moveScore = (gain: number) => Math.max(0, Math.min(100, Math.round(100 * Math.exp(-Math.max(0, gain) / 4.3))));
/** Буква тир-листа для оценки хода (цвет на экране). */
export const scoreTier = (s: number): "S+" | "S" | "A" | "B" | "C" | "D" => (s >= 95 ? "S+" : s >= 85 ? "S" : s >= 70 ? "A" : s >= 50 ? "B" : s >= 30 ? "C" : "D");

/** Разбор хода: сравнение с лучшим вариантом по нашим данным (варианты считаются ДО хода). */
export function commentMove(ctx: BrainCtx, before: DraftState, hero: string | null): Comment {
  const s = currentStep(before)!;
  const opts = rankMoves(ctx, before);
  const idx = hero ? opts.findIndex((o) => o.hero === hero) : -1;
  const me = idx >= 0 ? opts[idx] : null;
  const top = opts[0];
  // Баны считать труднее: разница в оценке там значит меньше
  const gain = (top && me ? top.score - me.score : top ? top.score : 0) * (s.kind === "ban" ? 0.7 : 1);
  const verdict: Comment["verdict"] = !hero ? "weak" : idx === 0 ? "best" : gain < 1 || (idx >= 0 && idx < 6 && gain < 1.8) ? "good" : gain < 3 ? "ok" : "weak";
  const who = s.side === "blue" ? L("Синие", "Blue") : L("Красные", "Red");
  const act = s.kind === "ban" ? L("банят", "bans") : L("берут", "picks");
  const text = !hero
    ? L(`${who} пропустили бан`, `${who} skipped the ban`)
    : `${who} ${act} ${name(ctx, hero)}`;
  return {
    step: before.actions.length,
    side: s.side,
    kind: s.kind,
    hero,
    verdict,
    text,
    why: (me?.parts ?? []).slice().sort((a, b) => Math.abs(b.value) - Math.abs(a.value)).slice(0, 4),
    win: s.kind === "pick" && hero ? winOf(ctx.kb.champs[ctx.model.keyOf[hero]]) : undefined,
    better: top && top.hero !== hero && gain >= 1 ? { hero: top.hero, gain: r1(gain) } : undefined,
    score: hero && idx === 0 ? 100 : moveScore(gain),
    loss: hero && idx === 0 ? 0 : r1(gain),
    top: top && top.hero !== hero ? top.hero : undefined,
  };
}

// ───────── Подписи ─────────

let nameFn: (key: string) => string = (k) => k;
/** Сайт передаёт сюда функцию «ключ чемпиона → русское имя». */
export const setNameFn = (f: (key: string) => string) => (nameFn = f);
export const name = (ctx: BrainCtx, h: string) => nameFn(ctx.model.keyOf[h] ?? h);

export const laneRu = (l: Lane) => LANE_LABEL[l];
