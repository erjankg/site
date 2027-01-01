// Данные для ИИ-капитана: винрейты по линиям, матчапы, напарники. Только реальные цифры Tencent (ранкед).
// Источник: ratings.json + draft/<ранг>.json + draft/partners.json (ящик data-hero-tech, обновляется каждую ночь).
import { DATA_BASE } from "@/live/store";
import type { IndexFile, RatingsFile, TRank, TTier } from "@/live/types";
import type { DraftKb } from "./kb";
import { LANES, type Lane } from "./rules";

export interface LaneStat {
  wr: number;
  pr: number;
  br: number;
  tier: TTier | null;
}

interface DraftFile {
  date: string | null;
  rank: string;
  m: Partial<Record<Lane, [string, string, number, number][]>>;
}
interface PartnersFile {
  date: string | null;
  p: [string, string, number, number][];
}

export interface DraftModel {
  rank: TRank;
  dates: { ratings: string | null; matchups: string | null; partners: string | null };
  heroes: string[];
  /** heroId → ключ чемпиона на сайте (Aatrox, LeeSin…) для иконок и имён. */
  keyOf: Record<string, string>;
  idOfKey: Record<string, string>;
  stat: (h: string, lane: Lane) => LaneStat | undefined;
  /** Линии, где чемпион реально играется (доля пиков на линии ≥ порога). */
  lanes: (h: string) => Lane[];
  /** Доля игр чемпиона на линии среди всех его линий (0..1). */
  laneShare: (h: string, lane: Lane) => number;
  /** Средний WR чемпиона по его линиям (с весом по пикам). */
  baseWr: (h: string) => number;
  /** WR чемпиона a против b на линии. pr — насколько частый матчап (вес доверия). */
  mu: (lane: Lane, a: string, b: string) => { wr: number; pr: number } | undefined;
  /** Средний WR чемпиона по всем напарникам (точка отсчёта для «вместе лучше/хуже»). */
  partnerBase: (h: string) => number;
  /** WR чемпиона a, когда b в его команде. */
  partner: (a: string, b: string) => { wr: number; pr: number } | undefined;
}

const MIN_LANE_PR = 0.3; // реже — это «нелиния», шум

const cache = new Map<TRank, Promise<DraftModel>>();

const get = async <T,>(path: string): Promise<T> => {
  const r = await fetch(`${DATA_BASE}${path}`);
  if (!r.ok) throw new Error(`${path}: ${r.status}`);
  return (await r.json()) as T;
};

export function loadDraftModel(rank: TRank): Promise<DraftModel> {
  let p = cache.get(rank);
  if (!p) {
    p = Promise.all([
      get<RatingsFile>("ratings.json"),
      get<IndexFile>("index.json"),
      get<DraftFile>(`draft/${rank}.json`),
      get<PartnersFile>("draft/partners.json"),
    ]).then(([ratings, index, draft, partners]) => buildModel(rank, ratings, index, draft, partners));
    p.catch(() => cache.delete(rank));
    cache.set(rank, p);
  }
  return p;
}

