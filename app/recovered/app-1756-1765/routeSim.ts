// Route timing simulation: champion move speed → map units/sec, camp clear waits, position at time t.
// Bundle line ~1754.
import { MAP } from "@/map/mapModel"; // min: ze
import { winrateData } from "@/data/winrate"; // min: wl — { champs: [{ dd, ms, ... }] }
import { findPath, type Pt } from "./navGrid"; // min: tS

export type Route = { pts: Pt[]; waits: number[]; boots: number; bonusPct: number };
export type RouteLeg = { at: Pt; arrive: number; leave: number; camp: string | null };
export type RouteCalc = { path: Pt[]; legs: RouteLeg[]; total: number; ms: number; cum: { t: number; p: Pt }[] };

// min: W5 — assumed map size in game units (demo estimate; shown in the route panel)
export const MAP_GAME_UNITS = 12e3;
// min: rS — game move speed → map units (0..100) per second
const speedToMapUnits = (e: number) => (e / MAP_GAME_UNITS) * 100;
// min: sS — normalized DDragon name → base move speed
const BASE_MS: Record<string, number> = Object.fromEntries(
  winrateData.champs.map((e: { dd: string; ms: number }) => [e.dd.toLowerCase().replace(/[^a-z]/g, ""), e.ms]),
);
// min: oS — base move speed of champ (default 345)
const baseMoveSpeed = (e: string | null) => (e ? BASE_MS[e.toLowerCase().replace(/[^a-z]/g, "")] ?? 345 : 345);
// min: iS — default clear time (sec) per camp type
const CAMP_CLEAR_SEC: Record<string, number> = { blue: 18, red: 18, gromp: 12, wolves: 12, raptors: 12, krugs: 14, scuttle: 8 };

// min: F5 — nearest camp within 3 map units
export function nearestCamp(e: Pt): { type: string; c: Pt } | null {
  let best: { type: string; c: Pt } | null = null,
    dist = 3;
  for (const t of MAP.camps) {
    const s = Math.hypot(t.c[0] - e[0], t.c[1] - e[1]);
    s < dist && ((dist = s), (best = { type: t.type, c: t.c }));
  }
  return best;
}

// min: lS — default wait for a new route point (camp clear time, 10 for unknown camp, 0 if no camp)
export const defaultWait = (e: Pt) => {
  const a = nearestCamp(e);
  return a ? CAMP_CLEAR_SEC[a.type] ?? 10 : 0;
};

// min: dS — compute full route from token start position
export function computeRoute(start: Pt, route: Route, champ: string | null): RouteCalc {
  const ms = (baseMoveSpeed(champ) + route.boots) * (1 + route.bonusPct / 100),
    speed = speedToMapUnits(ms);
  let t = 0,
    cur = start;
  const path: Pt[] = [start],
    cum = [{ t: 0, p: start }],
    legs: RouteLeg[] = [];
  route.pts.forEach((c, m) => {
    const u = findPath(cur, c);
    for (let f = 1; f < u.length; f++) {
      t += Math.hypot(u[f][0] - u[f - 1][0], u[f][1] - u[f - 1][1]) / speed;
      path.push(u[f]);
      cum.push({ t, p: u[f] });
    }
    const arrive = t;
    t += route.waits[m] || 0;
    cum.push({ t, p: u[u.length - 1] });
    const camp = nearestCamp(c);
    legs.push({ at: u[u.length - 1], arrive, leave: t, camp: camp ? camp.type : null });
    cur = u[u.length - 1];
  });
  return { path, legs, total: t, ms, cum };
}

// min: pS — interpolated position at time `a`
export function positionAt(e: RouteCalc, a: number): Pt {
  const n = e.cum.findIndex((i) => i.t >= a);
  if (n <= 0) return n === 0 ? e.cum[0].p : e.cum[e.cum.length - 1].p;
  const t = e.cum[n - 1],
    s = e.cum[n],
    o = s.t === t.t ? 1 : (a - t.t) / (s.t - t.t);
  return [t.p[0] + (s.p[0] - t.p[0]) * o, t.p[1] + (s.p[1] - t.p[1]) * o];
}

// min: oi — seconds → "m:ss"
export const fmtTime = (e: number) => `${Math.floor(e / 60)}:${String(Math.round(e % 60)).padStart(2, "0")}`;
