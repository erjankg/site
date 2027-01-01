// Логика экрана драфта: партия, ход ИИ, подсказки, итог. Вид — в DraftScreen.tsx (Claude Design).
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { TRank } from "@/live/types";
import type { DraftKb } from "./kb";
import { loadDraftKb, loadDraftModel, type DraftModel } from "./model";
import { TOURNAMENT, type DraftState, type Lane, type Side, currentStep, isDone, newDraft, picksOf } from "./rules";
import { type BrainCtx, type CaptainTiers, type Comment, type Player, aiMove, commentMove, forecast, likelyLanes, rankMoves } from "./brain";

export type Level = 1 | 2 | 3;
/** Фирлес-серия: до 7 карт, сыгранные чемпионы недоступны обеим командам до конца серии. */
export const MAX_MAPS = 7;
export type PlayedMap = { blue: string[]; red: string[] };

/** Подготовка капитана: пулы игроков (своих и, если разведал, соперника) и свой тир-лист компета. Хранится в браузере. */
export interface CaptainSetup {
  mine: Player[] | null;
  enemy: Player[] | null;
  tiers: CaptainTiers | null;
  /** Чей тир-лист слушает ИИ: свой капитанский или сайта (по умолчанию). */
  tierSource: "site" | "captain";
}
const SETUP_KEY = "wr-draft-captain-v1";
const EMPTY_SETUP: CaptainSetup = { mine: null, enemy: null, tiers: null, tierSource: "site" };
function loadSetup(): CaptainSetup {
  try {
    const v = JSON.parse(localStorage.getItem(SETUP_KEY) ?? "null");
    if (!v || typeof v !== "object") return EMPTY_SETUP;
    const list = (x: unknown) => (Array.isArray(x) ? (x as Player[]) : null);
    return { mine: list(v.mine), enemy: list(v.enemy), tiers: v.tiers && typeof v.tiers === "object" ? v.tiers : null, tierSource: v.tierSource === "captain" ? "captain" : "site" };
  } catch {
    return EMPTY_SETUP;
  }
}

// Начатая серия хранится в браузере: вышел из драфта, закрыл или обновил страницу — всё на месте (п. 8 аудита, Эржан 01.01.2027).
export type DraftMode = "ai" | "cap";
interface Saved {
  at: number;
  mySide: Side;
  st: Omit<DraftState, "steps">;
  comments: Comment[];
  series: PlayedMap[];
  pins: Record<string, Lane>;
}
const saveKey = (m: DraftMode) => `wr-draft-${m}-v1`;
const KEEP_MS = 3 * 24 * 3600 * 1000; // старее трёх дней — данные уже другие, начинаем с чистого
function loadSaved(m: DraftMode): Saved | null {
  try {
    const v = JSON.parse(localStorage.getItem(saveKey(m)) ?? "null") as Saved | null;
    const ok = v && Date.now() - v.at < KEEP_MS && Array.isArray(v.st?.actions) && v.st.actions.length <= TOURNAMENT.length && Array.isArray(v.st.locked) && Array.isArray(v.comments) && Array.isArray(v.series) && (v.mySide === "blue" || v.mySide === "red");
    return ok ? v : null;
  } catch {
    return null;
  }
}
const mine = (actions: (string | null)[], side: Side) => actions.some((_, i) => TOURNAMENT[i]?.side === side);
/** Есть ли начатая серия и где она остановилась — для экрана выбора режима. */
export function draftProgress(m: DraftMode): { map: number; step: number; total: number } | null {
  const s = loadSaved(m);
  if (!s || (!s.series.length && !mine(s.st.actions, s.mySide))) return null;
  return { map: s.series.length + 1, step: s.st.actions.length, total: TOURNAMENT.length };
}

