// Поиск пути по карте в обход стен: растр 200×200 (координаты карты 0..100), A* с 8 соседями + сглаживание по видимости.
import { MAP_GEO } from "@/data/mapGeometry"; // min: ze — { walls: [{pts}], playable?: pts, camps, structures }

type Pt = [number, number];

// min: te
const GRID = 200;
// min: zt — размер клетки в единицах карты
const CELL = 100 / GRID;
// min: h0 — кэш маски блокировки
let blockedCache: Uint8Array | null = null;

// min: Jm — точка в многоугольнике (even-odd)
function pointInPolygon(x: number, y: number, poly: Pt[]) {
  let inside = false;
  for (let s = 0, o = poly.length - 1; s < poly.length; o = s++) {
    const [i, l] = poly[s];
    const [d, p] = poly[o];
    if (l > y !== p > y && x < ((d - i) * (y - l)) / (p - l) + i) inside = !inside;
  }
  return inside;
}

// min: O5 — маска непроходимых клеток (вне playable или внутри стены), раздутая на 1 клетку
export function getBlockedGrid() {
  if (blockedCache) return blockedCache;
  const raw = new Uint8Array(GRID * GRID);
  const walls = MAP_GEO.walls.map((t: { pts: Pt[] }) => {
    const xs = t.pts.map((i) => i[0]);
    const ys = t.pts.map((i) => i[1]);
    return { pts: t.pts, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  });
  for (let t = 0; t < GRID; t++)
    for (let s = 0; s < GRID; s++) {
      const x = (s + 0.5) * CELL;
      const y = (t + 0.5) * CELL;
      let blocked = MAP_GEO.playable ? !pointInPolygon(x, y, MAP_GEO.playable) : false;
      if (!blocked) {
        for (const w of walls)
          if (x >= w.x0 && x <= w.x1 && y >= w.y0 && y <= w.y1 && pointInPolygon(x, y, w.pts)) {
            blocked = true;
            break;
          }
      }
      raw[t * GRID + s] = blocked ? 1 : 0;
    }
  const grown = new Uint8Array(raw);
  for (let t = 0; t < GRID; t++)
    for (let s = 0; s < GRID; s++)
      if (!raw[t * GRID + s])
        for (let o = -1; o <= 1 && !grown[t * GRID + s]; o++)
          for (let i = -1; i <= 1; i++) {
            const cx = s + i;
            const cy = t + o;
            if (cx >= 0 && cy >= 0 && cx < GRID && cy < GRID && raw[cy * GRID + cx]) {
              grown[t * GRID + s] = 1;
              break;
            }
          }
  blockedCache = grown;
  return grown;
}

// min: Vi — точка карты → клетка
const toCell = (e: Pt): Pt => [
  Math.max(0, Math.min(GRID - 1, Math.floor(e[0] / CELL))),
  Math.max(0, Math.min(GRID - 1, Math.floor(e[1] / CELL))),
];
// min: aS — клетка → центр клетки в координатах карты
const cellCenter = (x: number, y: number): Pt => [(x + 0.5) * CELL, (y + 0.5) * CELL];

// min: Qm — ближайшая свободная клетка (поиск кольцами до радиуса 29)
function nearestFree(grid: Uint8Array, x: number, y: number): Pt {
  if (!grid[y * GRID + x]) return [x, y];
  for (let t = 1; t < 30; t++)
    for (let s = -t; s <= t; s++)
      for (let o = -t; o <= t; o++) {
        if (Math.max(Math.abs(o), Math.abs(s)) !== t) continue;
        const i = x + o;
        const l = y + s;
        if (i >= 0 && l >= 0 && i < GRID && l < GRID && !grid[l * GRID + i]) return [i, l];
      }
  return [x, y];
}

// min: Vm — точка в непроходимой клетке?
function isBlocked(e: Pt) {
  const grid = getBlockedGrid();
  const [x, y] = toCell(e);
  return !!grid[y * GRID + x];
}

// min: nS — прямая видимость между точками (шаг пол-клетки)
function lineOfSight(grid: Uint8Array, a: Pt, b: Pt) {
  const dist = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const steps = Math.ceil(dist / (CELL * 0.5));
  for (let o = 1; o < steps; o++) {
    const k = o / steps;
    const [x, y] = toCell([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
    if (grid[y * GRID + x]) return false;
  }
  return true;
}

// min: tS — путь от a до b. Если путь не найден — [a, b]. Координаты округлены до 0.1.
export function findPath(a: Pt, b: Pt): Pt[] {
  const grid = getBlockedGrid();
  const [sx, sy] = nearestFree(grid, ...toCell(a));
  const [gx, gy] = nearestFree(grid, ...toCell(b));
  const start = sy * GRID + sx;
  const goal = gy * GRID + gx;
  if (start === goal) return [a, b];

  const gScore = new Float32Array(GRID * GRID).fill(Infinity);
  const cameFrom = new Int32Array(GRID * GRID).fill(-1);
  const closed = new Uint8Array(GRID * GRID);
  const heap: number[] = [];
  const fScore = new Float32Array(GRID * GRID).fill(Infinity);

  const push = (P: number) => {
    heap.push(P);
    let M = heap.length - 1;
    while (M > 0) {
      const N = (M - 1) >> 1;
      if (fScore[heap[N]] <= fScore[heap[M]]) break;
      [heap[N], heap[M]] = [heap[M], heap[N]];
      M = N;
    }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      let N = 0;
      for (;;) {
        const C = 2 * N + 1;
        const D = C + 1;
        let B = N;
        if (C < heap.length && fScore[heap[C]] < fScore[heap[B]]) B = C;
        if (D < heap.length && fScore[heap[D]] < fScore[heap[B]]) B = D;
        if (B === N) break;
        [heap[B], heap[N]] = [heap[N], heap[B]];
        N = B;
      }
    }
    return top;
  };
  // октильная эвристика
  const h = (P: number) => {
    const M = P % GRID;
    const N = (P / GRID) | 0;
    const C = Math.abs(M - gx);
    const D = Math.abs(N - gy);
    return C + D + (Math.SQRT2 - 2) * Math.min(C, D);
  };

  gScore[start] = 0;
  fScore[start] = h(start);
  push(start);
  const DIRS: [number, number, number][] = [
    [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
    [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2],
  ];
  let found = false;
  let iter = 0;
  while (heap.length && iter++ < 6e4) {
    const P = pop();
    if (P === goal) {
      found = true;
      break;
    }
    if (closed[P]) continue;
    closed[P] = 1;
    const M = P % GRID;
    const N = (P / GRID) | 0;
    for (const [C, D, B] of DIRS) {
      const H = M + C;
      const J = N + D;
      if (H < 0 || J < 0 || H >= GRID || J >= GRID) continue;
      const O = J * GRID + H;
      // без срезания углов по диагонали
      if (grid[O] || closed[O] || (C && D && (grid[N * GRID + H] || grid[J * GRID + M]))) continue;
      const U = gScore[P] + B;
      if (U < gScore[O]) {
        gScore[O] = U;
        cameFrom[O] = P;
        fScore[O] = U + h(O);
        push(O);
      }
    }
  }
  if (!found) return [a, b];

  const path: Pt[] = [];
  for (let P = goal; P !== -1; P = cameFrom[P]) path.push(cellCenter(P % GRID, (P / GRID) | 0));
  path.reverse();
  path[0] = isBlocked(a) ? path[0] : a;
  path[path.length - 1] = isBlocked(b) ? path[path.length - 1] : b;

  // сглаживание: от текущей точки — к самой дальней видимой
  const out: Pt[] = [path[0]];
  let x = 0;
  while (x < path.length - 1) {
    let P = path.length - 1;
    while (P > x + 1 && !lineOfSight(grid, path[x], path[P])) P--;
    out.push(path[P]);
    x = P;
  }
  return out.map(([P, M]) => [Math.round(P * 10) / 10, Math.round(M * 10) / 10]);
}
