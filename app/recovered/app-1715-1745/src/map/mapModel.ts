// Map model: loads data/map-geometry.json, mirrors missing towers, falls back to a hand-made schema.
// Also geometry helpers (polyline length, point-along, polygon → points string, RDP simplify).
// Source: index.html line 1721.

export type Pt = [number, number];

// min: k8 / y8 — Vite glob import (compiled to Object.assign({"../../data/map-geometry.json": w8}))
const geometryModules = import.meta.glob("../../data/map-geometry.json", { eager: true, import: "default" });
const rawGeometry: any = Object.values(geometryModules)[0];

// min: gs — 180° point mirror about the map centre
export const mirror = ([e, a]: Pt): Pt => [+(100 - e).toFixed(1), +(100 - a).toFixed(1)];

// min: T5 — fallback schematic map (no walls/brush) used when geometry json is missing/invalid.
export function fallbackMap() {
  const towers: [string, string, Pt][] = [
    ["baron", "outer", [8.5, 30]],
    ["baron", "inner", [9, 52]],
    ["baron", "base", [10.5, 72]],
    ["mid", "outer", [40, 60]],
    ["mid", "inner", [31, 69]],
    ["mid", "base", [21.5, 78.5]],
    ["dragon", "outer", [70, 91.5]],
    ["dragon", "inner", [48, 91]],
    ["dragon", "base", [28, 89.5]],
  ];
  const structures: any[] = [];
  for (const [lane, tier, c] of towers) {
    structures.push({ id: `blue_${lane}_${tier}`, team: "blue", type: "tower", lane, tier, c });
    const d = lane === "baron" ? "dragon" : lane === "dragon" ? "baron" : "mid";
    structures.push({ id: `red_${d}_${tier}`, team: "red", type: "tower", lane: d, tier, c: mirror(c) });
  }
  structures.push({ id: "blue_nexus", team: "blue", type: "nexus", lane: null, tier: "nexus", c: [13, 87] });
  structures.push({ id: "red_nexus", team: "red", type: "nexus", lane: null, tier: "nexus", c: mirror([13, 87]) });
  const campDefs: [string, Pt][] = [
    ["blue", [26, 56]],
    ["gromp", [17, 52]],
    ["wolves", [27, 64]],
    ["red", [52, 76]],
    ["raptors", [48, 68]],
    ["krugs", [57, 83]],
  ];
  const camps: any[] = [];
  for (const [type, c] of campDefs) {
    camps.push({ id: `blue_${type}`, type, side: "blue", c });
    camps.push({ id: `red_${type}`, type, side: "red", c: mirror(c) });
  }
  camps.push(
    { id: "scuttle_top", type: "scuttle", side: "river", c: [30, 38] },
    { id: "scuttle_bot", type: "scuttle", side: "river", c: [70, 62] },
  );
  const baronLane: Pt[] = [
    [13, 87],
    [9, 70],
    [8.5, 14],
    [14, 8.5],
    [70, 8.5],
    [87, 13],
  ];
  return {
    walls: [],
    brush: [],
    river: [
      {
        id: "river",
        pts: [[2, 22], [22, 2], [40, 14], [60, 40], [86, 60], [98, 78], [78, 98], [60, 86], [40, 60], [14, 40]] as Pt[],
      },
    ],
    pits: [
      { id: "baron", c: [33, 30] as Pt, r: 5 },
      { id: "dragon", c: [67, 70] as Pt, r: 5 },
    ],
    lanes: { baron: baronLane, mid: [[13, 87], [87, 13]] as Pt[], dragon: baronLane.map(mirror).reverse() },
    bases: {},
    structures,
    camps,
    objectives: [
      { id: "baron", c: [33, 30] },
      { id: "herald", c: [33, 30] },
      { id: "dragon", c: [67, 70] },
    ],
    fountains: { blue: [5, 95], red: [95, 5] },
    traced: false,
  } as any;
}

