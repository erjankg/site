// Walkability grid + A* pathfinding over the map (used by the "Маршрут" tool of the tactics board).
// Bundle line ~1754 (tail), starts at `const te=200`.
import { MAP } from "@/map/mapModel"; // min: ze

export type Pt = [number, number];

// min: te — grid resolution (cells per side)
export const GRID = 200;
// min: zt — map units (0..100) per cell
export const CELL = 100 / GRID;

// min: h0 — cached inflated wall grid
let wallGridCache: Uint8Array | null = null;

// min: Jm — point-in-polygon (ray casting)
function pointInPolygon(x: number, y: number, poly: Pt[]) {
  let inside = false;
  for (let s = 0, o = poly.length - 1; s < poly.length; o = s++) {
    const [i, l] = poly[s],
      [d, p] = poly[o];
    l > y != p > y && x < ((d - i) * (y - l)) / (p - l) + i && (inside = !inside);
  }
  return inside;
}

// min: O5 — build (once) the blocked-cell grid: outside `playable` or inside any wall, then inflated by 1 cell
function getWallGrid() {
  if (wallGridCache) return wallGridCache;
  const raw = new Uint8Array(GRID * GRID);
  const walls = MAP.walls.map((t: { pts: Pt[] }) => {
    const xs = t.pts.map((i) => i[0]),
      ys = t.pts.map((i) => i[1]);
    return { pts: t.pts, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  });
  for (let row = 0; row < GRID; row++)
    for (let col = 0; col < GRID; col++) {
      const x = (col + 0.5) * CELL,
        y = (row + 0.5) * CELL;
      let blocked = MAP.playable ? !pointInPolygon(x, y, MAP.playable) : false;
      if (!blocked) {
        for (const w of walls)
          if (x >= w.x0 && x <= w.x1 && y >= w.y0 && y <= w.y1 && pointInPolygon(x, y, w.pts)) {
            blocked = true;
            break;
          }
      }
      raw[row * GRID + col] = blocked ? 1 : 0;
    }
  // inflate walls by one cell (8-neighbourhood)
  const grid = new Uint8Array(raw);
  for (let row = 0; row < GRID; row++)
    for (let col = 0; col < GRID; col++)
      if (!raw[row * GRID + col])
        for (let dy = -1; dy <= 1 && !grid[row * GRID + col]; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const c = col + dx,
              r = row + dy;
            if (c >= 0 && r >= 0 && c < GRID && r < GRID && raw[r * GRID + c]) {
              grid[row * GRID + col] = 1;
              break;
            }
          }
  wallGridCache = grid;
  return grid;
}

// min: Vi — map point → [col,row] (clamped)
const toCell = (p: Pt): Pt => [
  Math.max(0, Math.min(GRID - 1, Math.floor(p[0] / CELL))),
  Math.max(0, Math.min(GRID - 1, Math.floor(p[1] / CELL))),
];
// min: aS — cell centre → map point
const cellCenter = (col: number, row: number): Pt => [(col + 0.5) * CELL, (row + 0.5) * CELL];

// min: Qm — nearest free cell by expanding square rings (radius < 30)
function nearestFree(grid: Uint8Array, col: number, row: number): Pt {
  if (!grid[row * GRID + col]) return [col, row];
  for (let t = 1; t < 30; t++)
    for (let s = -t; s <= t; s++)
      for (let o = -t; o <= t; o++) {
        if (Math.max(Math.abs(o), Math.abs(s)) !== t) continue;
        const c = col + o,
          r = row + s;
        if (c >= 0 && r >= 0 && c < GRID && r < GRID && !grid[r * GRID + c]) return [c, r];
      }
  return [col, row];
}

// min: Vm — is the point inside a blocked cell
function isBlocked(p: Pt) {
  const grid = getWallGrid(),
    [c, r] = toCell(p);
  return !!grid[r * GRID + c];
}

// min: nS — straight-line visibility between two map points (samples every half cell)
function lineOfSight(grid: Uint8Array, a: Pt, b: Pt) {
  const dist = Math.hypot(b[0] - a[0], b[1] - a[1]),
    steps = Math.ceil(dist / (CELL * 0.5));
  for (let o = 1; o < steps; o++) {
    const k = o / steps,
      [c, r] = toCell([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
    if (grid[r * GRID + c]) return false;
  }
  return true;
}

// min: tS — A* (8-dir, no corner cutting, octile heuristic, max 6e4 expansions) + string-pulling smoothing.
// Returns rounded (0.1) waypoints from `from` to `to`; falls back to [from, to] if no path.
export function findPath(from: Pt, to: Pt): Pt[] {
  const grid = getWallGrid(),
    [sc, sr] = nearestFree(grid, ...toCell(from)),
    [ec, er] = nearestFree(grid, ...toCell(to)),
    start = sr * GRID + sc,
    goal = er * GRID + ec;
  if (start === goal) return [from, to];
  const gScore = new Float32Array(GRID * GRID).fill(1 / 0),
    cameFrom = new Int32Array(GRID * GRID).fill(-1),
    closed = new Uint8Array(GRID * GRID),
    heap: number[] = [],
    fScore = new Float32Array(GRID * GRID).fill(1 / 0);
  const push = (P: number) => {
    heap.push(P);
    let M = heap.length - 1;
    for (; M > 0; ) {
      const N = (M - 1) >> 1;
      if (fScore[heap[N]] <= fScore[heap[M]]) break;
      [heap[N], heap[M]] = [heap[M], heap[N]];
      M = N;
    }
  };
  const pop = () => {
    const P = heap[0],
      M = heap.pop()!;
    if (heap.length) {
      heap[0] = M;
      let N = 0;
      for (;;) {
        const C = 2 * N + 1,
          D = C + 1;
        let B = N;
        if (C < heap.length && fScore[heap[C]] < fScore[heap[B]]) B = C;
        if (D < heap.length && fScore[heap[D]] < fScore[heap[B]]) B = D;
        if (B === N) break;
        [heap[B], heap[N]] = [heap[N], heap[B]];
        N = B;
      }
    }
    return P;
  };
  const h = (P: number) => {
    const M = P % GRID,
      N = (P / GRID) | 0,
      C = Math.abs(M - ec),
      D = Math.abs(N - er);
    return C + D + (Math.SQRT2 - 2) * Math.min(C, D);
  };
  gScore[start] = 0;
  fScore[start] = h(start);
  push(start);
  const DIRS: [number, number, number][] = [
    [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
    [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2],
  ];
  let found = false,
    iter = 0;
  for (; heap.length && iter++ < 6e4; ) {
    const P = pop();
    if (P === goal) {
      found = true;
      break;
    }
    if (closed[P]) continue;
    closed[P] = 1;
    const M = P % GRID,
      N = (P / GRID) | 0;
    for (const [C, D, B] of DIRS) {
      const H = M + C,
        J = N + D;
      if (H < 0 || J < 0 || H >= GRID || J >= GRID) continue;
      const O = J * GRID + H;
      if (grid[O] || closed[O] || (C && D && (grid[N * GRID + H] || grid[J * GRID + M]))) continue;
      const U = gScore[P] + B;
      U < gScore[O] && ((gScore[O] = U), (cameFrom[O] = P), (fScore[O] = U + h(O)), push(O));
    }
  }
  if (!found) return [from, to];
  const raw: Pt[] = [];
  for (let P = goal; P !== -1; P = cameFrom[P]) raw.push(cellCenter(P % GRID, (P / GRID) | 0));
  raw.reverse();
  raw[0] = isBlocked(from) ? raw[0] : from;
  raw[raw.length - 1] = isBlocked(to) ? raw[raw.length - 1] : to;
  // string pulling: from each point jump to the farthest visible one
  const out: Pt[] = [raw[0]];
  let x = 0;
  for (; x < raw.length - 1; ) {
    let P = raw.length - 1;
    for (; P > x + 1 && !lineOfSight(grid, raw[x], raw[P]); ) P--;
    out.push(raw[P]);
    x = P;
  }
  return out.map(([P, M]) => [Math.round(P * 10) / 10, Math.round(M * 10) / 10]);
}