export function buildModel(rank: TRank, ratings: RatingsFile, index: IndexFile, draft: DraftFile, partners: PartnersFile): DraftModel {
  const stats = new Map<string, LaneStat>();
  const k = (h: string, l: string) => `${h}|${l}`;
  for (const r of ratings.rows) {
    if (r.rank !== rank || r.wr == null || r.pr == null) continue;
    stats.set(k(r.heroId, r.role), { wr: r.wr, pr: r.pr, br: r.br ?? 0, tier: r.tier });
  }
  const keyOf: Record<string, string> = {};
  const idOfKey: Record<string, string> = {};
  for (const c of index.champions) {
    keyOf[c.heroId] = c.nameEN;
    idOfKey[c.nameEN] = c.heroId;
  }
  const heroes = index.champions.map((c) => c.heroId);

  const laneList = new Map<string, Lane[]>();
  const shares = new Map<string, number>();
  const base = new Map<string, number>();
  for (const h of heroes) {
    const ls = LANES.filter((l) => (stats.get(k(h, l))?.pr ?? 0) >= MIN_LANE_PR);
    laneList.set(h, ls);
    const tot = ls.reduce((s, l) => s + stats.get(k(h, l))!.pr, 0);
    let wr = 0;
    for (const l of ls) {
      const st = stats.get(k(h, l))!;
      shares.set(k(h, l), tot ? st.pr / tot : 0);
      wr += tot ? (st.wr * st.pr) / tot : 0;
    }
    base.set(h, tot ? wr : 50);
  }

  const mus = new Map<string, { wr: number; pr: number }>();
  for (const [lane, rows] of Object.entries(draft.m))
    for (const [a, b, wr, pr] of rows ?? []) mus.set(`${lane}|${a}|${b}`, { wr, pr });

  const parts = new Map<string, { wr: number; pr: number }>();
  const pSum = new Map<string, [number, number]>();
  for (const [a, b, wr, pr] of partners.p) {
    parts.set(`${a}|${b}`, { wr, pr });
    const t = pSum.get(a) ?? [0, 0];
    pSum.set(a, [t[0] + wr * pr, t[1] + pr]);
  }

  return {
    rank,
    dates: { ratings: ratings.date ?? null, matchups: draft.date, partners: partners.date },
    heroes,
    keyOf,
    idOfKey,
    stat: (h, l) => stats.get(k(h, l)),
    lanes: (h) => laneList.get(h) ?? [],
    laneShare: (h, l) => shares.get(k(h, l)) ?? 0,
    baseWr: (h) => base.get(h) ?? 50,
    mu: (lane, a, b) => {
      const d = mus.get(`${lane}|${a}|${b}`);
      if (d) return d;
      const r = mus.get(`${lane}|${b}|${a}`);
      return r ? { wr: 100 - r.wr, pr: r.pr } : undefined;
    },
    partnerBase: (h) => {
      const t = pSum.get(h);
      return t && t[1] ? t[0] / t[1] : base.get(h) ?? 50;
    },
    partner: (a, b) => parts.get(`${a}|${b}`) ?? parts.get(`${b}|${a}`),
  };
}

let kbLoad: Promise<DraftKb> | null = null;
/** База знаний лежит отдельным куском сайта: грузится только на экране драфта.
 *  Поверх — кривые Эржана (сила и вейв-клир по минутам): нарисованное заменяет старые оценки.
 *  Сервер кривых не ответил за 4 с — ИИ работает на старых оценках, драфт не ждёт. */
export const loadDraftKb = () =>
  (kbLoad ??= Promise.all([
    import("./kb.json").then((m) => m.default as unknown as DraftKb),
    import("@/curves/curves").then(async (c) => {
      const rows = await Promise.race([c.loadCurveRows(), new Promise<never>((_, no) => setTimeout(() => no(new Error("timeout")), 4000))]);
      return { c, latest: c.latestCurves(rows) };
    }).catch(() => null),
  ]).then(([kb, cur]) => {
    const champs = { ...kb.champs };
    for (const k of POINT_ENGAGE) if (champs[k]) champs[k] = { ...champs[k], pointEngage: 1 };
    if (cur) for (const [k, cc] of Object.entries(cur.latest)) if (champs[k]) champs[k] = cur.c.applyCurves(champs[k], cc);
    return { ...kb, champs };
  }).catch((e) => {
    kbLoad = null; // не пришло — в следующий раз пробуем снова
    throw e;
  }));
/** Вход в бой прицельным умением в одну цель. Черновик Claude по механикам — ждёт проверки Эржана (2026-12-23). */
const POINT_ENGAGE = ["Camille", "Vi", "Jax", "Irelia", "XinZhao", "Nocturne", "Pantheon", "LeeSin", "Akali", "Zed", "MonkeyKing", "Nautilus", "Mordekaiser", "Rengar"];
/** После сохранения кривой — следующий драфт возьмёт свежие. */
export const reloadDraftKb = () => void (kbLoad = null);
