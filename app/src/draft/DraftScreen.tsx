// Драфтер — отдельная страница на весь экран (без меню сайта): тренировка капитана против ИИ + ИИ-помощник.
// Логика — useDraft.ts / rules.ts / model.ts / brain.ts / comp.ts (Claude Code). Здесь только вид, по дизайну сайта:
//  • стекло, выбранное — белое, невыбранное — стекло; без прокрутки вбок; один стиль на всех ширинах;
//  • ПК (≥1200): всё в один экран без прокрутки страницы: Синие | выбор | Красные | ИИ-помощник;
//  • фирлес-серия до 7 карт: сыгранные чемпионы полоской сверху, после драфта — «Карта N →»;
//  • «Подготовка капитана» (кнопка с людьми): пулы своих игроков и соперника, свой тир-лист компета.
//  • планшет/телефон: команды строками сверху, сетка, кнопка «Взять/Забанить» прилипает к низу.
import { LoadFail } from "@/components/LoadFail";
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, RotateCcw, Settings2, Undo2, Search, X, ExternalLink, Users, Plus, Star, Trash2, Check, Sparkles, ChevronDown } from "lucide-react";
import { ChampionIcon } from "@/components/ChampionIcon";
import { RoleIcon } from "@/components/RoleIcon";
import { CHAMPIONS, CHAMPION_BY_ID } from "@/data/champions";
import { normalizeSearch } from "@/lib/normalizeSearch";
import { cn } from "@/lib/utils";
import { LANE_LABEL, LANE_ROLE } from "@/live/resolve";
import { useDraft, MAX_MAPS, type PlayedMap, type CaptainSetup } from "./useDraft";
import type { DraftModel } from "./model";
import { LANES, type Lane, type Side, bansOf, currentStep, picksOf, unavailable, type DraftState } from "./rules";
import { forecast, setNameFn, type CaptainTiers, type Comment, type Grade, type Option, type Player } from "./brain";
import { ConfirmSheet, nameFit, shortName } from "@/look/parts";
import { BackStep } from "@/look/BackStep";
import { useMediaQuery } from "@/app/useRailMode";
import { MoveScore, useFreshMark } from "./MoveScore";
import { accuracy, tierText } from "./tier";
import { L } from "./lang";
import { loc, byLoc } from "@/i18n";

const loose = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
const BY_LOOSE = Object.fromEntries(CHAMPIONS.map((c) => [loose(c.id), c]));
const champOf = (key: string) => CHAMPION_BY_ID[key] ?? BY_LOOSE[loose(key)];
const ruName = (key: string) => (champOf(key) ? loc(champOf(key)) : key);
setNameFn(ruName);

const VERDICT: Record<Comment["verdict"], string> = { best: "Лучший ход", good: "Хороший ход", ok: "Нормально", weak: "Слабый ход" };
const fmt = (v: number) => `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(1)}`;
const SIDE_RU: Record<Side, string> = { blue: "Синие", red: "Красные" };
const LIQUIPEDIA = "https://liquipedia.net/wildrift";
const sideText = (s: Side) => (s === "blue" ? "text-blue" : "text-red");

// Тумблер ИИ-помощника (Совет ИИ / Разбор / Итог). Выключен — панели нет, драфт без подсказок; ИИ-соперник играет как обычно.
// Пока хранится здесь, в браузере (ключ ниже). Логику (подписка, пробный период) Claude Code подключит позже —
// можно перенести в useDraft() как aiOn / setAiOn, вид менять не нужно.
const AI_KEY = "wr-draft-ai-v1";
function useAiHelper() {
  const [on, setOn] = useState<boolean>(() => {
    try {
      return localStorage.getItem(AI_KEY) !== "0";
    } catch {
      return true;
    }
  });
  const set = (v: boolean) => {
    setOn(v);
    try {
      localStorage.setItem(AI_KEY, v ? "1" : "0");
    } catch {
      /* хранилище недоступно — живёт до закрытия вкладки */
    }
  };
  return [on, set] as const;
}

// ── маленькие общие кусочки ──
const inBody = (node: React.ReactElement) => createPortal(node, document.body);
function Seg<T extends string | number>({ value, options, onChange, label }: { value: T; options: { v: T; l: React.ReactNode; cls?: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="glass-ctl grid gap-1 rounded-md p-1" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((o) => (
        <button
          key={String(o.v)}
          type="button"
          role="radio"
          aria-checked={value === o.v}
          onClick={() => onChange(o.v)}
          className={cn(
            "press flex h-8 min-w-0 items-center justify-center truncate rounded-[calc(var(--r-md)-4px)] px-2 text-xs font-semibold sm:text-sm",
            value === o.v ? "bg-txt text-txt-inv" : cn("text-txt-2", o.cls),
          )}
        >
          {o.l}
        </button>
      ))}
    </div>
  );
}
const IconBtn = ({ onClick, label, children, disabled }: { onClick: () => void; label: string; children: React.ReactNode; disabled?: boolean }) => (
  <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled} className="press glass-ctl grid size-11 shrink-0 place-items-center rounded-md text-txt disabled:opacity-40 sm:size-10">
    {children}
  </button>
);

