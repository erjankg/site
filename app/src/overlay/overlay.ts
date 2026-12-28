// Оверлей для стрима: пульт (#overlay) пишет состояние на сервер, страница public/overlay в OBS читает его по ключу.
import type { TRank, TRole } from "@/live/types";

export type Block = "build" | "runes" | "counters" | "duo" | "spells";
export type RankIconName = "Diamond" | "Master" | "Grandmaster" | "Challenger" | "Sovereign";
export interface OverlayState {
  me?: string | null; // heroId
  enemy?: string | null;
  role?: TRole | null;
  wins?: number;
  losses?: number;
  points?: number | null;
  /** Мои последние чемпионы, свежий первым — для выбора в одно нажатие */
  recent?: string[];
  rankIcon?: RankIconName;
  nick?: string;
  twitch?: string;
  dataRank?: Exclude<TRank, "all">;
  /** Что показывать по очереди рядом с матчапом */
  blocks?: Block[];
  /** Старый выбор одного варианта: читаем, пока нет blocks */
  block?: Block | "all" | "swap";
  /** Свои сборка и руны на «чемпион|линия»: id через дефис. Нет — лучшие по данным */
  picks?: Record<string, Pick>;
  showRank?: boolean;
  showScore?: boolean;
  showChat?: boolean;
  /** Цель по победам за эфир, 0 — без цели */
  goal?: number;
  showGoal?: boolean;
  showDonation?: boolean;
  /** Последний донат. Новый id — оверлей показывает оповещение. */
  donation?: Donation | null;
  topic?: string;
  nextStream?: string;
  /** Когда таймер дойдёт до нуля, мс. null — заставка считает 5 минут от своего открытия. */
  timerEnd?: number | null;
  /** Очки в начале эфира: на «Конце» видно, сколько прибавилось. */
  startPoints?: number | null;
}
export interface Pick {
  build?: string;
  runes?: string;
}
export interface Donation {
  id: number;
  name: string;
  sum: string;
  text: string;
}
export type Scene = "game" | "draft" | "start" | "talk" | "break" | "end";
export interface Overlay {
  key: string;
  state: OverlayState;
}

async function rpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const { sb } = await import("@/lobby/lobby");
  const r = await (await sb()).rpc(fn, args);
  if (r.error) throw new Error(r.error.message);
  return r.data as T;
}
export const loadOverlay = () => rpc<Overlay>("my_overlay");
/** Меняет только присланные поля, возвращает всё состояние. */
export const saveOverlay = (patch: OverlayState) => rpc<OverlayState>("save_overlay", { p_patch: patch });
export const newOverlayKey = () => rpc<string>("new_overlay_key");
export const overlayUrl = (key: string, scene: Scene) =>
  `${location.origin}/overlay/${scene === "game" ? `?key=${key}` : scene === "draft" ? `?key=${key}&scene=draft` : `${scene}.html?key=${key}`}`;
