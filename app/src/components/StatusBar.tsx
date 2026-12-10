import { memo, useEffect, useState } from "react";
import { Pause, Play, RotateCcw, Undo2, ArrowRight } from "lucide-react";
import { useDraft, selDone } from "@/draft/store";
import { SEQUENCE, TOTAL_STEPS, TEAM_LABEL_UPPER, ACTION_VERB, type Team } from "@/draft/sequence";
import { Button } from "./ui/button";
import { Switch } from "./ui/switch";
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip";
import { cn, countRender } from "@/lib/utils";

export const TURN_SECONDS = 30;
const LOW_AT = 10;

/* Чей ход — крупно. Заголовок и подпись ВСЕГДА в одну строку → высота шапки не прыгает. */
const TITLE = "whitespace-nowrap font-display font-extrabold tracking-tight";
export function TurnBanner({ compact }: { compact?: boolean }) {
  countRender("turn");
  const step = useDraft((s) => s.step);
  const game = useDraft((s) => s.game);
  const bestOf = useDraft((s) => s.bestOf);
  const canNext = useDraft((s) => s.fearless && s.game < s.bestOf);
  const nextGame = useDraft((s) => s.nextGame);
  const reset = useDraft((s) => s.reset);
  const st = SEQUENCE[step];

  if (!st) {
    // Кнопка «дальше» живёт ВНУТРИ строки подписи и не меняет её высоту
    // (-my-2 py-2 = большая зона нажатия без сдвига раскладки).
    return (
      <div className="min-w-0">
        <p className={cn(TITLE, compact ? "text-xl" : "text-2xl xl:text-3xl")}>Драфт завершён</p>
        <p className="mt-1 flex items-center gap-3 whitespace-nowrap text-sm text-muted-foreground">
          <span>{compact ? `Игра ${game}/${bestOf}` : `Игра ${game} из ${bestOf}`}</span>
          <button
            type="button"
            onClick={canNext ? nextGame : reset}
            className="-my-2 inline-flex items-center gap-1 rounded-md py-2 font-medium text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {canNext ? `Игра ${game + 1}` : "Новый драфт"}
            <ArrowRight className="size-4" />
          </button>
        </p>
      </div>
    );
  }
  return (
    <div className="min-w-0">
      <p className={cn(TITLE, compact ? "text-xl" : "text-2xl xl:text-3xl")}>
        <span className={st.team === "blue" ? "text-blue" : "text-red"}>{TEAM_LABEL_UPPER[st.team]}</span>{" "}
        <span className="text-foreground">{ACTION_VERB[st.action]}</span>
      </p>
      <p className="mt-1 truncate text-sm text-muted-foreground">
        {compact
          ? `Шаг ${step + 1}/${TOTAL_STEPS} · ${st.phase} · игра ${game}/${bestOf}`
          : `Шаг ${step + 1} из ${TOTAL_STEPS} · ${st.phase} · игра ${game} из ${bestOf}`}
      </p>
    </div>
  );
}

/* Таймер хода. Тикает в СВОЁМ state → каждую секунду перерисовывается только он. */
export const Timer = memo(function Timer({ compact }: { compact?: boolean }) {
  countRender("timer");
  const turnId = useDraft((s) => s.turnId);
  const paused = useDraft((s) => s.paused);
  const done = useDraft(selDone);
  const togglePause = useDraft((s) => s.togglePause);
  const [left, setLeft] = useState(TURN_SECONDS);

  useEffect(() => setLeft(TURN_SECONDS), [turnId]);
  useEffect(() => {
    if (paused || done) return;
    const t = window.setInterval(() => setLeft((v) => (v > 0 ? v - 1 : 0)), 1000);
    return () => window.clearInterval(t);
  }, [paused, done, turnId]);

  // Таймер НЕ исчезает в конце драфта — иначе шапка поедет. Остаётся тот же блок, приглушённый.
  const low = !done && left <= LOW_AT;
  const label = done ? "0:00" : `0:${String(left).padStart(2, "0")}`;

  return (
    <div className="flex items-center gap-3">
      <div className="relative text-right">
        <div
          role="timer"
          aria-label={done ? "Драфт завершён" : `Осталось ${left} секунд${paused ? ", пауза" : ""}`}
          className={cn(
            "font-display font-extrabold tabular-nums leading-none transition-colors",
            compact ? "text-2xl" : "text-4xl",
            low && !paused ? "timer-low text-accent" : "text-foreground",
            (paused || done) && "text-muted-foreground"
          )}
          style={{ minWidth: "4ch" }}
        >
          {label}
        </div>
        <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-secondary" aria-hidden="true">
          <div
            className={cn("h-full rounded-full transition-[width] duration-1000 ease-linear", low ? "bg-accent" : "bg-muted-foreground/60")}
            style={{ width: done ? "0%" : `${(left / TURN_SECONDS) * 100}%` }}
          />
        </div>
        {/* под полоской, абсолютно — появление надписи ничего не сдвигает */}
        {left === 0 && !paused && !done && (
          <p className="absolute right-0 top-full mt-1 whitespace-nowrap text-xs text-accent">Время вышло</p>
        )}
      </div>
      <Button variant="ghost" size="icon" onClick={togglePause} disabled={done} aria-label={paused ? "Продолжить таймер" : "Пауза таймера"}>
        {paused ? <Play /> : <Pause />}
      </Button>
    </div>
  );
});