// mode: "cap" — драфт кэп (ИИ-помощник: советы, баны, разбор; подготовка — пулы и тир-листы);
//       "ai"  — против ИИ без помощника, в конце только оценка ИИ («Итог»).
export function DraftScreen({ onExit, mode = "cap" }: { onExit?: () => void; mode?: "ai" | "cap" }) {
  const { rank, setRank, mySide, level, setLevel, model, err, st, comments, sel, setSel, ctx, step, done, aiTurn, apply, restart, canUndo, undo, options, fc, series, mapNo, nextMap, newSeries, setup, setSetup, myLanes, setLane, started } = useDraft(mode);
  const mark = useFreshMark(comments, mySide);
  // Всегда максимум: данные «Челленджер», ИИ «Сильный кэп» (выбора на экране нет).
  // Claude Code: можно сделать это значениями по умолчанию в useDraft и убрать эффект.
  useEffect(() => {
    if (level !== 3) setLevel(3);
    if (rank !== "challenger") setRank("challenger");
  }, [level, setLevel, rank, setRank]);
  const [showSettings, setShowSettings] = useState(false);
  const board = useMediaQuery("(max-width: 599px)");
  const [pane, setPane] = useState<"pick" | "tips" | "log">("pick");
  const [prep, setPrep] = useState(false); // экран «Подготовка капитана» вместо доски
  // Стереть ходы — только после «точно?»: «Заново» стоит рядом с «Отменить ход», промахнуться легко
  const [ask, setAsk] = useState<{ title: string; text: string; yes: string; no: string; run: () => void } | null>(null);
  const redo = (side?: Side) =>
    started
      ? setAsk({
          title: side ? "Сменить сторону?" : "Начать карту заново?",
          text: `Ходы этой карты сотрутся, драфт начнётся с первого бана.${series.length ? " Сыгранные карты серии останутся." : ""}`,
          yes: side ? "Сменить" : "Стереть",
          no: "Оставить",
          run: () => restart(side),
        })
      : restart(side);
  const cap = mode === "cap";
  const [aiOnPref, setAiOn] = useAiHelper();
  const aiOn = cap && aiOnPref; // ИИ-помощник — только у кэпа
  const date = model?.dates.matchups ? model.dates.matchups.split("-").reverse().join(".") : null;
  const myTurn = !!step && !aiTurn;
  const best = aiOn ? (options[0]?.hero ?? null) : null;

  // ── верхняя полоса: назад · название · ход · кнопки ──
  const top = (
    <header className="flex items-center gap-2">
      <IconBtn onClick={() => (prep ? setPrep(false) : onExit ? onExit() : history.back())} label={prep ? "Назад — к драфту" : "Назад — выйти из драфта"}>
        <ArrowLeft className="size-5" />
      </IconBtn>
      <div className="min-w-0 flex-1">
        <h1 data-dr-title="" className="truncate font-display text-lg font-extrabold leading-tight sm:text-xl">{cap ? "Драфт кэп" : "Драфт против ИИ"}</h1>
        <p className="truncate text-xs text-txt-3">
          Карта {mapNo} из {MAX_MAPS}{board ? " · фирлес" : <span className="hidden md:inline"> · фирлес · против ИИ</span>}
          {date && !board ? <span className="hidden lg:inline"> · данные {date}</span> : ""}
        </p>
      </div>
      {cap && !board && (
      <button
        type="button"
        onClick={() => setPrep((v) => !v)}
        aria-pressed={prep}
        title="Подготовка капитана: пулы игроков и тир-лист"
        className={cn("press flex h-10 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-sm font-semibold sm:px-3", prep ? "bg-txt text-txt-inv" : "glass-ctl text-txt")}
      >
        <Users className="size-5" />
        <span className="hidden sm:inline">Подготовка</span>
        {(setup.mine || setup.enemy || setup.tierSource === "captain") && !prep && <span className="size-2 rounded-full bg-gold" aria-label="подготовка задана" />}
      </button>
      )}
      {cap && !board && (
      <button
        type="button"
        role="switch"
        aria-checked={aiOn}
        onClick={() => setAiOn(!aiOn)}
        title={aiOn ? "ИИ-помощник включён: советы и разбор ходов" : "ИИ-помощник выключен: драфт без подсказок"}
        className={cn("press flex h-10 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-sm font-semibold sm:px-3", aiOn ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}
      >
        <Sparkles className="size-5" />
        <span className="hidden sm:inline">ИИ</span>
        <span className={cn("relative h-4 w-7 rounded-full transition-colors", aiOn ? "bg-good" : "bg-txt/25")} aria-hidden>
          <span className={cn("absolute top-0.5 size-3 rounded-full bg-white transition-all", aiOn ? "left-3.5" : "left-0.5")} />
        </span>
      </button>
      )}
      <IconBtn onClick={undo} label="Отменить ход" disabled={!canUndo}>
        <Undo2 className="size-5" />
      </IconBtn>
      <IconBtn onClick={() => redo()} label="Заново" disabled={!started}>
        <RotateCcw className="size-5" />
      </IconBtn>
      <IconBtn onClick={() => setShowSettings((v) => !v)} label="Настройки драфта">
        <Settings2 className="size-5" />
      </IconBtn>
    </header>
  );

  // Телефон: «Подготовка» и «ИИ-помощник» — своей строкой с подписями (в шапке от названия оставалось «Др…»)
  const capRow = cap && board && (
    <div className="grid shrink-0 grid-cols-2 gap-2">
      <button
        type="button"
        onClick={() => setPrep((v) => !v)}
        aria-pressed={prep}
        className={cn("press flex h-11 min-w-0 items-center justify-center gap-2 rounded-md text-sm font-semibold", prep ? "bg-txt text-txt-inv" : "glass-ctl text-txt")}
      >
        <Users className="size-[18px]" /> Подготовка
        {(setup.mine || setup.enemy || setup.tierSource === "captain") && !prep && <span className="size-2 rounded-full bg-gold" aria-label="подготовка задана" />}
      </button>
      <button
        type="button"
        role="switch"
        aria-checked={aiOn}
        onClick={() => setAiOn(!aiOn)}
        className="press glass-ctl flex h-11 min-w-0 items-center justify-center gap-2 rounded-md text-sm font-semibold text-txt"
      >
        <Sparkles className="size-[18px]" /> Советы ИИ
        <span className={cn("relative h-[18px] w-8 shrink-0 rounded-full transition-colors", aiOn ? "bg-good" : "bg-txt/25")} aria-hidden>
          <span className={cn("absolute top-0.5 size-3.5 rounded-full bg-white transition-all", aiOn ? "left-4" : "left-0.5")} />
        </span>
      </button>
    </div>
  );

  const confirm = ask && <ConfirmSheet {...ask} onYes={ask.run} onClose={() => setAsk(null)} />;
  const settings = showSettings && (
    // Эржан: выбора ранга и силы ИИ нет — всегда максимум (данные «Челленджер», ИИ «Сильный кэп»)
    <div className="surface grid shrink-0 gap-2 rounded-xl p-3 sm:grid-cols-[1fr_auto] sm:items-end">
      <Seg label="Моя сторона" value={mySide} onChange={(v) => v !== mySide && redo(v)} options={[{ v: "blue", l: "Я за синих", cls: "text-blue" }, { v: "red", l: "Я за красных", cls: "text-red" }]} />
      <button
        type="button"
        onClick={() => {
          const run = () => {
            newSeries();
            setShowSettings(false);
          };
          if (!started && !series.length) return run();
          setAsk({
            title: "Начать новую серию?",
            text: series.length ? `Сотрутся сыгранные карты (${series.length}) и ходы этой.` : "Ходы этой карты сотрутся.",
            yes: "Стереть",
            no: "Оставить",
            run,
          });
        }}
        className="press glass-ctl h-10 rounded-md px-3 text-sm font-semibold text-txt-2"
      >
        Новая серия
      </button>
    </div>
  );

  if (err)
    return (
      <Frame>
        {top}
        <LoadFail className="my-auto" />
      </Frame>
    );
  if (!model || !ctx)
    return (
      <Frame>
        {top}
        <p className="py-16 text-center text-sm text-txt-3">Загружаю данные…</p>
      </Frame>
    );

  const grid = <Picker st={st} model={model} locked={!myTurn} sel={sel} best={best} onSelect={setSel} compact={board} />;
  const action = done ? (
    <div data-float="" className="surface flex shrink-0 flex-wrap items-center gap-2.5 rounded-xl p-2 shadow-pop">
      <span className="min-w-0 flex-1 basis-full px-1 text-sm font-bold sm:basis-0">
        Карта {mapNo} — драфт готов{mapNo >= MAX_MAPS ? " · серия закончена" : ""}
      </span>
      {mapNo < MAX_MAPS ? (
        // Карта N+1: сторону выбирают после каждой карты
        <span className="flex shrink-0 items-center gap-1.5">
          <span className="text-xs text-txt-3">Карта {mapNo + 1} за</span>
          {(["blue", "red"] as Side[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => nextMap(s)}
              title={`Карта ${mapNo + 1}: играть за ${s === "blue" ? "синих" : "красных"}`}
              className={cn("press flex h-11 items-center gap-1 rounded-md px-3 text-sm font-bold", s === mySide ? "bg-txt text-txt-inv" : "glass-ctl", s === mySide ? "" : sideText(s))}
            >
              {s === "blue" ? "Синие" : "Красные"} <ArrowRight className="size-4" />
            </button>
          ))}
        </span>
      ) : (
        <button type="button" onClick={newSeries} className="press h-11 shrink-0 rounded-md bg-txt px-4 text-sm font-bold text-txt-inv">
          Новая серия
        </button>
      )}
    </div>
  ) : myTurn && (
    <ActionBar
      kind={step!.kind}
      side={step!.side}
      sel={sel}
      opt={aiOn ? options.find((o) => o.hero === sel) : undefined}
      model={model}
      onLock={() => sel && apply(sel)}
      onSkip={() => apply(null)}
    />
  );
  // Справа: у кэпа — ИИ-помощник; против ИИ — только оценка ИИ, когда драфт окончен
  const side = aiOn ? "helper" : !cap && done ? "score" : null;
  const score = <AiScore fc={fc} comments={comments} model={model} mySide={mySide} />;
  const helper = <Helper done={done} aiTurn={aiTurn} kind={step?.kind} options={options} comments={comments} fc={fc} model={model} sel={sel} mySide={mySide} onPick={setSel} />;

  if (prep)
    return (
      <Frame>
        <BackStep onBack={() => setPrep(false)} />
        {top}
        {capRow}
        {confirm}
        <CaptainPrep setup={setup} setSetup={setSetup} model={model} onDone={() => setPrep(false)} />
      </Frame>
    );

  if (board) {
    const tabs = aiOn
      ? done
        ? [{ v: "tips" as const, l: "Итог" }, { v: "log" as const, l: "Разбор ходов" }]
        : [{ v: "pick" as const, l: "Чемпионы" }, { v: "tips" as const, l: "Совет ИИ" }, { v: "log" as const, l: `Разбор${comments.length ? ` · ${comments.length}` : ""}` }]
      : null;
    const cur = done && pane === "pick" ? "tips" : pane;
    return (
      <Frame className="nw-frame">
        {confirm}
        {top}
        {capRow}
        {settings}
        <MoveScore mark={mark} />
        {series.length > 0 && <FearlessPool series={series} model={model} />}
        <TeamStrip side="blue" st={st} model={model} me={mySide === "blue"} preview={step?.side === "blue" ? sel : null} lanes={myLanes} onLane={setLane} />
        <TeamStrip side="red" st={st} model={model} me={mySide === "red"} preview={step?.side === "red" ? sel : null} lanes={myLanes} onLane={setLane} />
        {tabs && <Seg label="Что показать" value={cur} onChange={setPane} options={tabs} />}
        {tabs && cur !== "pick" ? (
          <Helper only={cur} done={done} aiTurn={aiTurn} kind={step?.kind} options={options} comments={comments} fc={fc} model={model} sel={sel} mySide={mySide} onPick={setSel} />
        ) : done ? (
          score
        ) : (
          <section className="surface nw-pane">{grid}</section>
        )}
        {/* Место кнопки хода не пропадает, пока ходит ИИ, — экран не дёргается */}
        {action || (
          <div data-float="" className="surface flex h-[60px] shrink-0 items-center gap-3 rounded-xl px-4">
            <span className="nw-dots" aria-hidden="true"><i /><i /><i /></span>
            <span className="text-sm text-txt-2">
              {step ? <><b className={sideText(step.side)}>{SIDE_RU[step.side]}</b> {step.kind === "ban" ? "выбирают бан" : "выбирают пик"}</> : "Считаем…"}
            </span>
          </div>
        )}
      </Frame>
    );
  }

  return (
    <Frame>
      {confirm}
      {top}
      {settings}
      <MoveScore mark={mark} />
      {series.length > 0 && <FearlessPool series={series} model={model} />}
      {/* ПК: всё в один экран, страница не прокручивается — Синие | выбор | Красные | помощник */}
      <div
        className={cn(
          "hidden min-h-0 flex-1 gap-3 lg:grid",
          side ? "lg:grid-cols-[minmax(190px,0.9fr)_minmax(0,2.2fr)_minmax(190px,0.9fr)_minmax(270px,1.2fr)]" : "lg:grid-cols-[minmax(210px,1fr)_minmax(0,2.6fr)_minmax(210px,1fr)]",
        )}
      >
        <TeamColumn side="blue" st={st} model={model} me={mySide === "blue"} preview={step?.side === "blue" ? sel : null} lanes={myLanes} onLane={setLane} />
        <div className="surface flex min-h-0 min-w-0 flex-col gap-3 rounded-xl p-3">
          {grid}
          {action}
        </div>
        <TeamColumn side="red" st={st} model={model} me={mySide === "red"} preview={step?.side === "red" ? sel : null} mirror lanes={myLanes} onLane={setLane} />
        {side === "helper" ? helper : side === "score" ? score : null}
      </div>
      {/* Планшет и телефон: команды строками, ниже выбор */}
      <div className="flex flex-col gap-3 lg:hidden">
        {/* планшет боком: команды рядом — сетке чемпов больше места */}
        <div className="grid gap-3 md:grid-cols-2">
          <TeamStrip side="blue" st={st} model={model} me={mySide === "blue"} preview={step?.side === "blue" ? sel : null} lanes={myLanes} onLane={setLane} />
          <TeamStrip side="red" st={st} model={model} me={mySide === "red"} preview={step?.side === "red" ? sel : null} lanes={myLanes} onLane={setLane} />
        </div>
        <div className="surface flex min-w-0 flex-col gap-3 rounded-xl p-3">{grid}</div>
        {action && <div className="sticky bottom-3 z-10">{action}</div>}
        {side === "helper" ? helper : side === "score" ? score : null}
      </div>
    </Frame>
  );
}

