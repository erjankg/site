// Тайминг маршрутов фишек по карте: скорость чемпа + ботинки + бонус %, ожидание на кэмпах.
import { winrateData } from "@/data/winrate"; // min: wl
import { MAP_GEO } from "@/data/mapGeometry"; // min: ze
import { findPath } from "./pathfinding"; // min: tS

type Pt = [number, number];
export type Route = { pts: Pt[]; waits: number[]; boots: number; bonusPct: number };
export type RouteLeg = { at: Pt; arrive: number; leave: number; camp: string | null };
export type RouteCalc = { path: Pt[]; legs: RouteLeg[]; total: number; ms: number; cum: { t: number; p: Pt }[] };

// min: W5 — размер карты в игровых единицах (демо-оценка)
export const MAP_UNITS = 12e3;
// min: rS — игровая скорость → единиц карты (0..100) в секунду
const msToMapUnits = (e: number) => (e / MAP_UNITS) * 100;
// min: sS — нормализованное dd-имя → базовая скорость
const BASE_MS = Object.fromEntries(winrateData.champs.map((e) => [e.dd.toLowerCase().replace(/[^a-z]/g, ""), e.ms]));
// min: oS
const baseMs = (champ: string | null) => (champ ? BASE_MS[champ.toLowerCase().replace(/[^a-z]/g, "")] ?? 345 : 345);
// min: iS — время зачистки кэмпа, с (демо)
const CAMP_CLEAR: Record<string, number> = { blue: 18, red: 18, gromp: 12, wolves: 12, raptors: 12, krugs: 14, scuttle: 8 };

// min: F5 — ближайший кэмп в радиусе 3
export function nearestCamp(e: Pt) {
  let best: { type: string; c: Pt } | null = null;
  let d = 3;
  for (const t of MAP_GEO.camps) {
    const s = Math.hypot(t.c[0] - e[0], t.c[1] - e[1]);
    if (s < d) {
      d = s;
      best = { type: t.type, c: t.c };
    }
  }
  return best;
}
// min: lS — ожидание по умолчанию для новой точки (0 если не кэмп)
export const defaultWait = (e: Pt) => {
  const a = nearestCamp(e);
  return a ? CAMP_CLEAR[a.type] ?? 10 : 0;
};

// min: dS — расчёт маршрута от позиции фишки
export function computeRoute(from: Pt, route: Route, champ: string | null): RouteCalc {
  const ms = (baseMs(champ) + route.boots) * (1 + route.bonusPct / 100);
  const speed = msToMapUnits(ms);
  let t = 0;
  let cur = from;
  const path: Pt[] = [from];
  const cum = [{ t: 0, p: from }];
  const legs: RouteLeg[] = [];
  route.pts.forEach((c, m) => {
    const seg = findPath(cur, c);
    for (let f = 1; f < seg.length; f++) {
      t += Math.hypot(seg[f][0] - seg[f - 1][0], seg[f][1] - seg[f - 1][1]) / speed;
      path.push(seg[f]);
      cum.push({ t, p: seg[f] });
    }
    const arrive = t;
    t += route.waits[m] || 0;
    cum.push({ t, p: seg[seg.length - 1] });
    const camp = nearestCamp(c);
    legs.push({ at: seg[seg.length - 1], arrive, leave: t, camp: camp ? camp.type : null });
    cur = seg[seg.length - 1];
  });
  return { path, legs, total: t, ms, cum };
}

// min: pS — позиция на маршруте в момент времени t (линейная интерполяция)
export function positionAt(rc: RouteCalc, t: number): Pt {
  const n = rc.cum.findIndex((i) => i.t >= t);
  if (n <= 0) return n === 0 ? rc.cum[0].p : rc.cum[rc.cum.length - 1].p;
  const a = rc.cum[n - 1];
  const b = rc.cum[n];
  const k = b.t === a.t ? 1 : (t - a.t) / (b.t - a.t);
  return [a.p[0] + (b.p[0] - a.p[0]) * k, a.p[1] + (b.p[1] - a.p[1]) * k];
}

// min: oi — секунды → «м:сс»
export const mmss = (e: number) => `${Math.floor(e / 60)}:${String(Math.round(e % 60)).padStart(2, "0")}`;