export function useDraft(mode: DraftMode = "cap") {
  const [was] = useState(() => loadSaved(mode));
  const [rank, setRank] = useState<TRank>("challenger");
  const [mySide, setMySide] = useState<Side>(was?.mySide ?? "blue");
  const [level, setLevel] = useState<Level>(2);
  const [data, setData] = useState<{ model: DraftModel; kb: DraftKb } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [again, setAgain] = useState(0);
  // Ход и его разбор — одно состояние: обновляются вместе одним чистым шагом
  const [game, setGame] = useState<{ st: DraftState; comments: Comment[] }>(() => (was ? { st: { ...was.st, steps: TOURNAMENT }, comments: was.comments } : { st: newDraft(), comments: [] }));
  const { st, comments } = game;
  const [sel, setSel] = useState<string | null>(null);
  const [series, setSeries] = useState<PlayedMap[]>(was?.series ?? []);
  // Подготовка капитана: null у пулов — не заданы (ИИ советует любого чемпиона на любую линию)
  const [setup, setSetupRaw] = useState<CaptainSetup>(loadSetup);
  const setSetup = useCallback((next: CaptainSetup | ((s: CaptainSetup) => CaptainSetup)) => {
    setSetupRaw((s) => {
      const v = typeof next === "function" ? next(s) : next;
      try {
        localStorage.setItem(SETUP_KEY, JSON.stringify(v));
      } catch {
        /* хранилище недоступно — настройка живёт до закрытия вкладки */
      }
      return v;
    });
  }, []);
  // Эржан: «если у меня флекс — надо выбрать, кто куда идёт, чтобы ИИ оценил». Линии своих пиков; соперник их не видит
  const [pins, setPins] = useState<Record<string, Lane>>(was?.pins ?? {});
  /** Назначить своему пику линию (null — снять: ИИ снова угадывает по данным). Если линия занята — тот пик меняется местами. */
  const setLane = useCallback((hero: string, lane: Lane | null) => {
    setPins((p) => {
      const next = { ...p };
      const prev = next[hero];
      const holder = lane ? Object.keys(next).find((h) => h !== hero && next[h] === lane) : undefined;
      if (holder) {
        if (prev) next[holder] = prev;
        else delete next[holder];
      }
      if (lane) next[hero] = lane;
      else delete next[hero];
      return next;
    });
  }, []);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) return void (first.current = false); // только открыли — писать нечего
    const { steps: _, ...rest } = st;
    try {
      localStorage.setItem(saveKey(mode), JSON.stringify({ at: Date.now(), mySide, st: rest, comments, series, pins } satisfies Saved));
    } catch {
      /* память закрыта — серия живёт до закрытия страницы */
    }
  }, [mode, st, comments, mySide, series, pins]);
  /** Есть что терять на этой карте: я уже сделал хотя бы один ход. */
  const started = mine(st.actions, mySide);
  const lockedAll = useMemo(() => series.flatMap((m) => [...m.blue, ...m.red]), [series]);
  const mapNo = series.length + 1;

  useEffect(() => {
    let live = true;
    setErr(null);
    const online = () => setAgain((n) => n + 1); // связь вернулась — пробуем ещё раз
    Promise.all([loadDraftModel(rank), loadDraftKb()]).then(
      ([model, kb]) => live && setData({ model, kb }),
      (e: Error) => {
        if (!live) return;
        setErr(e.message);
        window.addEventListener("online", online, { once: true });
      },
    );
    return () => {
      live = false;
      window.removeEventListener("online", online);
    };
  }, [rank, again]);

  const ctx = useMemo<BrainCtx | null>(
    () =>
      data
        ? {
            ...data,
            teams: {
              blue: { name: "Синие", players: mySide === "blue" ? setup.mine : setup.enemy },
              red: { name: "Красные", players: mySide === "red" ? setup.mine : setup.enemy },
            },
            ...(setup.tierSource === "captain" && setup.tiers ? { tiers: { [mySide]: setup.tiers } } : {}),
            // Только линии пиков, которые ещё в этом драфте (после отмены хода назначение снятого пика не мешает)
            pins: { [mySide]: Object.fromEntries(Object.entries(pins).filter(([h]) => picksOf(st, mySide).includes(h))) },
          }
        : null,
    [data, setup, mySide, pins, st],
  );
  const step = currentStep(st);
  const done = isDone(st);
  // Скрытый режим для проверки ИИ (адрес с ?both): ИИ не ходит, человек выбирает за обе стороны. Посетителям не виден
  const both = typeof location !== "undefined" && new URLSearchParams(location.search).has("both");
  const aiTurn = !both && !!step && step.side !== mySide;

  const apply = useCallback(
    (hero: string | null) => {
      if (!ctx) return;
      setGame((g) => {
        if (isDone(g.st)) return g;
        const c = commentMove(ctx, g.st, hero);
        return { st: { ...g.st, actions: [...g.st.actions, hero] }, comments: [c, ...g.comments] };
      });
      setSel(null);
    },
    [ctx],
  );
  // Ход ИИ — с паузой, чтобы было видно, что он «думает»
  useEffect(() => {
    if (!ctx || !aiTurn || done) return;
    const t = setTimeout(() => apply(aiMove(ctx, st, level)), 650);
    return () => clearTimeout(t);
  }, [ctx, aiTurn, done, st, level, apply]);

  /** Заново эту карту: сыгранные на прошлых картах остаются недоступны. */
  const restart = (side = mySide) => {
    setMySide(side);
    setGame({ st: newDraft(lockedAll), comments: [] });
    setPins({});
    setSel(null);
  };
  /** Следующая карта серии: пики этой карты уходят в сыгранные. */
  // side — моя сторона на следующей карте (выбирают после каждой карты); без него — та же, что была.
  const nextMap = (side?: Side) => {
    if (!done || mapNo >= MAX_MAPS) return;
    if (side) setMySide(side);
    const played = { blue: picksOf(st, "blue"), red: picksOf(st, "red") };
    setSeries((v) => [...v, played]);
    setGame({ st: newDraft([...lockedAll, ...played.blue, ...played.red]), comments: [] });
    setPins({});
    setSel(null);
  };
  /** Новая серия с первой карты. */
  const newSeries = () => {
    setSeries([]);
    setGame({ st: newDraft(), comments: [] });
    setPins({});
    setSel(null);
  };
  const canUndo = both ? st.actions.length > 0 : st.actions.some((_, i) => st.steps[i].side === mySide);
  // Отмена: снимаем ходы назад до последнего своего хода (включительно)
  const undo = () => {
    let n = st.actions.length;
    if (!both) while (n > 0 && st.steps[n - 1].side !== mySide) n--;
    if (n === 0) return;
    n--;
    setGame((g) => ({ st: { ...g.st, actions: g.st.actions.slice(0, n) }, comments: g.comments.filter((c) => c.step < n) }));
    setSel(null);
  };

  const options = useMemo(() => (ctx && step && !aiTurn ? rankMoves(ctx, st) : []), [ctx, st, step, aiTurn]);
  const fc = useMemo(() => (ctx && picksOf(st, "blue").length + picksOf(st, "red").length ? forecast(ctx, st) : null), [ctx, st]);
  /** Линии моих пиков: heroId → линия. pinned — назначил я сам; иначе ИИ угадал по данным (флекс — можно поменять). */
  const myLanes = useMemo(() => {
    if (!ctx) return {} as Record<string, { lane: Lane; pinned: boolean }>;
    const guess = likelyLanes(ctx, mySide, picksOf(st, mySide));
    return Object.fromEntries(Object.entries(guess).map(([h, l]) => [h, { lane: l, pinned: !!ctx.pins?.[mySide]?.[h] }]));
  }, [ctx, st, mySide]);

  return {
    rank, setRank, mySide, level, setLevel, model: data?.model ?? null, kb: data?.kb ?? null, err,
    st, comments, sel, setSel, ctx, step, done, aiTurn, apply, restart, canUndo, undo, options, fc,
    series, mapNo, nextMap, newSeries, setup, setSetup, myLanes, setLane, started,
  };
}