// Против ИИ, драфт окончен: «Оценка ИИ» и «Разбор» (во время драфта разбора нет — это были бы подсказки)
function AiScore({ fc, comments, model, mySide }: { fc: ReturnType<typeof forecast> | null; comments: Comment[]; model: DraftModel; mySide: Side }) {
  const [tab, setTab] = useState<"sum" | "log">("sum");
  return (
    <div className="flex min-h-0 min-w-0 flex-col gap-2 lg:flex-1">
      <Seg label={L("Итог", "Result")} value={tab} onChange={setTab} options={[{ v: "sum", l: "Оценка ИИ" }, { v: "log", l: `Разбор${comments.length ? ` · ${comments.length}` : ""}` }]} />
      <section className="surface scroll-thin flex min-h-0 min-w-0 flex-col gap-2 rounded-xl p-3 lg:flex-1 lg:overflow-y-auto">
        {tab === "sum" ? (
          <>
            <h2 className="font-display text-base font-bold">Оценка ИИ</h2>
            {fc ? <ForecastView fc={fc} model={model} /> : <p className="text-sm text-txt-3">Считаем…</p>}
          </>
        ) : (
          <>
            <h2 className="font-display text-base font-bold">Разбор ходов</h2>
            <MoveReview comments={comments} model={model} mySide={mySide} />
          </>
        )}
      </section>
    </div>
  );
}

// Вся страница: без меню сайта, по центру, с отступами
function Frame({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("pb-safe mx-auto flex w-full max-w-[1600px] flex-col gap-3 px-3 py-3 sm:px-5 sm:py-4 lg:h-full lg:py-3", className)}>{children}</div>;
}

function ForecastBar({ blue }: { blue: number }) {
  const b = Math.round(blue); // вместе всегда 100% (было «49% и 52%»)
  return (
    <div className="flex items-center gap-2 text-xs font-bold tabular-nums">
      <span className="text-blue">{b}%</span>
      <div className="flex h-1.5 flex-1 overflow-hidden rounded-pill" aria-label="Перевес драфта">
        <span className="h-full bg-blue" style={{ width: `${blue}%` }} />
        <span className="h-full flex-1 bg-red" />
      </div>
      <span className="text-red">{100 - b}%</span>
    </div>
  );
}

// ── ПК: колонка команды ──
function TeamColumn({ side, st, model, me, preview, mirror, who, lanes, onLane }: { side: Side; st: DraftState; model: DraftModel; me: boolean; preview: string | null; mirror?: boolean; who?: string } & LaneProps) {
  const picks = picksOf(st, side);
  const bans = bansOf(st, side);
  const step = currentStep(st);
  const activePick = step?.side === side && step.kind === "pick" ? picks.length : -1;
  const activeBan = step?.side === side && step.kind === "ban" ? bans.length : -1;
  return (
    <section aria-label={SIDE_RU[side]} data-team={side} className="surface flex min-h-0 min-w-0 flex-col gap-2.5 rounded-xl p-3">
      <header className={cn("flex items-baseline gap-2", mirror && "flex-row-reverse")}>
        <span className={cn("font-display text-lg font-extrabold", sideText(side))}>{SIDE_RU[side]}</span>
        {/* who — ник игрока (лобби «игрок против игрока»); в драфте против ИИ — «ты» / «ИИ» */}
        <span className="min-w-0 truncate text-xs text-txt-3">{who ?? (me ? "ты" : "ИИ")}</span>
      </header>
      {me && onLane && picks.length > 0 && <p data-lane-hint="" className={cn("-mt-1 text-xs text-txt-3", mirror && "text-right")}>Линию своему чемпу выбери нажатием</p>}
      <Bans bans={bans} active={activeBan} preview={activeBan >= 0 ? preview : null} model={model} mirror={mirror} size={28} />
      <div className="flex min-h-0 flex-1 flex-col gap-2">
        {Array.from({ length: 5 }, (_, i) => {
          const h = picks[i] ?? (i === activePick ? preview : null);
          const isPrev = !picks[i] && i === activePick && !!preview;
          const key = h ? model.keyOf[h] : null;
          const canLane = me && !!onLane && !!picks[i];
          return (
            <LaneSlot
              key={i}
              hero={canLane ? picks[i] : null}
              lanes={lanes}
              onLane={onLane}
              model={model}
              mirror={mirror}
              wrap="flex min-h-0 max-h-16 flex-1"
              className={cn(
                "flex min-h-0 min-w-0 max-h-16 flex-1 items-center gap-3 rounded-lg px-2.5 text-left",
                mirror && "flex-row-reverse text-right",
                i === activePick ? cn("ring-2", side === "blue" ? "ring-blue/70 bg-blue/10" : "ring-red/70 bg-red/10") : "glass-inset",
              )}
            >
              {key ? (
                <span className={cn("shrink-0 overflow-hidden rounded-md", isPrev && "opacity-50")}>
                  <ChampionIcon id={champOf(key)?.id ?? key} size={44} />
                </span>
              ) : (
                <span className="grid size-11 shrink-0 place-items-center rounded-md border border-dashed border-line-strong text-xs text-txt-3">{i + 1}</span>
              )}
              <span className="min-w-0 flex-1">
                <span className={cn("flex items-center gap-1 text-sm font-bold", mirror && "flex-row-reverse", isPrev && "text-txt-3")}>
                  <span className="truncate">{key ? ruName(key) : i === activePick ? "выбирает…" : `Пик ${i + 1}`}</span>
                  {canLane && <ChevronDown className="size-4 shrink-0 text-txt-3" aria-hidden />}
                </span>
              </span>
            </LaneSlot>
          );
        })}
      </div>
    </section>
  );
}

type LaneProps = { lanes?: Record<string, { lane: Lane; pinned: boolean }>; onLane?: (hero: string, lane: Lane | null) => void };

