// Tactics board ("Страта") config: colours, tools, default token placement, storage key, helpers.
// Bundle line ~1754.
import { Hand as MousePointer2, SquareDashed as BoxSelect, Footprints as MoveUpRight, MoveUpRight as Pencil, PenLine as TriangleAlert, TriangleAlert as Eye, Eye as Type, Type as Eraser, Eraser as RouteIcon } from "lucide-react"; // min: X2, rw, Xg, q2, Z2, lw, Qp, dw, H2
import { type LucideIcon } from "lucide-react";
import { MAP, round1 } from "@/map/mapModel"; // min: ze, Hr
import { TEAM_COLORS } from "@/map/MapBase"; // min: jt
import { type Pt } from "./navGrid";
import { type Route } from "./routeSim";

export type Team = "blue" | "red";
export type Role = "top" | "jungle" | "mid" | "adc" | "support";
export type ShapeColor = "blue" | "red" | "yellow" | "white";
export type Shape = {
  id: string;
  kind: "arrow" | "pen" | "zone" | "ward" | "text";
  pts: Pt[];
  color: ShapeColor;
  dash?: boolean;
  head?: boolean;
  text?: string;
};
export type Token = { id: string; team: Team; role: Role; champ: string | null };
export type Phase = { pos: Record<string, Pt>; hidden: string[]; shapes: Shape[]; title: string; routes?: Record<string, Route> };
export type Board = { toks: Token[]; phases: Phase[] };
export type ToolKey = "move" | "select" | "route" | "arrow" | "pen" | "zone" | "ward" | "text" | "erase";

// min: Wn — drawing colours
export const DRAW_COLORS: Record<ShapeColor, string> = {
  blue: TEAM_COLORS.blue,
  red: "rgb(239 80 70)",
  yellow: "rgb(250 204 21)",
  white: "rgb(240 242 245)",
};
// min: g0
export const DRAW_COLOR_LABELS: Record<ShapeColor, string> = { blue: "Синий", red: "Красный", yellow: "Жёлтый", white: "Белый" };
// min: mS — token order per team (id = `${team[0]}${index+1}`, e.g. b1..b5, r1..r5)
const ROLE_ORDER: Role[] = ["top", "jungle", "mid", "adc", "support"];
// min: hS — letter shown on a token with no champion
export const ROLE_LETTER: Record<Role, string> = { top: "Т", jungle: "Л", mid: "М", adc: "А", support: "С" };

// min: Jo — tools (order = toolbar order; `key` = keyboard shortcut)
export const TOOLS: { k: ToolKey; label: string; icon: LucideIcon; key: string; hint: string }[] = [
  { k: "move", label: "Двигать", icon: MousePointer2, key: "V", hint: "Тяни фишку. Долгое нажатие — добавить к выбранным, тогда тянутся все" },
  { k: "select", label: "Рамка", icon: BoxSelect, key: "R", hint: "Обведи рамкой несколько фишек, потом тяни в «Двигать»" },
  { k: "route", label: "Маршрут", icon: RouteIcon, key: "M", hint: "Нажми фишку, потом точки по порядку — пойдёт в обход стен с реальной скоростью" },
  { k: "arrow", label: "Стрелка", icon: MoveUpRight, key: "A", hint: "Проведи от начала к концу" },
  { k: "pen", label: "Путь", icon: Pencil, key: "P", hint: "Рисуй путь пальцем; наконечник — в настройках" },
  { k: "zone", label: "Опасно", icon: TriangleAlert, key: "Z", hint: "Обведи область — она закрасится" },
  { k: "ward", label: "Вард", icon: Eye, key: "W", hint: "Нажми — вард с радиусом обзора" },
  { k: "text", label: "Текст", icon: Type, key: "T", hint: "Нажми и напиши" },
  { k: "erase", label: "Ластик", icon: Eraser, key: "E", hint: "Нажми или проведи по рисунку" },
];

// min: A0 — structure position (team, lane, tier), fallback map centre
const structurePos = (team: Team, lane: string, tier: string): Pt =>
  MAP.structures.find((s: any) => s.team === team && s.lane === lane && s.tier === tier)?.c ?? [50, 50];
// min: gS — camp position (type, side)
const campPos = (type: string, side: Team): Pt => MAP.camps.find((t: any) => t.type === type && t.side === side)?.c ?? [50, 50];
// min: ds — move point `a` by `n` units towards `b`
const stepToward = (a: Pt, b: Pt, n: number): Pt => {
  const t = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [round1(a[0] + ((b[0] - a[0]) / t) * n), round1(a[1] + ((b[1] - a[1]) / t) * n)];
};

// min: Om — default token positions: just in front of outer towers / own red buff
function defaultPositions(team: Team): Record<Role, Pt> {
  const center: Pt = [50, 50],
    baronOuter = structurePos(team, "baron", "outer"),
    midOuter = structurePos(team, "mid", "outer"),
    dragonOuter = structurePos(team, "dragon", "outer"),
    adc = stepToward(dragonOuter, center, 5);
  return {
    top: stepToward(baronOuter, center, 5),
    jungle: stepToward(campPos("red", team), center, 3),
    mid: stepToward(midOuter, center, 4),
    adc,
    support: stepToward(adc, center, 3),
  };
}
// min: AS
const DEFAULT_POS: Record<Team, Record<Role, Pt>> = { blue: defaultPositions("blue"), red: defaultPositions("red") };

// min: Wm — fresh board: 10 tokens, one empty phase
export function newBoard(): Board {
  const toks: Token[] = [],
    pos: Record<string, Pt> = {};
  for (const team of ["blue", "red"] as Team[])
    ROLE_ORDER.forEach((role, s) => {
      const id = `${team[0]}${s + 1}`;
      toks.push({ id, team, role, champ: null });
      pos[id] = DEFAULT_POS[team][role];
    });
  return { toks, phases: [{ pos, hidden: [], shapes: [], title: "" }] };
}

// min: Fm — localStorage key for the whole board (JSON of Board)
export const BOARD_STORAGE_KEY = "wr-strata-v1";
// localStorage key for the mobile panel layout ("top" | "bottom"), used inline in TacticsBoard
export const LAYOUT_STORAGE_KEY = "wr-strata-layout";

// min: Qo — short random id
export const uid = () => Math.random().toString(36).slice(2, 8);
// min: ps — clamp to [1.5, 98.5] and round to 0.1
export const clampPt = ([e, a]: Pt): Pt => [round1(Math.max(1.5, Math.min(98.5, e))), round1(Math.max(1.5, Math.min(98.5, a)))];
