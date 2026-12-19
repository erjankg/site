// ИИ-капитан для компета (5×5, турниры). Прозрачные правила, каждое число объяснено.
// Единица всех оценок — «процентные пункты шанса на победу» (п.п.), прикидка по данным ранкеда Tencent.
// Ранкед — только основа: поверх него пулы игроков, их уровень, флекс, фаза драфта и тир-лист капитана.
import type { TTier } from "@/live/types";
import { LANE_LABEL } from "@/live/resolve";
import type { DraftModel } from "./model";
import { LANES, type DraftState, type Lane, type Side, currentStep, other, picksLeft, picksOf, unavailable } from "./rules";

/** Игрок команды: линия, пул (null = играет всё), уровень 1..5 (3 = средний). */
export interface Player {
  nick: string;
  lane: Lane;
  pool: string[] | null;
  /** Любимые чемпионы игрока (комфорт) — часть пула. */
  comfort?: string[];
  level: number;
}
export interface Team {
  name: string;
  players: Player[] | null; // null — состав не задан: любой чемпион, любая линия
}
/** Свой тир-лист капитана по линиям: heroId → тир. Заменяет мету сайта. */
export type CaptainTiers = Partial<Record<Lane, Record<string, TTier>>>;

export interface BrainCtx {
  model: DraftModel;
  teams: Record<Side, Team>;
  tiers?: Partial<Record<Side, CaptainTiers>>;
}

export interface Part {
  label: string;
  value: number; // п.п.
}
export interface Option {
  hero: string;
  score: number;
  lane: Lane | null;
  parts: Part[];
  /** Почему НЕ стоит (пусто — нет запретов). */
  note?: string;
}

const TIER_PTS: Record<TTier, number> = { "S+": 3, S: 2, A: 1, B: 0, C: -1, D: -2 };
const r1 = (x: number) => Math.round(x * 10) / 10;
/** Доверие к цифре по доле пиков: редкий чемпион/матчап = мало игр = цифра шумная. */
const trust = (pr: number, half = 1) => pr / (pr + half);
const clamp = (x: number, m: number) => Math.max(-m, Math.min(m, x));
// Претендент — мало игр: крайние цифры матчапов (30–70%) и напарников (18–71%) почти всегда шум.
// Поэтому сильное сжатие к 50% и потолок вклада одной пары.
const MU_HALF = 2.5, MU_CAP = 3, PT_HALF = 4, PT_CAP = 1.5;
/** Вклад матчапа a против b (п.п. для a). */
const muPts = (wr: number, pr: number) => clamp((wr - 50) * trust(pr, MU_HALF), MU_CAP);

// ───────── Линии: кто куда встанет ─────────

/** Кому из игроков стороны можно отдать чемпиона на этой линии. */
function canPlay(ctx: BrainCtx, side: Side, h: string, lane: Lane): boolean {
  const pl = ctx.teams[side].players?.find((p) => p.lane === lane);
  if (pl && pl.pool && !pl.pool.includes(h)) return false;
  return ctx.model.lanes(h).includes(lane) || !!(pl?.pool && pl.pool.includes(h));
}

/** Вес «чемпион на этой линии»: доля его игр там (или 1, если игрок держит его в пуле на этой линии). */
function laneWeight(ctx: BrainCtx, side: Side, h: string, lane: Lane): number {
  if (!canPlay(ctx, side, h, lane)) return 0;
  const pl = ctx.teams[side].players?.find((p) => p.lane === lane);
  const share = ctx.model.laneShare(h, lane);
  return pl?.pool ? Math.max(share, 0.35) : share;
}

/**
 * Распределение уже взятых чемпионов по линиям: перебор всех раскладок (≤ 120),
 * вероятность раскладки = произведение весов. Возвращает для каждой линии: кто там с какой вероятностью.
 * Это и есть «флекс»: пока чемпион может встать на 2 линии, соперник не знает, кого контрить.
 */
