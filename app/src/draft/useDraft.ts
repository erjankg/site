// Логика экрана драфта: партия, ход ИИ, линии капитана, подсказки, итог. Вид — в DraftScreen.tsx (Claude Design).
import { useCallback, useEffect, useMemo, useState } from "react";
import type { TRank } from "@/live/types";
import type { DraftKb } from "./kb";
import { loadDraftKb, loadDraftModel, type DraftModel } from "./model";
import { type DraftState, type Lane, type Side, currentStep, isDone, newDraft, picksOf } from "./rules";
import { type BrainCtx, type Comment, aiMove, commentMove, forecast, likelyLanes, rankMoves } from "./brain";

export type Level = 1 | 2 | 3;

export function useDraft() {
  const [rank, setRank] = useState<TRank>("challenger");
  const [mySide, setMySide] = useState<Side>("blue");
  const [level, setLevel] = useState<Level>(2);
  const [data, setData] = useState<{ model: DraftModel; kb: DraftKb } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  // Ход и его разбор — одно состояние: обновляются вместе одним чистым шагом
  const [game, setGame] = useState<{ st: DraftState; comments: Comment[] }>(() => ({ st: newDraft(), comments: [] }));
  const { st, comments } = game;
  const [sel, setSel] = useState<string | null>(null);
  // Линии, которые капитан назначил своим чемпионам
  const [pins, setPins] = useState<Record<string, Lane>>({});

  useEffect(() => {
    let live = true;
    setErr(null);
    Promise.all([loadDraftModel(rank), loadDraftKb()]).then(
      ([model, kb]) => live && setData({ model, kb }),
      (e: Error) => live && setErr(e.message),
    );
    return () => {
      live = false;
    };
  }, [rank]);

  const ctx = useMemo<BrainCtx | null>(
    () => (data ? { ...data, pins: { [mySide]: pins }, teams: { blue: { name: "Синие", players: null }, red: { name: "Красные", players: null } } } : null),
    [data, pins, mySide],
  );
  const step = currentStep(st);
  const done = isDone(st);
  const aiTurn = !!step && step.side !== mySide;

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

  const restart = (side = mySide) => {
    setMySide(side);
    setGame({ st: newDraft(), comments: [] });
    setPins({});
    setSel(null);
  };
  const canUndo = st.actions.some((_, i) => st.steps[i].side === mySide);
  // Отмена: снимаем ходы назад до последнего своего хода (включительно)
  const undo = () => {
    let n = st.actions.length;
    while (n > 0 && st.steps[n - 1].side !== mySide) n--;
    if (n === 0) return;
    n--;
    const kept = new Set(st.actions.slice(0, n));
    setGame((g) => ({ st: { ...g.st, actions: g.st.actions.slice(0, n) }, comments: g.comments.filter((c) => c.step < n) }));
    setPins((p) => Object.fromEntries(Object.entries(p).filter(([h]) => kept.has(h))));
    setSel(null);
  };

  const options = useMemo(() => (ctx && step && !aiTurn ? rankMoves(ctx, st) : []), [ctx, st, step, aiTurn]);
  const fc = useMemo(() => (ctx && picksOf(st, "blue").length + picksOf(st, "red").length ? forecast(ctx, st) : null), [ctx, st]);
  const lanesOf = useMemo(() => (ctx ? { blue: likelyLanes(ctx, "blue", picksOf(st, "blue")), red: likelyLanes(ctx, "red", picksOf(st, "red")) } : null), [ctx, st]);
  /** Назначить линию своему чемпиону. Если она занята другим своим — они меняются местами. Соперник линий не видит. */
  const setLane = (hero: string, lane: Lane) => {
    const cur = lanesOf?.[mySide] ?? {};
    const swap = Object.keys(cur).find((h) => h !== hero && cur[h] === lane);
    setPins((p) => ({ ...p, [hero]: lane, ...(swap && cur[hero] ? { [swap]: cur[hero] } : {}) }));
  };

  return {
    rank, setRank, mySide, level, setLevel, model: data?.model ?? null, kb: data?.kb ?? null, err,
    st, comments, sel, setSel, pins, setLane, ctx, step, done, aiTurn, apply, restart, canUndo, undo, options, fc, lanesOf,
  };
}