/* Полоска 20 шагов. Короткие сегменты — баны, высокие — пики. */
export const SequenceBar = memo(function SequenceBar() {
  countRender("sequence");
  const step = useDraft((s) => s.step);
  const groups: { phase: string; items: number[] }[] = [];
  SEQUENCE.forEach((st, i) => {
    const g = groups[groups.length - 1];
    if (g && g.phase === st.phase) g.items.push(i);
    else groups.push({ phase: st.phase, items: [i] });
  });
  const tint = (t: Team, a: "done" | "next") =>
    t === "blue" ? (a === "done" ? "bg-blue/80" : "bg-blue/20") : a === "done" ? "bg-red/80" : "bg-red/20";

  return (
    <nav aria-label="Последовательность драфта" className="flex gap-3 sm:gap-4">
      {groups.map((g) => (
        <div key={g.phase} className="min-w-0" style={{ flex: g.items.length }}>
          <div className="mb-1.5 truncate text-[11px] text-muted-foreground">{g.phase}</div>
          <ol className="flex h-4 items-end gap-1">{/* высота фиксирована: «текущий» сегмент выше, но полоска не растёт */}
            {g.items.map((i) => {
              const st = SEQUENCE[i];
              const state = i < step ? "done" : i === step ? "now" : "next";
              const text = `Шаг ${i + 1}: ${st.team === "blue" ? "синие" : "красные"}, ${st.action === "ban" ? "бан" : "пик"}`;
              return (
                <li
                  key={i}
                  title={text}
                  aria-current={state === "now" ? "step" : undefined}
                  className={cn(
                    "flex-1 rounded-full transition-all duration-300",
                    st.action === "ban" ? "h-1.5" : "h-3",
                    state === "now" ? "bg-accent" : tint(st.team, state === "done" ? "done" : "next"),
                    state === "now" && (st.action === "ban" ? "h-2.5" : "h-4")
                  )}
                >
                  <span className="sr-only">{text}{state === "done" ? " — сделан" : state === "now" ? " — сейчас" : ""}</span>
                </li>
              );
            })}
          </ol>
        </div>
      ))}
    </nav>
  );
});

/* Управление: фирлес, сторона, отмена, сброс, следующая игра серии. */
export function Controls({ compact }: { compact?: boolean }) {
  countRender("controls");
  const fearless = useDraft((s) => s.fearless);
  const setFearless = useDraft((s) => s.setFearless);
  const lockedCount = useDraft((s) => Object.keys(s.played).length);
  const canUndo = useDraft((s) => s.history.length > 0);
  const undo = useDraft((s) => s.undo);
  const reset = useDraft((s) => s.reset);
  const mySide = useDraft((s) => s.mySide);
  const setMySide = useDraft((s) => s.setMySide);

  return (
    <div className={cn("flex items-center gap-2", compact ? "flex-wrap" : "flex-nowrap")}>
      <label className="flex h-11 flex-1 cursor-pointer sm:flex-none items-center gap-2.5 rounded-xl bg-secondary/60 px-3 text-sm">
        <Switch checked={fearless} onCheckedChange={setFearless} aria-describedby="fearless-hint" />
        <span>Фирлес</span>
        {/* фиксированная ширина: «закрыто 10» ↔ «выкл» не двигает соседей */}
        <span id="fearless-hint" className={cn("inline-block w-[5.25rem] text-xs tabular-nums text-muted-foreground", !compact && "max-xl:sr-only")}>
          {fearless ? `закрыто ${lockedCount}` : "выкл"}
        </span>
      </label>

      <div role="radiogroup" aria-label="Моя сторона" className={cn("flex h-11 shrink-0 items-center rounded-xl bg-secondary/60 p-1", compact && "order-last w-full")}>
        {(["blue", "red"] as Team[]).map((t) => (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={mySide === t}
            onClick={() => setMySide(t)}
            className={cn(
              "h-9 flex-1 whitespace-nowrap rounded-lg px-3 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              mySide === t ? "bg-background text-foreground shadow-soft" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {compact ? (
              t === "blue" ? "За синих" : "За красных"
            ) : (
              <>
                <span className="xl:hidden">{t === "blue" ? "Синие" : "Красные"}</span>
                <span className="max-xl:hidden">{t === "blue" ? "За синих" : "За красных"}</span>
              </>
            )}
          </button>
        ))}
      </div>

      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="secondary" size="icon" onClick={undo} disabled={!canUndo} aria-label="Отменить последний шаг" className="shrink-0">
            <Undo2 />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Отменить шаг</TooltipContent>
      </Tooltip>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="secondary" size="icon" onClick={reset} disabled={!canUndo} aria-label="Сбросить драфт" className="shrink-0">
            <RotateCcw />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Сбросить драфт</TooltipContent>
      </Tooltip>

    </div>
  );
}

/* Объявления для скринридера: «Синие забанили Ahri». */
export function LiveAnnouncer() {
  const msg = useDraft((s) => s.lastEvent);
  return (
    <p className="sr-only" style={{ position: "fixed" }} aria-live="polite" role="status">
      {msg}
    </p>
  );
}