export function laneOdds(ctx: BrainCtx, side: Side, picks: string[]): Map<Lane, Map<string, number>> {
  const out = new Map<Lane, Map<string, number>>(LANES.map((l) => [l, new Map()]));
  if (!picks.length) return out;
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
      const lw = laneWeight(ctx, side, picks[i], l);
      if (lw <= 0) continue;
      used.push(l);
      rec(i + 1, used, w * lw);
      used.pop();
    }
  };
  rec(0, [], 1);
  if (!total) {
    // Никакая раскладка не подходит (офф-мета пики) — раскладываем по порядку свободных линий
    picks.forEach((h, i) => out.get(LANES[i])!.set(h, 1));
    return out;
  }
  for (const a of acc) a.lanes.forEach((l, i) => out.get(l)!.set(picks[i], (out.get(l)!.get(picks[i]) ?? 0) + a.w / total));
  return out;
}

/** Самая вероятная раскладка (для подписи линии в слоте). */
export function likelyLanes(ctx: BrainCtx, side: Side, picks: string[]): Record<string, Lane> {
  const odds = laneOdds(ctx, side, picks);
  const res: Record<string, Lane> = {};
  const taken = new Set<Lane>();
  const pairs: { h: string; l: Lane; p: number }[] = [];
  odds.forEach((m, l) => m.forEach((p, h) => pairs.push({ h, l, p })));
  pairs.sort((a, b) => b.p - a.p);
  for (const { h, l } of pairs) if (!res[h] && !taken.has(l)) (res[h] = l), taken.add(l);
  return res;
}

/** Насколько линия у стороны уже «занята» (0..1). */
function laneFilled(odds: Map<Lane, Map<string, number>>, lane: Lane) {
  let s = 0;
  odds.get(lane)!.forEach((p) => (s += p));
  return Math.min(1, s);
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
    enOdds: laneOdds(ctx, other(side), enPicks),
  };
}

/** Мета-сила чемпиона на линии: тир-лист капитана, если задан, иначе WR ранкеда с поправкой на число игр. */
function metaPts(ctx: BrainCtx, side: Side, h: string, lane: Lane): Part | null {
  const t = ctx.tiers?.[side]?.[lane]?.[h];
  if (t) return { label: `Тир-лист капитана: ${t}`, value: TIER_PTS[t] };
  const s = ctx.model.stat(h, lane);
  if (!s) return null;
  return { label: `Мета: WR ${s.wr.toFixed(1)}% на линии`, value: (s.wr - 50) * trust(s.pr, 1.5) };
}

/** Лучшие ответы соперника на этой линии (кто контрит h), из тех, кого он ещё может взять. */
function bestCounters(ctx: BrainCtx, p: Pov, h: string, lane: Lane, n = 3) {
  const en = other(p.side);
  const list: { hero: string; d: number }[] = [];
  for (const e of ctx.model.heroes) {
    if (e === h || p.taken.has(e) || !canPlay(ctx, en, e, lane)) continue;
    const m = ctx.model.mu(lane, e, h);
    if (!m) continue;
    list.push({ hero: e, d: muPts(m.wr, m.pr) });
  }
  return list.sort((a, b) => b.d - a.d).slice(0, n);
}

