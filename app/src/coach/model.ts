// Доска тренера: данные. Формат совместим со старыми ссылками (#coach?b=…) и сохранённой доской (wr-strata-v1).
import { MAP, type Pt } from "@/map/mapModel";

export type Team = "blue" | "red";
export type Role = "top" | "jungle" | "mid" | "adc" | "support";
export type Color = "yellow" | "white" | "blue" | "red";
export type Shape = { id: string; kind: "arrow" | "pen" | "zone" | "ward" | "text"; pts: Pt[]; color: Color; dash?: boolean; head?: boolean; text?: string };
export type Token = { id: string; team: Team; role: Role; champ: string | null };
export type Step = { pos: Record<string, Pt>; hidden: string[]; shapes: Shape[]; title: string };
export type Board = { toks: Token[]; phases: Step[] };

export const COLORS: Record<Color, string> = { yellow: "rgb(250 204 21)", white: "rgb(240 242 245)", blue: "rgb(82 146 255)", red: "rgb(239 80 70)" };
export const COLOR_NAMES: Record<Color, string> = { yellow: "Жёлтый", white: "Белый", blue: "Синий", red: "Красный" };
const ROLES: Role[] = ["top", "jungle", "mid", "adc", "support"];
export const MAX_STEPS = 20;

export const uid = () => Math.random().toString(36).slice(2, 8);
const r1 = (n: number) => Math.round(n * 10) / 10;
export const inMap = ([x, y]: Pt): Pt => [r1(Math.max(1.5, Math.min(98.5, x))), r1(Math.max(1.5, Math.min(98.5, y)))];

const toward = (a: Pt, b: Pt, n: number): Pt => {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [r1(a[0] + ((b[0] - a[0]) / d) * n), r1(a[1] + ((b[1] - a[1]) / d) * n)];
};
function startPos(team: Team): Record<Role, Pt> {
  const c: Pt = [50, 50];
  const tower = (lane: string): Pt => MAP.structures.find((s: any) => s.team === team && s.lane === lane && s.tier === "outer").c;
  const adc = toward(tower("dragon"), c, 4);
  return {
    top: toward(tower("baron"), c, 5),
    jungle: toward(MAP.camps.find((k: any) => k.type === "red" && k.side === team).c, c, 3),
    mid: toward(tower("mid"), c, 4),
    adc,
    support: toward(adc, c, 9), // не накладывается на стрелка даже на телефоне
  };
}

export function newBoard(): Board {
  const toks: Token[] = [];
  const pos: Record<string, Pt> = {};
  for (const team of ["blue", "red"] as Team[]) {
    const start = startPos(team);
    ROLES.forEach((role, i) => {
      const id = `${team[0]}${i + 1}`;
      toks.push({ id, team, role, champ: null });
      pos[id] = start[role];
    });
  }
  return { toks, phases: [{ pos, hidden: [], shapes: [], title: "" }] };
}

const isPt = (p: unknown): p is Pt => Array.isArray(p) && p.length === 2 && p.every((n) => Number.isFinite(n));
const KINDS = ["arrow", "pen", "zone", "ward", "text"];

/** Чужая ссылка или старое сохранение → чистая доска; null, если это вообще не доска. */
export function readBoard(raw: any): Board | null {
  if (!raw || !Array.isArray(raw.toks) || !Array.isArray(raw.phases) || !raw.phases.length) return null;
  const base = newBoard();
  const toks = base.toks.map((t) => {
    const champ = raw.toks.find((x: any) => x?.id === t.id)?.champ;
    return { ...t, champ: typeof champ === "string" ? champ.slice(0, 30) : null };
  });
  let prev = base.phases[0].pos;
  const phases = raw.phases.slice(0, MAX_STEPS).map((p: any): Step => {
    const pos = Object.fromEntries(toks.map((t) => [t.id, isPt(p?.pos?.[t.id]) ? inMap(p.pos[t.id]) : prev[t.id]]));
    prev = pos;
    const shapes: Shape[] = (Array.isArray(p?.shapes) ? p.shapes : [])
      .filter((s: any) => KINDS.includes(s?.kind) && Array.isArray(s.pts) && s.pts.length && s.pts.every(isPt) && (s.kind === "ward" || s.kind === "text" || s.pts.length > 1))
      .slice(0, 300)
      .map((s: any) => ({
        id: uid(),
        kind: s.kind,
        pts: s.pts.slice(0, s.kind === "ward" || s.kind === "text" ? 1 : 500),
        color: s.color in COLORS ? s.color : "yellow",
        ...(s.dash ? { dash: true } : {}),
        ...(s.head ? { head: true } : {}),
        ...(s.kind === "text" ? { text: String(s.text ?? "").slice(0, 60) } : {}),
      }));
    // Инструмента «Маршрут» больше нет: старые маршруты остаются пунктирными стрелками
    for (const [id, r] of Object.entries<any>(p?.routes ?? {}))
      if (pos[id] && Array.isArray(r?.pts) && r.pts.length && r.pts.every(isPt))
        shapes.push({ id: uid(), kind: "pen", pts: [pos[id], ...r.pts], color: id[0] === "r" ? "red" : "blue", dash: true, head: true });
    return { pos, hidden: Array.isArray(p?.hidden) ? p.hidden.filter((h: any) => typeof h === "string") : [], shapes, title: "" };
  });
  return { toks, phases };
}

// ---------- попадание пальцем ----------
function segDist(p: Pt, a: Pt, b: Pt) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l = dx * dx + dy * dy;
  const k = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0;
  return Math.hypot(p[0] - a[0] - k * dx, p[1] - a[1] - k * dy);
}
function inside([x, y]: Pt, poly: Pt[]) {
  let r = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [a, b] = poly[i];
    const [c, d] = poly[j];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) r = !r;
  }
  return r;
}
/** Расстояние от точки до рисунка. fill — попадание внутрь зоны тоже считается */
export function shapeDist(s: Shape, p: Pt, fill: boolean): number {
  if (s.pts.length === 1) return Math.hypot(p[0] - s.pts[0][0], p[1] - s.pts[0][1]);
  if (s.kind === "zone" && fill && inside(p, s.pts)) return 0;
  const pts = s.kind === "zone" ? [...s.pts, s.pts[0]] : s.pts;
  let d = Infinity;
  for (let i = 1; i < pts.length; i++) d = Math.min(d, segDist(p, pts[i - 1], pts[i]));
  return d;
}
