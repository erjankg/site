// Разбор ИИ после драфта в лобби + оценки людей (1–10 и комментарий). Вид — Claude Design.
// ИИ тот же, что в драфтере: «Итог» = forecast, разбор хода = commentMove (сравнение с лучшим вариантом ДО хода).
// Пулов игроков в лобби нет — ИИ смотрит только на данные сайта.
import { useCallback, useEffect, useState } from "react";
import { type BrainCtx, type Comment, type Forecast, commentMove, forecast, name } from "@/draft/brain";
import { loadDraftKb, type DraftModel } from "@/draft/model";
import type { DraftState } from "@/draft/rules";
import * as L from "./lobby";

export const VERDICT_RU: Record<Comment["verdict"], string> = { best: "лучший ход", good: "хороший ход", ok: "можно лучше", weak: "слабый ход" };

/** Контекст мозга для лобби: без пулов и своих тир-листов (их в лобби нет). */
export function lobbyCtx(model: DraftModel, kb: BrainCtx["kb"]): BrainCtx {
  return { model, kb, teams: { blue: { name: "Синие", players: null }, red: { name: "Красные", players: null } } };
}

/** Разбор всех ходов по порядку (1-й ход — comments[0]). Отдаёт управление между ходами, чтобы экран не подвисал. */
export async function reviewDraft(ctx: BrainCtx, st: DraftState, yieldEvery = () => new Promise<void>((r) => setTimeout(r, 0))) {
  const comments: Comment[] = [];
  for (let i = 0; i < st.actions.length; i++) {
    comments.push(commentMove(ctx, { ...st, actions: st.actions.slice(0, i) }, st.actions[i]));
    await yieldEvery();
  }
  return { comments, fc: forecast(ctx, st) };
}

/** Текст ответа ИИ — сохраняется рядом с оценкой (мозг со временем меняется, так видно, что оценили). */
export function moveText(ctx: BrainCtx, c: Comment): string {
  const why = c.why.map((p) => `${p.label} (${p.value > 0 ? "+" : ""}${Math.round(p.value * 10) / 10})`).join("; ");
  const better = c.better ? ` Лучше: ${name(ctx, c.better.hero)} (+${c.better.gain}).` : "";
  return `${c.text} — ${VERDICT_RU[c.verdict]}.${why ? " " + why + "." : ""}${better}`;
}
export function summaryText(fc: Forecast): string {
  const side = (s: "blue" | "red", ru: string) => {
    const t = fc.teams[s];
    return `${ru}: ${t.plan ?? "плана нет"}${t.links.length ? "; связки: " + t.links.join("; ") : ""}${t.edges.length ? "; против них: " + t.edges.join("; ") : ""}${t.holes.length ? "; слабые места: " + t.holes.join("; ") : ""}`;
  };
  return `Синие ${fc.blue}% / Красные ${Math.round((100 - fc.blue) * 10) / 10}%. ${side("blue", "Синие")}. ${side("red", "Красные")}.`;
}

export interface LobbyReview {
  /** Разбор посчитан (драфт окончен, данные загружены). */
  ready: boolean;
  fc: Forecast | null;
  /** Разбор ходов по порядку: comments[i] — ход i+1. */
  comments: Comment[];
  /** Мои оценки по целям: overall / summary / move:N. */
  ratings: Partial<Record<L.RateTarget, L.Rating>>;
  busy: boolean;
  error: L.ReviewError | null;
  /** Оценить: target — overall (быстрая общая), summary (итог) или move:N (ход N, 1–20); score 1–10; комментарий по желанию. */
  rate(target: L.RateTarget, score: number, comment?: string | null): Promise<void>;
}

export function useLobbyReview(room: L.Room | null, draft: DraftState | null, model: DraftModel | null): LobbyReview {
  const done = room?.status === "done";
  const [res, setRes] = useState<{ ctx: BrainCtx; fc: Forecast; comments: Comment[] } | null>(null);
  const [ratings, setRatings] = useState<LobbyReview["ratings"]>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<L.ReviewError | null>(null);

  // Посчитать разбор один раз, когда драфт закончился.
  useEffect(() => {
    if (!done || !draft || !model) return setRes(null);
    let live = true;
    (async () => {
      const ctx = lobbyCtx(model, await loadDraftKb());
      const r = await reviewDraft(ctx, draft, () => new Promise<void>((ok) => (live ? setTimeout(ok, 0) : undefined)));
      if (live) setRes({ ctx, ...r });
    })();
    return () => {
      live = false;
    };
  }, [done, draft, model]);

  // Мои прежние оценки (вернулся по ссылке — видно, что уже оценил).
  const roomId = room?.id;
  useEffect(() => {
    if (!done || !roomId) return setRatings({});
    let live = true;
    L.myRatings(roomId).then(
      (list) => live && setRatings(Object.fromEntries(list.map((x) => [x.target, x]))),
      () => {},
    );
    return () => {
      live = false;
    };
  }, [done, roomId]);

  const rate = useCallback(
    async (target: L.RateTarget, score: number, comment?: string | null) => {
      if (!roomId) return;
      setBusy(true);
      setError(null);
      try {
        let aiText: string | undefined;
        if (res && target === "summary") aiText = summaryText(res.fc);
        else if (res && target.startsWith("move:")) {
          const c = res.comments[Number(target.slice(5)) - 1];
          if (c) aiText = moveText(res.ctx, c);
        }
        const r = await L.rateAi(roomId, target, score, comment, aiText);
        setRatings((s) => ({ ...s, [target]: r }));
      } catch (e) {
        setError(e instanceof L.LobbyFail ? e.code : "network");
      } finally {
        setBusy(false);
      }
    },
    [roomId, res],
  );

  return { ready: !!res, fc: res?.fc ?? null, comments: res?.comments ?? [], ratings, busy, error, rate };
}