// Свой взятый чемп — кнопка: нажал → окно «Линия» (5 линий + «Решает ИИ»). Меток линий у пиков нет (просьба Эржана 20.12).
// У чужих пиков и пустых слотов — обычный блок без кнопки.
function LaneSlot({ hero, lanes, onLane, model, mirror, wrap, className, children }: LaneProps & { hero: string | null; model: DraftModel; mirror?: boolean; wrap?: string; className?: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ left: number; top: number; up: boolean }>({ left: 0, top: 0, up: false });
  const ref = useRef<HTMLDivElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const place = () => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    const W = 240, H = 330;
    const up = r.bottom + H + 8 > window.innerHeight && r.top > H + 8; // снизу не влезает — открываем вверх
    const left = Math.min(Math.max(8, mirror ? r.right - W : r.left), window.innerWidth - W - 8);
    setPos({ left, top: up ? r.top - 6 : r.bottom + 6, up });
  };
  useEffect(() => {
    if (!open) return;
    const off = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && !pop.current?.contains(e.target as Node) && setOpen(false);
    const close = () => setOpen(false);
    document.addEventListener("pointerdown", off);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, true);
    return () => {
      document.removeEventListener("pointerdown", off);
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", close, true);
    };
  }, [open]);
  if (!hero || !onLane) return <div className={className}>{children}</div>;
  const cur = lanes?.[hero];
  // кто сейчас на какой линии (чтобы видеть, с кем поменяется местами)
  const who = (l: Lane) => Object.entries(lanes ?? {}).find(([h, v]) => h !== hero && v.lane === l)?.[0];
  return (
    <div ref={ref} className={cn("relative min-w-0", wrap)}>
      <button
        type="button"
        onClick={() => {
          if (!open) place();
          setOpen((v) => !v);
        }}
        aria-expanded={open} aria-haspopup="dialog" title="Выбрать линию" className={cn("press h-full w-full", className)}>
        {children}
      </button>
      {open &&
        createPortal(
        <div
          ref={pop}
          data-pop=""
          role="dialog"
          aria-label={`Линия: ${ruName(model.keyOf[hero])}`}
          style={{ left: pos.left, top: pos.top }}
          className={cn(
            "fixed z-[95] flex w-60 flex-col gap-1 rounded-xl border border-line-strong bg-[rgb(14_16_20/0.94)] p-2 text-txt shadow-pop backdrop-blur-xl",
            pos.up && "-translate-y-full",
          )}
        >
          <BackStep onBack={() => setOpen(false)} />
          <p className="px-1.5 pb-1 text-xs text-txt-3">
            Линия: <b className="text-txt">{ruName(model.keyOf[hero])}</b>
          </p>
          {LANES.map((l) => {
            const on = !!cur?.pinned && cur.lane === l;
            const there = who(l);
            return (
              <button
                key={l}
                type="button"
                onClick={() => {
                  onLane(hero, l);
                  setOpen(false);
                }}
                className={cn("press flex h-10 items-center gap-2 rounded-md px-2.5 text-left text-sm font-semibold", on ? "bg-txt text-txt-inv" : "glass-ctl")}
              >
                <RoleIcon role={LANE_ROLE[l]} className="size-4 shrink-0" />
                <span className="flex-1">{LANE_LABEL[l]}</span>
                {there && !on && (
                  <span className="flex items-center gap-1 text-xs font-normal opacity-70" title={`Поменяются местами: ${ruName(model.keyOf[there])}`}>
                    ⇄ <ChampionIcon id={champOf(model.keyOf[there])?.id ?? model.keyOf[there]} size={18} />
                  </span>
                )}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              onLane(hero, null);
              setOpen(false);
            }}
            className={cn("press mt-0.5 flex min-h-10 flex-col justify-center rounded-md px-2.5 py-1 text-left text-sm font-semibold", !cur?.pinned ? "bg-txt text-txt-inv" : "glass-ctl")}
          >
            Решает ИИ
            {cur && !cur.pinned && <span className="text-xs font-normal opacity-70">сейчас: {LANE_LABEL[cur.lane]}</span>}
          </button>
        </div>,
          document.body,
        )}
    </div>
  );
}

function Bans({ bans, active, preview, model, mirror, size }: { bans: (string | null)[]; active: number; preview: string | null; model: DraftModel; mirror?: boolean; size: number }) {
  return (
    <div className={cn("flex gap-1.5", mirror && "flex-row-reverse")} aria-label="Баны">
      {Array.from({ length: 5 }, (_, i) => {
        const h = bans[i] ?? (i === active ? preview : null);
        const key = h ? model.keyOf[h] : null;
        const skipped = i < bans.length && !bans[i];
        return (
          <span
            key={i}
            title={key ? `Бан: ${ruName(key)}` : skipped ? "Бан пропущен" : "Бан"}
            style={{ width: size, height: size }}
            className={cn(
              "relative grid shrink-0 place-items-center overflow-hidden rounded-md",
              i === active ? "ring-2 ring-txt" : key ? "" : "border border-dashed border-line-strong",
            )}
          >
            {key && <ChampionIcon id={champOf(key)?.id ?? key} size={size} className={cn("grayscale", i >= bans.length && "opacity-50")} />}
            {key && i < bans.length && <span className="absolute inset-0 bg-[linear-gradient(135deg,transparent_46%,rgb(var(--bad))_47%,rgb(var(--bad))_53%,transparent_54%)] opacity-80" />}
            {skipped && <X className="size-3.5 text-txt-3" />}
          </span>
        );
      })}
    </div>
  );
}

// ── планшет/телефон: команда одной карточкой: имя + баны, ниже 5 пиков квадратами ──
function TeamStrip({ side, st, model, me, preview, who, lanes, onLane }: { side: Side; st: DraftState; model: DraftModel; me: boolean; preview: string | null; who?: string } & LaneProps) {
  const picks = picksOf(st, side);
  const bans = bansOf(st, side);
  const step = currentStep(st);
  const activePick = step?.side === side && step.kind === "pick" ? picks.length : -1;
  const activeBan = step?.side === side && step.kind === "ban" ? bans.length : -1;
  return (
    <section aria-label={SIDE_RU[side]} data-team={side} data-strip="" className="surface flex flex-col gap-2 rounded-xl p-2.5">
      <div className="flex items-center gap-2">
        <span className={cn("font-display text-base font-extrabold", sideText(side))}>{SIDE_RU[side]}</span>
        {/* who — ник игрока (лобби «игрок против игрока»); в драфте против ИИ — «ты» / «ИИ» */}
        <span className="min-w-0 truncate text-xs text-txt-3">{who ?? (me ? "ты" : "ИИ")}</span>
        <span className="ml-auto">
          <Bans bans={bans} active={activeBan} preview={activeBan >= 0 ? preview : null} model={model} size={26} />
        </span>
      </div>
      {me && onLane && picks.length > 0 && <p className="-mt-0.5 text-xs text-txt-3">Линию своему чемпу выбери нажатием</p>}
      <div className="grid grid-cols-5 gap-1.5">
        {Array.from({ length: 5 }, (_, i) => {
          const h = picks[i] ?? (i === activePick ? preview : null);
          const isPrev = !picks[i] && i === activePick && !!preview;
          const key = h ? model.keyOf[h] : null;
          const canLane = me && !!onLane && !!picks[i];
          return (
            <LaneSlot key={i} hero={canLane ? picks[i] : null} lanes={lanes} onLane={onLane} model={model} className="flex min-w-0 flex-col items-center gap-1">
              <span
                className={cn(
                  "relative grid aspect-square w-full max-w-[64px] place-items-center overflow-hidden rounded-lg",
                  i === activePick ? cn("ring-2", side === "blue" ? "ring-blue/80" : "ring-red/80") : key ? "" : "glass-inset",
                )}
              >
                {key ? (
                  <ChampionIcon id={champOf(key)?.id ?? key} size={72} className={cn("!size-full", isPrev && "opacity-50")} />
                ) : (
                  <span className="text-xs text-txt-3">{i + 1}</span>
                )}
                {/* кружок со стрелкой, как на карточке чемпа, — «нажми, можно выбрать» (вместо строки-подсказки) */}
                {canLane && (
                  <span aria-hidden="true" className="nw-pickable">
                    <ChevronDown strokeWidth={2.75} />
                  </span>
                )}
              </span>
              <span data-name={key ? nameFit(ruName(key)) : ""} className={cn("w-full truncate text-center text-xs", key && !isPrev ? "text-txt-2" : "text-txt-3")}>{key ? shortName(ruName(key)) : i === activePick ? "выбирает" : ""}</span>
            </LaneSlot>
          );
        })}
      </div>
    </section>
  );
}

// ── выбор чемпиона: поиск + линия, сетка фиксированной высоты (фильтр не двигает блок) ──
function Picker({ st, model, locked, sel, best, onSelect, compact }: { st: DraftState; model: DraftModel; locked: boolean; sel: string | null; best: string | null; onSelect: (h: string) => void; compact?: boolean }) {
  const [searching, setSearching] = useState(false); // compact (телефон): поиск открывается лупой в ряду линий
  const [q, setQ] = useState("");
  const [lane, setLane] = useState<"all" | Lane>("Baron"); // по умолчанию выбран Топ
  const taken = useMemo(() => unavailable(st), [st]);
  const list = useMemo(() => {
    const n = normalizeSearch(q);
    return model.heroes
      .map((h) => ({ h, c: champOf(model.keyOf[h]) }))
      // ищешь по имени — линия не мешает (раньше «ари» при выбранном «Топ» ничего не находило)
      .filter(({ h, c }) => c && (!n || c.search.includes(n)) && (lane === "all" || n || model.lanes(h).includes(lane)))
      .sort((a, b) => byLoc(a.c, b.c));
  }, [model, q, lane]);
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-2">
      {compact ? (
        searching ? (
          <label className="glass-ctl flex h-11 shrink-0 items-center gap-2 rounded-md px-3">
            <Search className="size-4 shrink-0 text-txt-3" />
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Поиск: ари, ahri…" aria-label="Поиск чемпиона" className="h-full min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-txt-3" />
            <button
              type="button"
              aria-label="Закрыть поиск"
              onClick={() => {
                setQ("");
                setSearching(false);
              }}
              className="press -mr-1.5 grid size-9 place-items-center rounded-sm text-txt-2"
            >
              <X className="size-4" />
            </button>
          </label>
        ) : (
          <div role="group" data-tray="" aria-label="Поиск и линия (нажми линию ещё раз — снова все)" className="shrink-0">
            <button type="button" aria-label="Поиск чемпиона" onClick={() => setSearching(true)} className="press glass-ctl grid place-items-center text-txt-2">
              <Search className="size-[18px]" />
            </button>
            {LANES.map((l) => (
              <button
                key={l}
                type="button"
                aria-pressed={lane === l}
                title={LANE_LABEL[l]}
                aria-label={LANE_LABEL[l]}
                onClick={() => setLane(lane === l ? "all" : l)}
                className={cn("press grid place-items-center", lane === l ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}
              >
                <RoleIcon role={LANE_ROLE[l]} className="size-[18px]" />
              </button>
            ))}
          </div>
        )
      ) : (
      <div className="flex flex-wrap items-center gap-2">
        <label className="glass-ctl flex h-10 min-w-0 basis-full items-center gap-2 rounded-md px-3 sm:basis-auto sm:flex-1">
          <Search className="size-4 shrink-0 text-txt-3" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Поиск: ари, ahri…" aria-label="Поиск чемпиона" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-txt-3" />
          {q && (
            <button type="button" aria-label="Очистить" onClick={() => setQ("")} className="text-txt-3">
              <X className="size-4" />
            </button>
          )}
        </label>
        <div className="grid w-full grid-cols-5 gap-1 sm:w-auto" role="group" data-tray="" aria-label="Линия (нажми ещё раз — снова все)">
          {/* кнопки «Все» нет: нажал роль — фильтр, нажал её же ещё раз — снова все чемпионы */}
          {LANES.map((l) => (
            <button
              key={l}
              type="button"
              aria-pressed={lane === l}
              title={LANE_LABEL[l]}
              onClick={() => setLane(lane === l ? "all" : l)}
              className={cn("press grid h-10 min-w-0 place-items-center rounded-md px-2 text-xs font-semibold sm:min-w-10", lane === l ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}
            >
              <RoleIcon role={LANE_ROLE[l]} className="size-4" />
            </button>
          ))}
        </div>
      </div>
      )}
      <div data-champ-list="" className="scroll-thin h-[44vh] min-h-[260px] overflow-y-auto pr-1 lg:h-auto lg:min-h-0 lg:flex-1">
        <div data-champ-grid="win" className="grid grid-cols-[repeat(auto-fill,minmax(58px,1fr))] gap-1.5 sm:grid-cols-[repeat(auto-fill,minmax(66px,1fr))]">
          {list.map(({ h, c }) => (
            <Cell key={h} h={h} id={c!.id} ru={loc(c)} off={taken.has(h)} on={sel === h} star={best === h} locked={locked} onSelect={onSelect} />
          ))}
        </div>
      </div>
    </div>
  );
}

const Cell = memo(function Cell({ h, id, ru, off, on, star, locked, onSelect }: { h: string; id: string; ru: string; off: boolean; on: boolean; star: boolean; locked: boolean; onSelect: (h: string) => void }) {
  return (
    <button
      type="button"
      title={star ? `${ru} — совет ИИ` : ru}
      disabled={off || locked}
      onClick={() => onSelect(h)}
      className={cn("press relative flex min-w-0 flex-col items-center gap-1 rounded-md p-1 disabled:cursor-default", on ? "bg-txt" : "", off && "opacity-25")}
    >
      <span data-zoom="" className="block w-full overflow-hidden rounded-md">
        <ChampionIcon id={id} size={56} className={cn("!size-full aspect-square", off && "grayscale")} />
      </span>
      <span data-name={nameFit(ru)} className={cn("w-full truncate text-center text-xs sm:text-xs", on ? "font-semibold text-txt-inv" : "text-txt-2")}>{ru}</span>
      {star && !off && <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-gold ring-2 ring-black/40" aria-label="совет ИИ" />}
    </button>
  );
});

// ── кнопка хода: выбранный чемпион + «Забанить / Взять» ──
function ActionBar({ kind, side, sel, opt, model, onLock, onSkip }: { kind: "ban" | "pick"; side: Side; sel: string | null; opt?: Option; model: DraftModel; onLock: () => void; onSkip: () => void }) {
  const key = sel ? model.keyOf[sel] : null;
  return (
    <div data-float="" className="surface flex items-center gap-2.5 rounded-xl p-2 shadow-pop">
      {key ? (
        <ChampionIcon id={champOf(key)?.id ?? key} size={40} />
      ) : (
        <span data-empty="" className="grid size-10 shrink-0 place-items-center rounded-md border border-dashed border-line-strong text-xs text-txt-3">?</span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-bold">{key ? ruName(key) : kind === "ban" ? "Кого банишь?" : "Кого берёшь?"}</span>
        <span className="block truncate text-xs text-txt-3">
          {opt ? (
            <>
              оценка ИИ <b className={opt.score >= 0 ? "text-good" : "text-bad"}>{fmt(opt.score)}</b>
            </>
          ) : (
            <>
              <span className={sideText(side)}>{SIDE_RU[side]}</span> · <span className="sm:hidden">выбери</span><span className="hidden sm:inline">выбери в сетке</span>
            </>
          )}
        </span>
      </span>
      {kind === "ban" && (
        <button type="button" onClick={onSkip} className="press glass-ctl h-11 shrink-0 rounded-md px-3 text-sm font-semibold text-txt-2">
          Без бана
        </button>
      )}
      <button type="button" disabled={!sel} onClick={onLock} className="press h-11 shrink-0 rounded-md bg-txt px-4 text-sm font-bold text-txt-inv disabled:opacity-40">
        {kind === "ban" ? "Забанить" : "Взять"}
      </button>
    </div>
  );
}

// ── ИИ-помощник: подсказки · разбор · итог (на ПК — рядом, на телефоне — вкладками) ──
function Helper({
  done,
  aiTurn,
  kind,
  options,
  comments,
  fc,
  model,
  sel,
  mySide,
  onPick,
  only,
}: {
  /** телефон: показать только эту вкладку — переключатель стоит выше, общий с «Чемпионами» */
  only?: "tips" | "log";
  done: boolean;
  aiTurn: boolean;
  kind?: "ban" | "pick";
  options: Option[];
  comments: Comment[];
  fc: ReturnType<typeof forecast> | null;
  model: DraftModel;
  sel: string | null;
  mySide: Side;
  onPick: (h: string) => void;
}) {
  const [tab, setTab] = useState<"tips" | "log">("tips");
  const tips = (
    <section className="surface flex min-h-0 min-w-0 flex-col gap-2 rounded-xl p-3 scroll-thin lg:flex-1 lg:overflow-y-auto">
      <h2 className="font-display text-base font-bold">{done ? "Итог драфта" : aiTurn ? "Ходит ИИ…" : kind === "ban" ? "Кого банить — совет ИИ" : "Кого брать — совет ИИ"}</h2>
      {done ? (
        fc && <ForecastView fc={fc} model={model} />
      ) : aiTurn ? (
        <p className="text-sm text-txt-3">Соперник выбирает — его ход появится в разборе.</p>
      ) : (
        <>
          <p className="text-xs text-txt-3">Оценка по составу: связки, вход в бой, контроль, урон, флекс, контрпики. Нажми — выберется.</p>
          <div className="scroll-thin grid min-h-0 auto-rows-max content-start gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-1">
            {options.slice(0, 6).map((o, i) => (
              <OptionRow key={o.hero} o={o} model={model} best={i === 0} active={sel === o.hero} ban={kind === "ban"} onPick={() => onPick(o.hero)} />
            ))}
          </div>
        </>
      )}
    </section>
  );
  const log = (
    <section className="surface flex min-h-0 min-w-0 flex-col gap-2 rounded-xl p-3 lg:flex-1">
      <h2 className="font-display text-base font-bold">Разбор ходов</h2>
      <MoveReview comments={comments} model={model} mySide={mySide} empty="ИИ комментирует каждый ход — и твой, и соперника. Пока ходов нет." />
    </section>
  );
  if (only) return <div className="nw-helper scroll-thin">{only === "tips" ? tips : log}</div>;
  // Везде вкладками; на ПК — колонкой справа на всю высоту, длинное прокручивается внутри
  return (
    <div className="flex min-h-0 min-w-0 flex-col gap-2">
      <Seg label="Помощник" value={tab} onChange={setTab} options={[{ v: "tips", l: done ? "Итог" : "Совет ИИ" }, { v: "log", l: `Разбор${comments.length ? ` · ${comments.length}` : ""}` }]} />
      {tab === "tips" ? tips : log}
      <a href={LIQUIPEDIA} target="_blank" rel="noopener noreferrer" className="flex shrink-0 items-center gap-1 self-end px-1 text-xs text-txt-3 hover:text-txt-2">
        Турнирные данные: Liquipedia <ExternalLink className="size-3" />
      </a>
    </div>
  );
}

function OptionRow({ o, model, best, active, ban, onPick }: { o: Option; model: DraftModel; best: boolean; active: boolean; ban?: boolean; onPick: () => void }) {
  const key = model.keyOf[o.hero];
  const why = o.parts
    .slice()
    .sort((a, b) => Math.abs(b.value) - Math.abs(a.value))
    .slice(0, 3);
  const flex = o.flex.length >= 2 ? o.flex : [];
  return (
    <button type="button" onClick={onPick} className={cn("press flex w-full min-w-0 items-start gap-2.5 rounded-lg p-2 text-left", active ? "bg-txt text-txt-inv" : "glass-inset")}>
      <ChampionIcon id={champOf(key)?.id ?? key} size={40} />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-1.5">
          <span className="text-sm font-bold">{ruName(key)}</span>
          {best && <span className="size-2 shrink-0 rounded-full bg-gold" aria-label="лучший" />}
          {flex.length > 0 && (
            <span className={cn("flex items-center gap-0.5", active ? "" : "text-txt-3")} title={flex.map((l) => LANE_LABEL[l]).join(" / ")}>
              {flex.map((l) => (
                <RoleIcon key={l} role={LANE_ROLE[l]} className="size-3.5 shrink-0" />
              ))}
              <span className="ml-0.5 text-xs font-semibold">флекс</span>
            </span>
          )}
        </span>
        <span className="mt-1 flex flex-col gap-1">
          {why.map((w) => (
            <Reason key={w.label} value={w.value} label={w.label} dropThem={ban} active={active} />
          ))}
        </span>
        {o.note && <span className={cn("mt-0.5 block text-xs leading-snug", active ? "opacity-80" : "text-bad")}>{o.note}</span>}
      </span>
      <span className={cn("shrink-0 font-display text-base font-bold tabular-nums", active ? "" : o.score >= 0 ? "text-good" : "text-bad")}>{fmt(o.score)}</span>
    </button>
  );
}

// Одна причина совета ИИ — читаемо: цветная метка «за»/«против» вместо «+2.0 ·», тема жирным, дальше пояснение.
// Число — во всплывающей подсказке. В банах «У них:» не пишем — бан и так про соперника.
function Reason({ value, label, dropThem, active }: { value: number; label: string; dropThem?: boolean; active?: boolean }) {
  let text = dropThem ? label.replace(/^У них:\s*/, "") : label;
  let topic = "";
  const m = /^([^:\d]{2,24}):\s+(.+)$/.exec(text);
  if (m) {
    topic = m[1];
    text = m[2];
  }
  const up = value >= 0;
  return (
    <span title={`${fmt(value)} к оценке`} className={cn("flex items-start gap-1.5 text-[13px] leading-snug", active ? "" : "text-txt")}>
      <span
        aria-label={up ? "за" : "против"}
        className={cn(
          "nw-sign mt-[3px] grid size-3.5 shrink-0 place-items-center rounded-full text-[10px] font-black leading-none",
          active ? "bg-txt-inv/15" : up ? "bg-good/20 text-good" : "bg-bad/20 text-bad",
        )}
      >
        {up ? "+" : "−"}
      </span>
      <span className="min-w-0">
        {topic && <b className="font-semibold">{topic} — </b>}
        <span className={active ? "opacity-80" : "text-txt-2"}>{text}</span>
      </span>
    </span>
  );
}

// Строка разбора: оценка хода 0–100 (то же число, что всплывает после хода) + почему. Нажал — подробно:
// все причины и сколько потеряно до лучшего варианта.
function CommentRow({ c, model, mine }: { c: Comment; model: DraftModel; mine: boolean }) {
  const [open, setOpen] = useState(false);
  const key = c.hero ? model.keyOf[c.hero] : null;
  const better = c.better ? model.keyOf[c.better.hero] : null;
  const body = (
    <>
      {key ? (
        <ChampionIcon id={champOf(key)?.id ?? key} size={36} className={c.kind === "ban" ? "grayscale" : undefined} />
      ) : (
        <span className="size-9 shrink-0 rounded-md border border-dashed border-line-strong" />
      )}
      <div className="min-w-0 flex-1 text-xs">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <span className={cn("text-sm font-bold", sideText(c.side))}>{c.text}</span>
          <span className={c.verdict === "weak" ? "text-bad" : c.verdict === "best" ? "text-good" : "text-txt-3"}>
            {VERDICT[c.verdict]}
            {mine ? "" : " · соперник"}
          </span>
        </div>
        <div className="mt-1 flex flex-col gap-1">
          {(open ? c.why : c.why.slice(0, 3)).map((w) => (
            <Reason key={w.label} value={w.value} label={w.label} dropThem={c.kind === "ban"} />
          ))}
        </div>
        {c.kind === "pick" && c.win && <div className="mt-1 leading-snug text-txt">Как играть: {c.win}</div>}
        {better && c.better && (
          <div className="text-txt-3">
            Лучше было: {ruName(better)} ({fmt(c.better.gain)})
          </div>
        )}
        {open && (
          <div className="mt-1 leading-snug text-txt-2">
            {c.loss <= 0 || !c.top
              ? L(`Оценка ${c.score}: лучший вариант по нашим данным.`, `Score ${c.score}: the best option by our data.`)
              : L(
                  `Оценка ${c.score}: лучшим был ${ruName(model.keyOf[c.top])} (= 100); этот ход слабее на ${c.loss.toFixed(1)} очк. силы состава.`,
                  `Score ${c.score}: the best was ${ruName(model.keyOf[c.top])} (= 100); this move is ${c.loss.toFixed(1)} draft-strength points behind.`,
                )}
          </div>
        )}
      </div>
      <span className={cn("shrink-0 self-start font-display text-xl font-extrabold tabular-nums", tierText(c.score))} aria-label={L(`Оценка хода: ${c.score} из 100`, `Move score: ${c.score} of 100`)}>
        {c.score}
      </span>
    </>
  );
  return (
    <li className="glass-inset rounded-lg">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="press flex w-full gap-2.5 rounded-lg p-2 text-left">
        {body}
      </button>
    </li>
  );
}

// Разбор ходов: точность сторон за драфт (среднее оценок, как в шахматах) — нажал на сторону, остались её ходы.
function MoveReview({ comments, model, mySide, empty }: { comments: Comment[]; model: DraftModel; mySide: Side | null; empty?: string }) {
  const [only, setOnly] = useState<Side | null>(null);
  if (comments.length === 0) return <p className="text-sm text-txt-3">{empty}</p>;
  const list = only ? comments.filter((c) => c.side === only) : comments;
  return (
    <div className="flex min-h-0 flex-col gap-2">
      <div className="grid grid-cols-2 gap-1.5" role="group" aria-label={L("Точность за драфт", "Draft accuracy")}>
        {(["blue", "red"] as const).map((s) => {
          const a = accuracy(comments, s);
          return (
            <button
              key={s}
              type="button"
              aria-pressed={only === s}
              disabled={a == null}
              onClick={() => setOnly(only === s ? null : s)}
              title={L("Точность: среднее оценок ходов стороны. Нажми — только её ходы", "Accuracy: average move score of the side. Tap to show only its moves")}
              className={cn("press flex items-baseline justify-between gap-2 rounded-lg px-2.5 py-1.5", only === s ? "bg-txt text-txt-inv" : "glass-inset")}
            >
              <span className={cn("text-sm font-bold", only === s ? "" : sideText(s))}>{SIDE_RU[s]}</span>
              <span className={cn("font-display text-xl font-extrabold tabular-nums", only === s || a == null ? "" : tierText(a))}>{a ?? "—"}</span>
            </button>
          );
        })}
      </div>
      <ol className="scroll-thin grid max-h-[420px] min-h-0 content-start gap-1.5 overflow-y-auto pr-1 lg:max-h-none">
        {list.map((c) => (
          <CommentRow key={c.step} c={c} model={model} mine={c.side === mySide} />
        ))}
      </ol>
    </div>
  );
}

function ForecastView({ fc, model }: { fc: ReturnType<typeof forecast>; model: DraftModel }) {
  const nm = (h: string | null) => (h ? ruName(model.keyOf[h]) : "—");
  return (
    <div className="flex flex-col gap-2">
      <ForecastBar blue={fc.blue} />
      <p className="text-xs text-txt-3">Перевес драфта, не прогноз матча.</p>
      <ul className="grid gap-1 text-sm">
        {fc.lanes.map((l) => (
          <li key={l.lane} className="glass-inset grid grid-cols-[auto_minmax(0,1fr)_auto_minmax(0,1fr)_auto] items-center gap-2 rounded-md px-2 py-1.5">
            <RoleIcon role={LANE_ROLE[l.lane]} className="size-4 text-txt-3" />
            <span data-full="" className="truncate text-blue">{nm(l.blue)}</span>
            <span className="text-xs text-txt-3">vs</span>
            <span data-full="" className="truncate text-red">{nm(l.red)}</span>
            <span className={cn("tabular-nums text-xs font-bold", l.value > 0 ? "text-blue" : l.value < 0 ? "text-red" : "text-txt-3")}>{fmt(l.value)}</span>
          </li>
        ))}
      </ul>
      {(["blue", "red"] as const).map((side) => {
        const t = fc.teams[side];
        return (
          <section key={side} className="glass-inset flex flex-col gap-1.5 rounded-lg p-2.5 text-xs">
            <h3 className={cn("font-display text-sm font-bold", sideText(side))}>{SIDE_RU[side]}</h3>
            <p className="leading-snug">
              <span className="text-txt-3">План: </span>
              {t.plan ?? <span className="text-txt-3">чёткого плана нет</span>}
            </p>
            {t.links.length > 0 && (
              <div className="flex flex-col gap-0.5">
                <span className="text-txt-3">Связки</span>
                {t.links.map((l) => (
                  <p key={l} className="leading-snug text-txt-2">
                    · {l}
                  </p>
                ))}
              </div>
            )}
            {t.holes.length > 0 && (
              <div className="flex flex-col gap-0.5">
                <span className="text-txt-3">Слабые места</span>
                {t.holes.map((h) => (
                  <p key={h} className="leading-snug text-bad">
                    · {h}
                  </p>
                ))}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}

// Фирлес: чемпионы, сыгранные на прошлых картах серии — маленькими иконками, по картам
function FearlessPool({ series, model }: { series: PlayedMap[]; model: DraftModel }) {
  const icon = (h: string, side: Side) => {
    const key = model.keyOf[h];
    return (
      <span key={side + h} title={`${ruName(key)} — сыгран, недоступен`} className={cn("shrink-0 overflow-hidden rounded-[5px] ring-1", side === "blue" ? "ring-blue/60" : "ring-red/60")}>
        <ChampionIcon id={champOf(key)?.id ?? key} size={22} className="grayscale-[40%]" />
      </span>
    );
  };
  return (
    <section aria-label="Фирлес: уже сыграны" className="surface flex shrink-0 flex-wrap items-center gap-x-2 gap-y-1.5 rounded-xl px-3 py-2">
      <span className="text-xs font-semibold text-txt-3">Сыграны · недоступны:</span>
      {series.map((m, i) => (
        <span key={i} className="glass-inset flex items-center gap-1 rounded-md px-1.5 py-1">
          <span className="w-4 text-center text-xs font-bold text-txt-3">{i + 1}</span>
          {m.blue.map((h) => icon(h, "blue"))}
          <span className="mx-0.5 h-4 w-px bg-line" />
          {m.red.map((h) => icon(h, "red"))}
        </span>
      ))}
    </section>
  );
}

// ══════════ Подготовка капитана ══════════
// Пулы своих игроков (и соперника, если разведал) + свой тир-лист компета. Пустое — ИИ работает по всем чемпионам.
const TIERS = ["S+", "S", "A", "B", "C", "D"] as const;
type Tier = (typeof TIERS)[number];
const TIER_CLS: Record<Tier, string> = { "S+": "text-[#ff7a59]", S: "text-gold", A: "text-good", B: "text-blue", C: "text-txt-2", D: "text-txt-3" };
// Два уровня игрока одной шкалой S / A+ / A / B (поля macro / micro в Player; level / mech пишем рядом для старой логики):
//  • Макро (понимание игры) → level: S=5, A+=4, A=3, B=2;
//  • Микро (механика, руки) → mech: S и A+ = 3, A = 2, B = 1.
const GRADES: Grade[] = ["S", "A+", "A", "B"];
const GRADE_CLS: Record<Grade, string> = { S: "text-gold", "A+": "text-good", A: "text-blue", B: "text-txt-2" };
/** Личный тир-лист игрока = его пул. Старые сохранения (pool/comfort) читаем как S для любимых и A для остальных. */
const gradesOf = (p: Player): Record<string, Grade> =>
  p.grades ?? Object.fromEntries((p.pool ?? []).map((h) => [h, p.comfort?.includes(h) ? "S" : "A"] as const));
/** Пишем только grades (ИИ берёт пул из них); старые pool/comfort обнуляем, чтобы не мешали. */
const withGrades = (g: Record<string, Grade>): Partial<Player> => ({ grades: g, pool: null, comfort: [] });
const MACRO_LEVEL: Record<Grade, number> = { S: 5, "A+": 4, A: 3, B: 2 };
const MICRO_MECH: Record<Grade, 1 | 2 | 3> = { S: 3, "A+": 3, A: 2, B: 1 };
const macroOf = (p: Player): Grade => p.macro ?? (p.level >= 5 ? "S" : p.level >= 4 ? "A+" : p.level >= 3 ? "A" : "B");
const microOf = (p: Player): Grade => p.micro ?? (p.mech === 3 ? "A+" : p.mech === 1 ? "B" : "A");
const GRADE_OPTS = GRADES.map((g) => ({ v: g, l: g }));
const newTeam = (): Player[] => LANES.map((lane, i) => ({ nick: `Игрок ${i + 1}`, lane, pool: null, comfort: [], level: 3, mech: 2, macro: "A", micro: "A", grades: {} }));

function CaptainPrep({ setup, setSetup, model, onDone }: { setup: CaptainSetup; setSetup: (s: CaptainSetup | ((s: CaptainSetup) => CaptainSetup)) => void; model: DraftModel; onDone: () => void }) {
  const [tab, setTab] = useState<"mine" | "enemy" | "tiers">("mine");
  return (
    <section className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="surface flex shrink-0 flex-wrap items-center gap-2 rounded-xl p-2">
        <h2 className="flex-1 px-1 font-display text-base font-bold sm:flex-none">Подготовка капитана</h2>
        <div className="order-last min-w-0 basis-full sm:order-none sm:min-w-[16rem] sm:flex-1 sm:basis-auto">
          <Seg
            label="Раздел подготовки"
            value={tab}
            onChange={setTab}
            options={[
              { v: "mine", l: <>Мои пулы{setup.mine ? <Check className="ml-1 size-3.5" /> : null}</> },
              { v: "enemy", l: <>Пулы соперника{setup.enemy ? <Check className="ml-1 size-3.5" /> : null}</> },
              { v: "tiers", l: "Тир-лист" },
            ]}
          />
        </div>
        <button type="button" onClick={onDone} className="press h-10 shrink-0 rounded-md bg-txt px-4 text-sm font-bold text-txt-inv">
          Готово
        </button>
      </div>
      {tab === "tiers" ? (
        <TierEditor setup={setup} setSetup={setSetup} model={model} />
      ) : (
        <TeamPools
          key={tab}
          enemy={tab === "enemy"}
          team={tab === "enemy" ? setup.enemy : setup.mine}
          model={model}
          onChange={(t) => setSetup((s) => ({ ...s, [tab]: t }))}
        />
      )}
    </section>
  );
}

function TeamPools({ enemy, team, model, onChange }: { enemy: boolean; team: Player[] | null; model: DraftModel; onChange: (t: Player[] | null) => void }) {
  const [edit, setEdit] = useState<number | null>(null); // чей пул открыт (тир-лист игрока)
  if (!team)
    return (
      <div className="surface flex flex-col items-center gap-3 rounded-xl p-6 text-center">
        <p className="max-w-md text-sm text-txt-2">
          {enemy
            ? "Пулы соперника неизвестны — ИИ считает, что он может взять кого угодно. Разведал соперника? Добавь его игроков: ИИ за соперника будет брать только из их пулов, а твои баны — бить в них."
            : "Пулы не заданы — ИИ советует любого чемпиона на любую линию. Добавь своих игроков: каждому свой пул, ИИ будет советовать из них."}
        </p>
        <button type="button" onClick={() => onChange(newTeam())} className="press flex h-11 items-center gap-1.5 rounded-md bg-txt px-4 text-sm font-bold text-txt-inv">
          <Plus className="size-4" /> {enemy ? "Добавить игроков соперника" : "Добавить своих игроков"}
        </button>
      </div>
    );
  const upd = (i: number, p: Partial<Player>) => onChange(team.map((x, j) => (j === i ? { ...x, ...p } : x)));
  // Линия: если занята другим игроком — меняются местами
  const setLane = (i: number, lane: Lane) => onChange(team.map((x, j) => (j === i ? { ...x, lane } : x.lane === lane ? { ...x, lane: team[i].lane } : x)));
  const open = edit != null ? team[edit] : null;
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <div className="scroll-thin grid min-h-0 flex-1 content-start gap-2 overflow-y-auto sm:grid-cols-2 lg:grid-cols-5 lg:overflow-y-auto">
        {team.map((p, i) => (
          <article key={i} className="surface flex min-w-0 flex-col gap-2 rounded-xl p-3">
            <input
              value={p.nick}
              onChange={(e) => upd(i, { nick: e.target.value.slice(0, 24) })}
              aria-label="Ник игрока"
              className="glass-ctl h-10 w-full min-w-0 rounded-md px-3 text-sm font-bold outline-none"
            />
            <div role="radiogroup" aria-label="Линия" data-tray="" className="grid grid-cols-5 gap-1">
              {LANES.map((l) => (
                <button
                  key={l}
                  type="button"
                  role="radio"
                  aria-checked={p.lane === l}
                  title={LANE_LABEL[l]}
                  onClick={() => setLane(i, l)}
                  className={cn("press grid h-9 min-w-0 place-items-center rounded-md", p.lane === l ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}
                >
                  <RoleIcon role={LANE_ROLE[l]} className="size-4" />
                </button>
              ))}
            </div>
            <div className="grid gap-1">
              <span className="text-xs text-txt-3">Макро — понимание игры</span>
              <Seg label="Макро" value={macroOf(p)} onChange={(v) => upd(i, { level: MACRO_LEVEL[v], macro: v })} options={GRADE_OPTS} />
            </div>
            <div className="grid gap-1">
              <span className="text-xs text-txt-3">Микро — механика, руки</span>
              <Seg label="Микро" value={microOf(p)} onChange={(v) => upd(i, { mech: MICRO_MECH[v], micro: v })} options={GRADE_OPTS} />
            </div>
            {/* Пул = личный тир-лист игрока. Кнопка открывает обычный тир-лист в режиме «пул игрока» */}
            <button type="button" onClick={() => setEdit(i)} className="press glass-inset flex min-h-[4.5rem] flex-col gap-1.5 rounded-md p-2 text-left">
              <span className="flex items-center justify-between gap-2 text-xs text-txt-3">
                <span className="truncate">Пул — тир-лист игрока{Object.keys(gradesOf(p)).length ? ` · ${Object.keys(gradesOf(p)).length}` : ""}</span>
                <span className="shrink-0 rounded-[5px] bg-txt px-1.5 py-0.5 text-xs font-bold text-txt-inv">Открыть</span>
              </span>
              {Object.keys(gradesOf(p)).length ? (
                <span className="flex flex-col gap-0.5">
                  {GRADES.map((g) => {
                    const hs = Object.entries(gradesOf(p)).filter(([, v]) => v === g).map(([h]) => h);
                    return hs.length ? (
                      <span key={g} className="flex items-center gap-1">
                        <span className={cn("w-5 shrink-0 text-center text-xs font-extrabold", GRADE_CLS[g])}>{g}</span>
                        <span className="flex min-w-0 flex-wrap gap-0.5">
                          {hs.map((h) => (
                            <PoolIcon key={h} h={h} model={model} size={22} />
                          ))}
                        </span>
                      </span>
                    ) : null;
                  })}
                </span>
              ) : (
                <span className="text-xs text-txt-3">любой чемпион — нажми, чтобы задать</span>
              )}
            </button>
          </article>
        ))}
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <p className="min-w-0 flex-1 text-xs text-txt-3">Буквы в пуле — насколько игрок силён на чемпе (S — любимый, комфорт). Микро B — сложных чемпионов ИИ не даст; макро выше — ИИ больше доверяет комфорту игрока. Сохраняется в этом браузере.</p>
        <button type="button" onClick={() => onChange(null)} className="press glass-ctl flex h-9 items-center gap-1.5 rounded-md px-3 text-xs font-semibold text-txt-2">
          <Trash2 className="size-3.5" /> Убрать пулы
        </button>
      </div>
      {open && edit != null && <PoolTierList player={open} model={model} onChange={(g) => upd(edit, withGrades(g))} onClose={() => setEdit(null)} />}
    </div>
  );
}

function PoolIcon({ h, model, comfort, size }: { h: string; model: DraftModel; comfort?: boolean; size: number }) {
  const key = model.keyOf[h];
  return (
    <span className="relative shrink-0" title={ruName(key) + (comfort ? " — любимый" : "")}>
      <span className="block overflow-hidden rounded-[5px]">
        <ChampionIcon id={champOf(key)?.id ?? key} size={size} />
      </span>
      {comfort && <Star className="absolute -right-1 -top-1 size-3.5 fill-gold text-gold drop-shadow" />}
    </span>
  );
}

// Окно выбора чемпионов: иконки + поиск + линия, много штук сразу
function ChampSheet({
  title,
  hint,
  model,
  lane: lane0,
  picked,
  badge,
  onToggle,
  onClose,
}: {
  title: string;
  hint: string;
  model: DraftModel;
  lane?: Lane;
  picked: string[];
  /** уже стоит в другом ряду — буква в углу */
  badge?: Record<string, string>;
  onToggle: (h: string) => void;
  onClose: () => void;
}) {
  const [q, setQ] = useState("");
  const [lane, setLane] = useState<"all" | Lane>(lane0 ?? "all");
  const list = useMemo(() => {
    const n = normalizeSearch(q);
    return model.heroes
      .map((h) => ({ h, c: champOf(model.keyOf[h]) }))
      .filter(({ h, c }) => c && (!n || c.search.includes(n)) && (lane === "all" || model.lanes(h).includes(lane)))
      .sort((a, b) => byLoc(a.c, b.c));
  }, [model, q, lane]);
  // окно в body — внутри карточки со стеклом «на весь экран» сжимается до размера карточки
  return inBody(
    <div data-scrim="" className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-3" onClick={onClose} role="presentation">
      <div data-sheet="tall" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()} className="surface flex h-[min(86dvh,760px)] w-full max-w-3xl flex-col gap-2.5 rounded-xl p-3 shadow-pop sm:p-4">
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-display text-base font-bold">{title}</h3>
            <p className="truncate text-xs text-txt-3">{hint}</p>
          </div>
          <span className="shrink-0 text-xs text-txt-3">выбрано {picked.length}</span>
          <button type="button" onClick={onClose} className="press h-10 shrink-0 rounded-md bg-txt px-4 text-sm font-bold text-txt-inv">
            Готово
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="glass-ctl flex h-10 min-w-0 basis-full items-center gap-2 rounded-md px-3 sm:basis-auto sm:flex-1">
            <Search className="size-4 shrink-0 text-txt-3" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Поиск: ари, ahri…" aria-label="Поиск чемпиона" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-txt-3" />
          </label>
          <div className="grid w-full grid-cols-5 gap-1 sm:w-auto" role="group" data-tray="" aria-label="Линия (нажми ещё раз — снова все)">
            {LANES.map((l) => (
              <button
                key={l}
                type="button"
                aria-pressed={lane === l}
                title={LANE_LABEL[l]}
                onClick={() => setLane(lane === l ? "all" : l)}
                className={cn("press grid h-10 min-w-0 place-items-center rounded-md px-2 sm:min-w-10", lane === l ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}
              >
                <RoleIcon role={LANE_ROLE[l]} className="size-4" />
              </button>
            ))}
          </div>
        </div>
        <div className="scroll-thin min-h-0 flex-1 overflow-y-auto pr-1">
          <div data-champ-grid="win" className="grid grid-cols-[repeat(auto-fill,minmax(64px,1fr))] gap-1.5">
            {list.map(({ h, c }) => {
              const on = picked.includes(h);
              const other = !on && badge?.[h];
              return (
                <div key={h} className={cn("relative flex min-w-0 flex-col items-center gap-1 rounded-md p-1", on && "bg-txt")}>
                  <button type="button" onClick={() => onToggle(h)} aria-pressed={on} title={loc(c)} className="press flex w-full min-w-0 flex-col items-center gap-1">
                    <span className="block w-full overflow-hidden rounded-md">
                      <ChampionIcon id={c!.id} size={56} className={cn("!size-full aspect-square", !on && picked.length > 0 && "opacity-70")} />
                    </span>
                    <span data-name={nameFit(loc(c))} className={cn("w-full truncate text-center text-xs", on ? "font-semibold text-txt-inv" : "text-txt-2")}>{loc(c)}</span>
                  </button>
                  {other && (
                    <span className="pointer-events-none absolute right-0.5 top-0.5 rounded-[5px] bg-black/70 px-1 text-xs font-extrabold text-txt">{other}</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>,
  );
}

// Тир-лист капитана: по линиям или «Все линии» (any). Тумблер — чей тир-лист слушает ИИ.
function TierEditor({ setup, setSetup, model }: { setup: CaptainSetup; setSetup: (s: CaptainSetup | ((s: CaptainSetup) => CaptainSetup)) => void; model: DraftModel }) {
  const [lane, setLane] = useState<Lane | "any">("any");
  const [adding, setAdding] = useState<Tier | null>(null);
  const tiers: CaptainTiers = setup.tiers ?? {};
  const cur = tiers[lane] ?? {};
  const rows = TIERS.map((t) => ({ t, heroes: Object.keys(cur).filter((h) => cur[h] === t) }));
  const write = (next: Record<string, Tier>) => setSetup((s) => ({ ...s, tiers: { ...(s.tiers ?? {}), [lane]: next } }));
  const toggle = (h: string, t: Tier) => {
    const next = { ...cur } as Record<string, Tier>;
    if (next[h] === t) delete next[h];
    else next[h] = t; // из другого тира — переезжает сюда
    write(next);
  };
  const count = Object.values(tiers).reduce((n, m) => n + Object.keys(m ?? {}).length, 0);
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <div className="surface grid shrink-0 gap-2 rounded-xl p-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <div className="grid gap-1">
          <span className="text-xs text-txt-3">Чей тир-лист слушает ИИ</span>
          <Seg
            label="Источник тир-листа"
            value={setup.tierSource}
            onChange={(v) => setSetup((s) => ({ ...s, tierSource: v }))}
            options={[
              { v: "site", l: "Тир-лист сайта" },
              { v: "captain", l: `Мой тир-лист${count ? ` · ${count}` : ""}` },
            ]}
          />
          <p className="text-xs leading-snug text-txt-3">
            {setup.tierSource === "site"
              ? "Тир-лист компета сайта ещё готовится — пока ИИ берёт мету турниров и (слабее) ранкеда. Компет-мета и соло-кью мета — разные."
              : count
                ? "ИИ советует по твоему тир-листу."
                : "Тир-лист пуст — добавь чемпионов ниже, иначе ИИ работает по мете сайта."}
          </p>
        </div>
        <div className="grid gap-1">
          <span className="text-xs text-txt-3">Линия</span>
          <div role="radiogroup" aria-label="Линия тир-листа" data-tray="" className="grid grid-cols-6 gap-1">
            {(["any", ...LANES] as const).map((l) => (
              <button
                key={l}
                type="button"
                role="radio"
                aria-checked={lane === l}
                title={l === "any" ? "Все линии" : LANE_LABEL[l]}
                onClick={() => setLane(l)}
                className={cn("press flex h-9 min-w-0 items-center justify-center rounded-md text-xs font-semibold", lane === l ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}
              >
                {l === "any" ? "Все" : <RoleIcon role={LANE_ROLE[l]} className="size-4" />}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="scroll-thin surface flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto rounded-xl p-2">
        {rows.map(({ t, heroes }) => (
          <div key={t} className="glass-inset flex min-h-[3.25rem] items-center gap-2 rounded-md p-1.5">
            <span className={cn("w-9 shrink-0 text-center font-display text-lg font-extrabold", TIER_CLS[t])}>{t}</span>
            <div className="flex min-w-0 flex-1 flex-wrap gap-1">
              {heroes.map((h) => (
                <button key={h} type="button" onClick={() => toggle(h, t)} title={`${ruName(model.keyOf[h])} — убрать`} className="press">
                  <PoolIcon h={h} model={model} size={36} />
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setAdding(t)} aria-label={`Добавить в ${t}`} className="press glass-ctl grid size-9 shrink-0 place-items-center rounded-md text-txt-2">
              <Plus className="size-4" />
            </button>
          </div>
        ))}
      </div>
      {adding && (
        <ChampSheet
          title={`Тир ${adding} · ${lane === "any" ? "все линии" : LANE_LABEL[lane]}`}
          hint="Нажми — добавить в этот тир или убрать. Из другого тира чемпион переедет сюда."
          model={model}
          lane={lane === "any" ? undefined : lane}
          picked={Object.keys(cur).filter((h) => cur[h] === adding)}
          badge={cur}
          onToggle={(h) => toggle(h, adding)}
          onClose={() => setAdding(null)}
        />
      )}
    </div>
  );
}

// ── Пул игрока = его личный тир-лист: обычный тир-лист (ряды S / A+ / A / B) в окне.
// ПК: перетащи чемпа из сетки в ряд или между рядами. Везде: выбери ряд кнопкой-буквой и нажимай на чемпов в сетке.
// Нажатие на чемпа в ряду убирает его из пула.
function PoolTierList({ player, model, onChange, onClose }: { player: Player; model: DraftModel; onChange: (g: Record<string, Grade>) => void; onClose: () => void }) {
  const grades = gradesOf(player);
  const [row, setRow] = useState<Grade>("S"); // куда кладём по нажатию
  const [q, setQ] = useState("");
  const [lane, setLane] = useState<"all" | Lane>(player.lane);
  const [over, setOver] = useState<Grade | null>(null);
  const put = (h: string, g: Grade) => onChange({ ...grades, [h]: g });
  const drop = (h: string) => {
    const next = { ...grades };
    delete next[h];
    onChange(next);
  };
  const list = useMemo(() => {
    const n = normalizeSearch(q);
    return model.heroes
      .map((h) => ({ h, c: champOf(model.keyOf[h]) }))
      .filter(({ h, c }) => c && (!n || c.search.includes(n)) && (lane === "all" || model.lanes(h).includes(lane)))
      .sort((a, b) => byLoc(a.c, b.c));
  }, [model, q, lane]);
  const onDrop = (g: Grade) => (e: React.DragEvent) => {
    e.preventDefault();
    const h = e.dataTransfer.getData("text/hero");
    if (h) put(h, g);
    setOver(null);
  };
  const drag = (h: string) => ({ draggable: true, onDragStart: (e: React.DragEvent) => e.dataTransfer.setData("text/hero", h) });
  const count = Object.keys(grades).length;
  return inBody(
    <div data-scrim="" className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-3" onClick={onClose} role="presentation">
      <div data-sheet="tall" role="dialog" aria-label={`Пул: ${player.nick}`} onClick={(e) => e.stopPropagation()} className="surface flex h-[min(90dvh,820px)] w-full max-w-4xl flex-col gap-2.5 rounded-xl p-3 shadow-pop sm:p-4">
        <div className="flex items-center gap-2">
          <RoleIcon role={LANE_ROLE[player.lane]} className="size-5 shrink-0 text-txt-2" />
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-display text-base font-bold">Пул: {player.nick}</h3>
            <p className="truncate text-xs text-txt-3">Тир-лист игрока: буква — насколько он силён на чемпе. Пусто — любой чемпион.</p>
          </div>
          <span className="hidden shrink-0 text-xs text-txt-3 sm:inline">в пуле {count}</span>
          <button type="button" onClick={onClose} className="press h-10 shrink-0 rounded-md bg-txt px-4 text-sm font-bold text-txt-inv">
            Готово
          </button>
        </div>
        {/* Ряды тир-листа */}
        <div role="radiogroup" aria-label="Ряд, куда класть" className="scroll-thin flex max-h-[40%] shrink-0 flex-col gap-1 overflow-y-auto">
          {GRADES.map((g) => {
            const hs = Object.entries(grades).filter(([, v]) => v === g).map(([h]) => h);
            return (
              <div
                key={g}
                onDragOver={(e) => {
                  e.preventDefault();
                  setOver(g);
                }}
                onDragLeave={() => setOver((o) => (o === g ? null : o))}
                onDrop={onDrop(g)}
                className={cn("flex min-h-[3.25rem] items-center gap-2 rounded-md p-1.5 transition-colors", over === g ? "bg-txt/15" : "glass-inset")}
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={row === g}
                  onClick={() => setRow(g)}
                  title={`Нажатие на чемпа в сетке кладёт его в ${g}`}
                  className={cn("press grid size-10 shrink-0 place-items-center rounded-md font-display text-lg font-extrabold", row === g ? "bg-txt text-txt-inv" : cn("glass-ctl", GRADE_CLS[g]))}
                >
                  {g}
                </button>
                <div className="flex min-w-0 flex-1 flex-wrap gap-1">
                  {hs.length === 0 && <span className="px-1 text-xs text-txt-3">{(row === g ? "нажми на чемпа ниже — встанет сюда" : "пусто")}</span>}
                  {hs.map((h) => (
                    <button key={h} type="button" {...drag(h)} onClick={() => drop(h)} title={`${ruName(model.keyOf[h])} — нажми, чтобы убрать`} className="press cursor-grab">
                      <PoolIcon h={h} model={model} size={36} />
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        {/* Все чемпионы: поиск + линия */}
        <div className="flex flex-wrap items-center gap-2">
          <label className="glass-ctl flex h-10 min-w-0 basis-full items-center gap-2 rounded-md px-3 sm:basis-auto sm:flex-1">
            <Search className="size-4 shrink-0 text-txt-3" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Поиск: ари, ahri…" aria-label="Поиск чемпиона" className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-txt-3" />
          </label>
          <div className="grid w-full grid-cols-5 gap-1 sm:w-auto" role="group" data-tray="" aria-label="Линия (нажми ещё раз — снова все)">
            {LANES.map((l) => (
              <button
                key={l}
                type="button"
                aria-pressed={lane === l}
                title={LANE_LABEL[l]}
                onClick={() => setLane(lane === l ? "all" : l)}
                className={cn("press grid h-10 min-w-0 place-items-center rounded-md px-2 sm:min-w-10", lane === l ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}
              >
                <RoleIcon role={LANE_ROLE[l]} className="size-4" />
              </button>
            ))}
          </div>
        </div>
        <div className="scroll-thin min-h-0 flex-1 overflow-y-auto pr-1">
          <div data-champ-grid="win" className="grid grid-cols-[repeat(auto-fill,minmax(60px,1fr))] gap-1.5">
            {list.map(({ h, c }) => {
              const g = grades[h];
              return (
                <button
                  key={h}
                  type="button"
                  data-champ=""
                  {...drag(h)}
                  onClick={() => (g === row ? drop(h) : put(h, row))}
                  title={g ? `${loc(c)} — сейчас ${g}` : `${loc(c)} — в ${row}`}
                  className={cn("press relative flex min-w-0 cursor-grab flex-col items-center gap-1 rounded-md p-1", g === row && "bg-txt")}
                >
                  <span className="block w-full overflow-hidden rounded-md">
                    <ChampionIcon id={c!.id} size={52} className={cn("!size-full aspect-square", g && g !== row && "opacity-50")} />
                  </span>
                  <span data-name={nameFit(loc(c))} className={cn("w-full truncate text-center text-xs", g === row ? "font-semibold text-txt-inv" : "text-txt-2")}>{loc(c)}</span>
                  {g && <span className={cn("pointer-events-none absolute right-0.5 top-0.5 rounded-[5px] bg-black/75 px-1 text-xs font-extrabold", GRADE_CLS[g])}>{g}</span>}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>,
  );
}

// Общие куски доски драфта — их же использует лобби «игрок против игрока» (src/lobby/LobbyScreen.tsx)
export { Frame, TeamColumn, TeamStrip, Picker, ActionBar, IconBtn, Seg, ruName, champOf, SIDE_RU, sideText, ForecastView, CommentRow, MoveReview, ChampSheet };