function pickParts(ctx: BrainCtx, p: Pov, h: string, lane: Lane, opts: { deny?: Pov } = {}): { score: number; parts: Part[] } {
  const parts: Part[] = [];
  const en = other(p.side);
  const m = metaPts(ctx, p.side, h, lane);
  if (m) parts.push(m);

  // Матчап на линии против уже взятых соперников (с учётом флекса — с вероятностью)
  let muSum = 0;
  let known = 0;
  p.enOdds.get(lane)!.forEach((prob, e) => {
    const mu = ctx.model.mu(lane, h, e);
    known += prob;
    if (mu) muSum += prob * muPts(mu.wr, mu.pr);
  });
  if (known > 0.05 && Math.abs(muSum) >= 0.05) {
    const opp = [...p.enOdds.get(lane)!.entries()].sort((a, b) => b[1] - a[1])[0][0];
    parts.push({ label: `Линия против ${name(ctx, opp)}${known < 0.95 ? " (если он туда встанет)" : ""}`, value: muSum });
  }

  // Слепой пик: соперник ещё может законтрить на этой линии
  const enLeft = picksLeft(p.st, en, p.st.actions.length + 1);
  const open = 1 - Math.min(1, known);
  if (open > 0.05 && enLeft > 0) {
    const c = bestCounters(ctx, p, h, lane);
    if (c.length) {
      const avg = c.reduce((s, x) => s + x.d, 0) / c.length;
      // Чем меньше пиков у соперника осталось, тем выше шанс, что контрпик он прибережёт на эту линию
      const risk = -Math.max(0, avg) * open * (enLeft >= 3 ? 0.45 : enLeft === 2 ? 0.6 : 0.8);
      if (risk <= -0.05) parts.push({ label: `Риск контрпика (${c.map((x) => name(ctx, x.hero)).join(", ")})`, value: risk });
    }
  }

  // Напарники: как чемпион играет с уже взятыми союзниками
  for (const a of p.myPicks) {
    const pt = ctx.model.partner(h, a);
    if (!pt) continue;
    const d = clamp((pt.wr - ctx.model.partnerBase(h)) * trust(pt.pr, PT_HALF) * 0.6, PT_CAP);
    if (Math.abs(d) >= 0.15) parts.push({ label: `Вместе с ${name(ctx, a)}: WR ${pt.wr.toFixed(1)}%`, value: d });
  }

  // Флекс: может встать на 2+ свободные линии и соперник ещё будет пикать
  const flexLanes = LANES.filter((l) => laneFilled(p.myOdds, l) < 0.5 && canPlay(ctx, p.side, h, l) && ctx.model.laneShare(h, l) >= 0.15);
  if (flexLanes.length >= 2 && enLeft >= 2)
    parts.push({ label: `Флекс: ${flexLanes.map(laneRu).join(" / ")} — соперник не знает, кого контрить`, value: Math.min(0.9, 0.45 * (flexLanes.length - 1)) });

  // Комфорт игрока
  const pl = ctx.teams[p.side].players?.find((x) => x.lane === lane);
  if (pl) {
    const lvl = (pl.level - 3) * 0.5;
    if (pl.comfort?.includes(h)) parts.push({ label: `Комфорт ${pl.nick}`, value: 0.8 + Math.max(0, lvl) });
    else if (Math.abs(lvl) >= 0.25) parts.push({ label: `Уровень ${pl.nick}`, value: lvl * 0.5 });
  }

  // Отказ сопернику: этот чемпион нужен и им
  if (opts.deny) {
    const ep = opts.deny;
    let best = 0;
    for (const l of LANES) {
      if (laneFilled(ep.myOdds, l) >= 0.95 || !canPlay(ctx, en, h, l)) continue;
      const v = pickParts(ctx, ep, h, l).score;
      if (v > best) best = v;
    }
    if (best > 0.6) parts.push({ label: "Забираем у соперника (он тоже его хочет)", value: best * 0.3 });
  }

  return { score: parts.reduce((s, x) => s + x.value, 0), parts };
}

