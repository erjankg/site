// Оценка своего хода 0–100: число всплывает поверх экрана в цвете буквы тир-листа и само исчезает (~2 с).
// Слой fixed и прозрачен для мыши — раскладку драфта не двигает. Ходы соперника не оцениваются.
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { type BrainCtx, commentMove, scoreTier } from "./brain";
import { loadDraftKb, type DraftModel } from "./model";
import { type DraftState, type Side } from "./rules";
import { lobbyCtx } from "@/lobby/review";

const TIER_TEXT: Record<ReturnType<typeof scoreTier>, string> = {
  "S+": "text-tier-splus",
  S: "text-tier-s",
  A: "text-tier-a",
  B: "text-tier-b",
  C: "text-tier-c",
  D: "text-tier-d",
};

export interface MoveMark {
  /** Номер хода — новый ход = новое всплытие. */
  step: number;
  score: number;
}

export function MoveScore({ mark }: { mark: MoveMark | null }) {
  if (!mark) return null;
  return (
    <div
      key={mark.step}
      role="status"
      aria-label={`Оценка хода: ${mark.score} из 100`}
      className={cn("move-score pointer-events-none fixed left-1/2 top-[40%] z-[var(--z-toast)] font-display text-6xl font-extrabold tabular-nums", TIER_TEXT[scoreTier(mark.score)])}
    >
      {mark.score}
    </div>
  );
}

/** Лобби: оценка своего хода, когда он пришёл с сервера. Ходы, которые уже были при входе в комнату, не оцениваются. */
export function useOwnMoveMark(draft: DraftState | null, model: DraftModel | null, mySide: Side | null): MoveMark | null {
  const [ctx, setCtx] = useState<BrainCtx | null>(null);
  const [mark, setMark] = useState<MoveMark | null>(null);
  const seen = useRef<number | null>(null);
  useEffect(() => {
    if (!model || !mySide) return;
    let live = true;
    loadDraftKb().then((kb) => live && setCtx(lobbyCtx(model, kb)));
    return () => {
      live = false;
    };
  }, [model, mySide]);
  const n = draft?.actions.length ?? 0;
  useEffect(() => {
    if (!draft || !ctx || !mySide) return;
    const prev = seen.current;
    seen.current = n;
    if (prev == null || n !== prev + 1) return;
    const i = n - 1;
    if (draft.steps[i]?.side !== mySide) return;
    const c = commentMove(ctx, { ...draft, actions: draft.actions.slice(0, i) }, draft.actions[i]);
    setMark({ step: i, score: c.score });
  }, [n, draft, ctx, mySide]);
  return mark;
}

/** Драфтер: оценка из разбора ходов (comments[0] — последний ход). Всплывает, когда в разборе прибавился
 *  новый свой ход (в том числе после отмены — заново); ход соперника его не гасит. Отмена, новая карта, перезапуск — число убирается. */
export function useFreshMark(comments: { score: number; side: Side }[], mySide: Side): MoveMark | null {
  const r = useRef<{ len: number; n: number; mark: MoveMark | null }>({ len: 0, n: 0, mark: null });
  const len = comments.length;
  if (len > r.current.len) {
    const c = comments[0];
    // Ход соперника своё число не гасит: оно дотает само
    if (c.side === mySide) r.current.mark = { step: (r.current.n += 1), score: c.score };
  } else if (len < r.current.len) r.current.mark = null;
  r.current.len = len;
  return r.current.mark;
}