// min: v8 — normalise traced geometry; adds mirrored towers missing on the other side.
export function normalizeGeometry(e: any) {
  if (!e || !Array.isArray(e.structures) || !e.structures.length) return null;
  const river =
    Array.isArray(e.river) && e.river.length
      ? Array.isArray(e.river[0]) && typeof e.river[0][0] == "number"
        ? [{ id: "river", pts: e.river }]
        : e.river.map((i: any, l: number) => ({ id: i.id ?? `river${l}`, pts: i.pts ?? i }))
      : [];
  const fb = fallbackMap();
  const structures = [...e.structures];
  const swapLane = (i: string) => (i === "baron" ? "dragon" : i === "dragon" ? "baron" : i);
  for (const i of e.structures) {
    if (i.type !== "tower") continue;
    const team = i.team === "blue" ? "red" : "blue";
    const lane = swapLane(i.lane);
    if (!structures.some((p) => p.team === team && p.lane === lane && p.tier === i.tier && p.type === "tower"))
      structures.push({ ...i, id: `${team}_${lane}_${i.tier}`, team, lane, c: mirror(i.c) });
  }
  return {
    playable: e.bounds?.playable,
    walls: e.walls ?? [],
    brush: e.brush ?? [],
    river,
    pits: e.pits ?? fb.pits,
    lanes: { ...fb.lanes, ...(e.lanes ?? {}) },
    bases: e.bases ?? {},
    structures,
    plants: (e.plants ?? []).map((i: any) => i.c),
    windZones: (e.windZones ?? []).map((i: any) => i.c),
    camps: e.camps ?? fb.camps,
    objectives: e.objectives ?? fb.objectives,
    fountains: e.fountains ?? fb.fountains,
    traced: true,
  };
}

// min: ze — the map in use
export const MAP: any = normalizeGeometry(rawGeometry) ?? fallbackMap();

// min: x8 — polyline length
export function polylineLength(e: Pt[]) {
  let a = 0;
  for (let n = 1; n < e.length; n++) a += Math.hypot(e[n][0] - e[n - 1][0], e[n][1] - e[n - 1][1]);
  return a;
}

// min: Cm — point at fraction t (0..1) along a polyline
export function pointAlong(e: Pt[], a: number): Pt {
  const n = polylineLength(e) * Math.max(0, Math.min(1, a));
  let t = 0;
  for (let s = 1; s < e.length; s++) {
    const o = Math.hypot(e[s][0] - e[s - 1][0], e[s][1] - e[s - 1][1]);
    if (t + o >= n) {
      const i = o ? (n - t) / o : 0;
      return [e[s - 1][0] + (e[s][0] - e[s - 1][0]) * i, e[s - 1][1] + (e[s][1] - e[s - 1][1]) * i];
    }
    t += o;
  }
  return e[e.length - 1];
}

// min: Ia — points → SVG "x,y x,y" string
export const toPoints = (e: Pt[]) => e.map(([a, n]) => `${a},${n}`).join(" ");

// min: Dd — Ramer–Douglas–Peucker simplify (default eps 0.35). Not used inside 1715–1745; exported for Strata/draw tools.
export function simplify(e: Pt[], a = 0.35): Pt[] {
  if (e.length < 3) return e;
  const [n, t] = [e[0], e[e.length - 1]];
  let s = 0,
    o = 0;
  for (let i = 1; i < e.length - 1; i++) {
    const l = segmentDistance(e[i], n, t);
    l > o && ((o = l), (s = i));
  }
  return o <= a ? [n, t] : [...simplify(e.slice(0, s + 1), a).slice(0, -1), ...simplify(e.slice(s), a)];
}

// min: S8 — distance from point e to segment a–n
function segmentDistance(e: Pt, a: Pt, n: Pt) {
  const t = n[0] - a[0],
    s = n[1] - a[1],
    o = t * t + s * s,
    i = o ? Math.max(0, Math.min(1, ((e[0] - a[0]) * t + (e[1] - a[1]) * s) / o)) : 0;
  return Math.hypot(e[0] - a[0] - i * t, e[1] - a[1] - i * s);
}

// min: Hr — round to 0.1
export const round1 = (e: number) => Math.round(e * 10) / 10;
