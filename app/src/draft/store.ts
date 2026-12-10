import { create } from "zustand";
import { SEQUENCE, TOTAL_STEPS, slotKey, type Team } from "./sequence";
import { CHAMP_BY_ID } from "@/data/champions";

/* ============================================================
   Стор драфта. Главное для скорости:
   • каждый слот и каждая плитка подписаны ТОЛЬКО на своё значение
     (селектор возвращает строку/boolean) → клик меняет 1 слот + 1 плитку;
   • `taken` — готовая карта «кто занят», плитке не нужно обходить слоты;
   • таймер живёт в своём компоненте и стор не трогает каждую секунду.
   ============================================================ */

export type TileStatus = "free" | "ban" | "blue" | "red" | "fearless";

interface HistoryEntry { key: string; id: string; step: number }

export interface DraftState {
  step: number;                        // 0..20, 20 = драфт завершён
  slots: Record<string, string>;       // slotKey → champId
  taken: Record<string, "ban" | Team>; // champId → кем занят
  history: HistoryEntry[];
  threats: Record<string, true>;       // ручная пометка «угроза» (своя, не статистика)
  mySide: Team;

  fearless: boolean;
  game: number;                        // номер игры в серии
  bestOf: number;
  played: Record<string, number>;      // champId → в какой игре уже сыгран (фирлес)

  paused: boolean;
  /** растёт при смене шага/сбросе — таймер по нему перезапускается */
  turnId: number;
  lastEvent: string;                   // для aria-live
  /** выделенный, но ещё НЕ подтверждённый чемпион */
  selected: string | null;

  /** клик по плитке: только выделяет */
  select: (id: string) => void;
  clearSelection: () => void;
  /** кнопка «Подтвердить» / Enter: ставит выделенного в активный слот */
  confirm: () => void;
  /** запись в слот (внутренняя; снаружи — через confirm) */
  choose: (id: string) => void;
  undo: () => void;
  reset: () => void;
  nextGame: () => void;
  setFearless: (v: boolean) => void;
  setMySide: (t: Team) => void;
  toggleThreat: (id: string) => void;
  togglePause: () => void;
}

/** Демо серии: идёт игра 2 из 5, эти 10 чемпионов сыграны в игре 1. */
const DEMO_PLAYED: Record<string, number> = Object.fromEntries(
  ["Ahri", "LeeSin", "Jinx", "Thresh", "Garen", "Zed", "Vi", "Kaisa", "Nautilus", "Camille"].map((id) => [id, 1])
);

export const useDraft = create<DraftState>((set, get) => ({
  step: 0,
  slots: {},
  taken: {},
  history: [],
  threats: {},
  mySide: "blue",
  fearless: true,
  game: 2,
  bestOf: 5,
  played: DEMO_PLAYED,
  paused: false,
  turnId: 0,
  lastEvent: "",
  selected: null,

  select: (id) => {
    const s = get();
    if (!isAvailable(s, id) || s.selected === id) return;
    const st = SEQUENCE[s.step];
    set({ selected: id, lastEvent: `Выбран ${CHAMP_BY_ID[id]?.name ?? id}. Подтвердите ${st.action === "ban" ? "бан" : "пик"}.` });
  },
  clearSelection: () => set({ selected: null }),
  confirm: () => {
    const id = get().selected;
    if (id) get().choose(id);
  },

  choose: (id) => {
    const s = get();
    if (!isAvailable(s, id)) return;
    const st = SEQUENCE[s.step];
    const key = slotKey(st.team, st.action, st.slot);
    const name = CHAMP_BY_ID[id]?.name ?? id;
    set({
      slots: { ...s.slots, [key]: id },
      taken: { ...s.taken, [id]: st.action === "ban" ? "ban" : st.team },
      history: [...s.history, { key, id, step: s.step }],
      step: s.step + 1,
      turnId: s.turnId + 1,
      selected: null,
      lastEvent: `${st.team === "blue" ? "Синие" : "Красные"} ${st.action === "ban" ? "забанили" : "взяли"} ${name}`,
    });
  },

  undo: () => {
    const s = get();
    const last = s.history[s.history.length - 1];
    if (!last) return;
    const slots = { ...s.slots };
    delete slots[last.key];
    const taken = { ...s.taken };
    delete taken[last.id];
    const threats = { ...s.threats };
    delete threats[last.id];
    set({
      slots, taken, threats,
      history: s.history.slice(0, -1),
      step: last.step,
      turnId: s.turnId + 1,
      selected: null,
      lastEvent: `Отменено: ${CHAMP_BY_ID[last.id]?.name ?? last.id}`,
    });
  },

  reset: () =>
    set((s) => ({ step: 0, slots: {}, taken: {}, history: [], threats: {}, selected: null, turnId: s.turnId + 1, paused: false, lastEvent: "Драфт сброшен" })),

  /** Фирлес: пики завершённой игры уходят в «сыгранные», начинается следующая игра. */
  nextGame: () =>
    set((s) => {
      if (s.step < TOTAL_STEPS || s.game >= s.bestOf) return s;
      const played = { ...s.played };
      for (const [id, who] of Object.entries(s.taken)) if (who !== "ban") played[id] = s.game;
      return {
        played, game: s.game + 1,
        step: 0, slots: {}, taken: {}, history: [], threats: {}, selected: null,
        turnId: s.turnId + 1, paused: false,
        lastEvent: `Игра ${s.game + 1}: драфт начат`,
      };
    }),

  // выключили/включили фирлес — выделение могло стать недоступным
  setFearless: (v) => set((s) => ({ fearless: v, selected: s.selected && v && s.played[s.selected] ? null : s.selected })),
  setMySide: (t) => set({ mySide: t }),
  toggleThreat: (id) =>
    set((s) => {
      const threats = { ...s.threats };
      if (threats[id]) delete threats[id]; else threats[id] = true;
      return { threats };
    }),
  togglePause: () => set((s) => ({ paused: !s.paused })),
}));

/** можно ли сейчас взять чемпиона (не занят, не закрыт фирлесом, драфт не кончился) */
export function isAvailable(s: Pick<DraftState, "step" | "taken" | "fearless" | "played">, id: string) {
  return s.step < TOTAL_STEPS && !s.taken[id] && !(s.fearless && s.played[id]);
}

/* ── селекторы (возвращают примитивы → точечные перерисовки) ── */
export const selTileStatus = (id: string) => (s: DraftState): TileStatus => {
  const t = s.taken[id];
  if (t) return t;
  if (s.fearless && s.played[id]) return "fearless";
  return "free";
};
export const selSlot = (key: string) => (s: DraftState) => s.slots[key];
export const selIsActive = (key: string) => (s: DraftState) => {
  const st = SEQUENCE[s.step];
  return !!st && slotKey(st.team, st.action, st.slot) === key;
};
export const selDone = (s: DraftState) => s.step >= TOTAL_STEPS;
export const selIsSelected = (id: string) => (s: DraftState) => s.selected === id;
/** превью в слоте: выделенный чемпион показывается только в АКТИВНОМ слоте */
export const selPreview = (key: string) => (s: DraftState) => (selIsActive(key)(s) ? s.selected : null);
