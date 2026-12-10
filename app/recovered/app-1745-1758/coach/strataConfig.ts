// Константы «Коуч карты» (тактическая доска / страта): цвета, инструменты, стартовая расстановка, утилиты.
import { TEAM_COLORS, MAP_GEO } from "@/data/mapGeometry"; // min: jt, ze
import { round1 } from "@/lib/math"; // min: Hr — округление координаты
// Иконки инструментов — минифицированные имена:
import {
  MoveIcon, // min: X2
  SelectIcon, // min: rw
  RouteIcon, // min: Xg
  ArrowIcon, // min: q2
  PenIcon, // min: Z2
  ZoneIcon, // min: lw
  WardIcon, // min: Qp
  TextIcon, // min: dw
  EraserIcon, // min: H2
} from "@/components/icons";

type Pt = [number, number];

// min: Wn — цвета рисования
export const DRAW_COLORS: Record<string, string> = {
  blue: TEAM_COLORS.blue,
  red: "rgb(239 80 70)",
  yellow: "rgb(250 204 21)",
  white: "rgb(240 242 245)",
};
// min: g0
export const DRAW_COLOR_NAMES: Record<string, string> = { blue: "Синий", red: "Красный", yellow: "Жёлтый", white: "Белый" };
// min: mS
export const ROLES = ["top", "jungle", "mid", "adc", "support"] as const;
// min: hS — буквы ролей на фишках (используются в компоненте фишки вне диапазона)
export const ROLE_LETTER: Record<string, string> = { top: "Т", jungle: "Л", mid: "М", adc: "А", support: "С" };

// min: Jo — инструменты доски
export const TOOLS = [
  { k: "move", label: "Двигать", icon: MoveIcon, key: "V", hint: "Тяни фишку. Долгое нажатие — добавить к выбранным, тогда тянутся все" },
  { k: "select", label: "Рамка", icon: SelectIcon, key: "R", hint: "Обведи рамкой несколько фишек, потом тяни в «Двигать»" },
  { k: "route", label: "Маршрут", icon: RouteIcon, key: "M", hint: "Нажми фишку, потом точки по порядку — пойдёт в обход стен с реальной скоростью" },
  { k: "arrow", label: "Стрелка", icon: ArrowIcon, key: "A", hint: "Проведи от начала к концу" },
  { k: "pen", label: "Путь", icon: PenIcon, key: "P", hint: "Рисуй путь пальцем; наконечник — в настройках" },
  { k: "zone", label: "Опасно", icon: ZoneIcon, key: "Z", hint: "Обведи область — она закрасится" },
  { k: "ward", label: "Вард", icon: WardIcon, key: "W", hint: "Нажми — вард с радиусом обзора" },
  { k: "text", label: "Текст", icon: TextIcon, key: "T", hint: "Нажми и напиши" },
  { k: "erase", label: "Ластик", icon: EraserIcon, key: "E", hint: "Нажми или проведи по рисунку" },
];

// min: A0 — координаты башни
const towerAt = (team: string, lane: string, tier: string): Pt =>
  MAP_GEO.structures.find((s: any) => s.team === team && s.lane === lane && s.tier === tier)?.c ?? [50, 50];
// min: gS — координаты кэмпа
const campAt = (type: string, side: string): Pt =>
  MAP_GEO.camps.find((t: any) => t.type === type && t.side === side)?.c ?? [50, 50];
// min: ds — сдвинуть точку e к a на n единиц
const stepToward = (e: Pt, a: Pt, n: number): Pt => {
  const t = Math.hypot(a[0] - e[0], a[1] - e[1]) || 1;
  return [round1(e[0] + ((a[0] - e[0]) / t) * n), round1(e[1] + ((a[1] - e[1]) / t) * n)];
};

// min: Om — стартовые позиции ролей команды
function startPositions(team: string) {
  const center: Pt = [50, 50];
  const top = towerAt(team, "baron", "outer");
  const mid = towerAt(team, "mid", "outer");
  const bot = towerAt(team, "dragon", "outer");
  const adc = stepToward(bot, center, 5);
  return {
    top: stepToward(top, center, 5),
    jungle: stepToward(campAt("red", team), center, 3),
    mid: stepToward(mid, center, 4),
    adc,
    support: stepToward(adc, center, 3),
  };
}
// min: AS
const START_POS = { blue: startPositions("blue"), red: startPositions("red") };

export type Token = { id: string; team: "blue" | "red"; role: string; champ: string | null };
export type Shape = {
  id: string;
  kind: "arrow" | "pen" | "zone" | "ward" | "text";
  pts: Pt[];
  color: string;
  dash?: boolean;
  head?: boolean;
  text?: string;
};
export type Phase = {
  pos: Record<string, Pt>;
  hidden: string[];
  shapes: Shape[];
  title: string;
  routes?: Record<string, import("./routeTiming").Route>;
};
export type Board = { toks: Token[]; phases: Phase[] };

// min: Wm — новая доска: 10 фишек (b1..b5, r1..r5), одна фаза
export function newBoard(): Board {
  const toks: Token[] = [];
  const pos: Record<string, Pt> = {};
  for (const team of ["blue", "red"] as const)
    ROLES.forEach((role, s) => {
      const id = `${team[0]}${s + 1}`;
      toks.push({ id, team, role, champ: null });
      pos[id] = (START_POS as any)[team][role];
    });
  return { toks, phases: [{ pos, hidden: [], shapes: [], title: "" }] };
}

// min: Fm — ключ localStorage доски
export const BOARD_STORAGE_KEY = "wr-strata-v1";
// min: Qo — короткий случайный id
export const shortId = () => Math.random().toString(36).slice(2, 8);
// min: ps — зажать точку в [1.5, 98.5] и округлить
export const clampPt = ([e, a]: Pt): Pt => [
  round1(Math.max(1.5, Math.min(98.5, e))),
  round1(Math.max(1.5, Math.min(98.5, a))),
];