/** Варианты пика для стороны, лучшие сверху. */
export function rankPicks(ctx: BrainCtx, st: DraftState, side: Side): Option[] {
  const p = pov(st, side, ctx);
  const ep = pov(st, other(side), ctx);
  const out: Option[] = [];
  for (const h of ctx.model.heroes) {
    if (p.taken.has(h)) continue;
    let best: Option | null = null;
    for (const l of LANES) {
      if (laneFilled(p.myOdds, l) >= 0.95 || !canPlay(ctx, side, h, l)) continue;
      const { score, parts } = pickParts(ctx, p, h, l, { deny: ep });
      // Свободных линий может быть мало: пик, который ломает раскладку, хуже
      const fit = laneWeight(ctx, side, h, l);
      const s = score - (fit < 0.15 ? 1.5 : 0);
      if (!best || s > best.score) best = { hero: h, score: s, lane: l, parts: fit < 0.15 ? [...parts, { label: "Редко играется на этой линии", value: -1.5 }] : parts };
    }
    if (best) out.push(best);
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
  for (const h of ctx.model.heroes) {
    if (ep.taken.has(h)) continue;
    if (enTeam && !enTeam.some((pl) => !pl.pool || pl.pool.includes(h))) {
      continue; // ни у кого из соперников нет в пуле — бан впустую
    }
    let best: Option | null = null;
    for (const l of LANES) {
      if (laneFilled(ep.myOdds, l) >= 0.95 || !canPlay(ctx, en, h, l)) continue;
      const { score, parts } = pickParts(ctx, ep, h, l);
      const fit = ctx.model.laneShare(h, l);
      const s = score * Math.max(0.3, fit);
      if (!best || s > best.score) best = { hero: h, score: s, lane: l, parts: parts.map((x) => ({ ...x, label: `У них: ${x.label}` })) };
    }
    if (!best) continue;
    // Мета-давление: часто банят и часто берут на высоком ранге = соперник почти наверняка готов на нём играть
    const st0 = best.lane ? ctx.model.stat(h, best.lane) : undefined;
    if (st0 && st0.br + st0.pr > 15 && !enTeam) best.parts.push({ label: `Частый пик/бан: PR ${st0.pr.toFixed(1)}% · BR ${st0.br.toFixed(1)}%`, value: Math.min(1.2, (st0.br + st0.pr - 15) / 20) });
    // Целевой бан: комфорт конкретного игрока соперника
    const target = enTeam?.find((pl) => pl.comfort?.includes(h));
    if (target) best.parts.push({ label: `Целевой бан: комфорт ${target.nick}`, value: 1 + Math.max(0, (target.level - 3) * 0.5) });
    // Не баним своё: если чемпион нужен нам больше, чем им, лучше его взять
    let ownV = 0;
    for (const l of LANES) if (laneFilled(mine.myOdds, l) < 0.95 && canPlay(ctx, side, h, l)) ownV = Math.max(ownV, pickParts(ctx, mine, h, l).score);
    if (ownV > 1.5 && pickBeforeThem(st, side)) best.parts.push({ label: "Он хорош и для нас — может, лучше взять", value: -ownV * 0.25 });
    best.score = best.parts.reduce((s, x) => s + x.value, 0);
    out.push(best);
  }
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

/** Сила ИИ-соперника: 1 — новичок (часто ошибается), 2 — средний, 3 — сильный кэп. */
export function aiMove(ctx: BrainCtx, st: DraftState, level: 1 | 2 | 3, rnd = Math.random): string | null {
  const opts = rankMoves(ctx, st).slice(0, level === 3 ? 3 : level === 2 ? 6 : 12);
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
      const m = ctx.model.mu(lane, b, r);
      if (m) v += muPts(m.wr, m.pr);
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
        if (pt) s += clamp((pt.wr - ctx.model.partnerBase(ps[i])) * trust(pt.pr, PT_HALF) * 0.3, PT_CAP);
      }
    return s;
  };
  total += syn("blue") - syn("red");
  // Каждая линия влияет на исход игры лишь частично: сжимаем сумму, чтобы не обещать 80%
  const blue = 50 + Math.max(-20, Math.min(20, total * 0.6));
  return { blue: r1(blue), lanes };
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
  better?: { hero: string; gain: number };
}

/** Разбор хода: сравнение с лучшим вариантом по нашим данным (варианты считаются ДО хода). */
export function commentMove(ctx: BrainCtx, before: DraftState, hero: string | null): Comment {
  const s = currentStep(before)!;
  const opts = rankMoves(ctx, before);
  const idx = hero ? opts.findIndex((o) => o.hero === hero) : -1;
  const me = idx >= 0 ? opts[idx] : null;
  const top = opts[0];
  const gain = top && me ? top.score - me.score : top ? top.score : 0;
  const verdict: Comment["verdict"] = !hero ? "weak" : idx === 0 ? "best" : idx >= 0 && idx < 5 && gain < 0.8 ? "good" : gain < 1.5 ? "ok" : "weak";
  const who = s.side === "blue" ? "Синие" : "Красные";
  const act = s.kind === "ban" ? "банят" : "берут";
  const text = !hero
    ? `${who} пропустили бан`
    : `${who} ${act} ${name(ctx, hero)}${me?.lane && s.kind === "pick" ? ` (${laneRu(me.lane)})` : ""}`;
  return {
    step: before.actions.length,
    side: s.side,
    kind: s.kind,
    hero,
    verdict,
    text,
    why: (me?.parts ?? []).slice().sort((a, b) => Math.abs(b.value) - Math.abs(a.value)).slice(0, 4),
    better: top && top.hero !== hero && gain >= 0.5 ? { hero: top.hero, gain: r1(gain) } : undefined,
  };
}

// ───────── Подписи ─────────

let nameFn: (key: string) => string = (k) => k;
/** Сайт передаёт сюда функцию «ключ чемпиона → русское имя». */
export const setNameFn = (f: (key: string) => string) => (nameFn = f);
export const name = (ctx: BrainCtx, h: string) => nameFn(ctx.model.keyOf[h] ?? h);

export const laneRu = (l: Lane) => LANE_LABEL[l];
