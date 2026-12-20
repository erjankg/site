// Драфтер — отдельная страница на весь экран (без меню сайта): тренировка капитана против ИИ + ИИ-помощник.
// Логика — useDraft.ts / rules.ts / model.ts / brain.ts / comp.ts (Claude Code). Здесь только вид, по дизайну сайта:
//  • стекло, выбранное — белое, невыбранное — стекло; без прокрутки вбок; один стиль на всех ширинах;
//  • ПК (≥1200): всё в один экран без прокрутки страницы: Синие | выбор | Красные | ИИ-помощник;
//  • свою линию игрок ставит сам: нажал на своего взятого чемпиона → окно с 5 линиями (соперник её не видит);
//  • планшет/телефон: команды строками сверху, сетка, кнопка «Взять/Забанить» прилипает к низу.
import { memo, useMemo, useState } from "react";
import { ArrowLeft, RotateCcw, Settings2, Undo2, Search, X, ExternalLink } from "lucide-react";
import { ChampionIcon } from "@/components/ChampionIcon";
import { RoleIcon } from "@/components/RoleIcon";
import { CHAMPIONS, CHAMPION_BY_ID } from "@/data/champions";
import { normalizeSearch } from "@/lib/normalizeSearch";
import { cn } from "@/lib/utils";
import { LANE_LABEL, LANE_ROLE, RANK_LABEL } from "@/live/resolve";
import { legQClass } from "@/components/rankOption";
import type { TRank } from "@/live/types";
import { useDraft, type Level } from "./useDraft";
import type { DraftModel } from "./model";
import { LANES, type Lane, type Side, bansOf, currentStep, picksOf, unavailable, type DraftState } from "./rules";
import { forecast, laneRu, setNameFn, type Comment, type Option } from "./brain";

const loose = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
const BY_LOOSE = Object.fromEntries(CHAMPIONS.map((c) => [loose(c.id), c]));
const champOf = (key: string) => CHAMPION_BY_ID[key] ?? BY_LOOSE[loose(key)];
const ruName = (key: string) => champOf(key)?.ru ?? key;
setNameFn(ruName);

const RANK_OPTS: TRank[] = ["challenger", "master_plus", "diamond_plus", "apex"];
const LEVELS: { v: Level; l: string }[] = [
  { v: 1, l: "Новичок" },
  { v: 2, l: "Средний" },
  { v: 3, l: "Сильный кэп" },
];
const VERDICT: Record<Comment["verdict"], string> = { best: "Лучший ход", good: "Хороший ход", ok: "Нормально", weak: "Слабый ход" };
const fmt = (v: number) => `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(1)}`;
const SIDE_RU: Record<Side, string> = { blue: "Синие", red: "Красные" };
const LIQUIPEDIA = "https://liquipedia.net/wildrift";
const sideText = (s: Side) => (s === "blue" ? "text-blue" : "text-red");

// ── маленькие общие кусочки ──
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
  <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled} className="press glass-ctl grid size-10 shrink-0 place-items-center rounded-md text-txt disabled:opacity-40">
    {children}
  </button>
);

export function DraftScreen({ onExit }: { onExit?: () => void }) {
  const { rank, setRank, mySide, level, setLevel, model, err, st, comments, sel, setSel, pins, setLane, ctx, step, done, aiTurn, apply, restart, canUndo, undo, options, fc, lanesOf } = useDraft();
  const [showSettings, setShowSettings] = useState(false);
  // Окно выбора линии своему чемпиону (hero id) — или закрыто
  const [laneFor, setLaneFor] = useState<string | null>(null);
  const date = model?.dates.matchups ? model.dates.matchups.split("-").reverse().join(".") : null;
  const myTurn = !!step && !aiTurn;
  const best = options[0]?.hero ?? null;

  // ── верхняя полоса: назад · название · ход · кнопки ──
  const top = (
    <header className="flex items-center gap-2">
      <IconBtn onClick={() => (onExit ? onExit() : history.back())} label="Назад — выйти из драфта">
        <ArrowLeft className="size-5" />
      </IconBtn>
      <div className="min-w-0 flex-1">
        <h1 className="truncate font-display text-lg font-extrabold leading-tight sm:text-xl">Драфт</h1>
        <p className="truncate text-[11px] text-txt-3">
          против ИИ · {LEVELS.find((x) => x.v === level)?.l} · <span className={legQClass(rank)}>{RANK_LABEL[rank]}</span>
          {date ? ` · данные ${date}` : ""}
        </p>
      </div>
      <IconBtn onClick={undo} label="Отменить ход" disabled={!canUndo}>
        <Undo2 className="size-5" />
      </IconBtn>
      <IconBtn onClick={() => restart()} label="Заново">
        <RotateCcw className="size-5" />
      </IconBtn>
      <IconBtn onClick={() => setShowSettings((v) => !v)} label="Настройки драфта">
        <Settings2 className="size-5" />
      </IconBtn>
    </header>
  );

  const settings = showSettings && (
    <div className="surface grid shrink-0 gap-2 rounded-xl p-3 sm:grid-cols-3">
      <Seg label="Моя сторона" value={mySide} onChange={(v) => restart(v)} options={[{ v: "blue", l: "Я за синих", cls: "text-blue" }, { v: "red", l: "Я за красных", cls: "text-red" }]} />
      <Seg label="Сила ИИ" value={level} onChange={setLevel} options={LEVELS.map((x) => ({ v: x.v, l: x.l }))} />
      <Seg label="Чьи данные" value={rank} onChange={setRank} options={RANK_OPTS.map((r) => ({ v: r, l: RANK_LABEL[r], cls: legQClass(r) }))} />
    </div>
  );

  if (err)
    return (
      <Frame>
        {top}
        <p className="surface rounded-xl p-4 text-sm text-txt-2">Не удалось загрузить данные для драфта ({err}). Обнови страницу.</p>
      </Frame>
    );
  if (!model || !ctx || !lanesOf)
    return (
      <Frame>
        {top}
        <p className="py-16 text-center text-sm text-txt-3">Загружаю данные…</p>
      </Frame>
    );

  const grid = <Picker st={st} model={model} locked={!myTurn} sel={sel} best={best} onSelect={setSel} />;
  const action = myTurn && (
    <ActionBar
      kind={step!.kind}
      side={step!.side}
      sel={sel}
      opt={options.find((o) => o.hero === sel)}
      model={model}
      onLock={() => sel && apply(sel)}
      onSkip={() => apply(null)}
    />
  );
  const pickLane = (side: Side) => (side === mySide ? setLaneFor : undefined);
  const helper = <Helper done={done} aiTurn={aiTurn} kind={step?.kind} options={options} comments={comments} fc={fc} model={model} sel={sel} mySide={mySide} onPick={setSel} />;

  return (
    <Frame>
      {top}
      {settings}
      {/* ПК: всё в один экран, страница не прокручивается — Синие | выбор | Красные | помощник */}
      <div className="hidden min-h-0 flex-1 gap-3 lg:grid lg:grid-cols-[minmax(190px,0.9fr)_minmax(0,2.2fr)_minmax(190px,0.9fr)_minmax(270px,1.2fr)]">
        <TeamColumn side="blue" st={st} model={model} lanes={lanesOf.blue} pins={mySide === "blue" ? pins : undefined} onLane={pickLane("blue")} me={mySide === "blue"} preview={step?.side === "blue" ? sel : null} />
        <div className="surface flex min-h-0 min-w-0 flex-col gap-3 rounded-xl p-3">
          {grid}
          {action}
        </div>
        <TeamColumn side="red" st={st} model={model} lanes={lanesOf.red} pins={mySide === "red" ? pins : undefined} onLane={pickLane("red")} me={mySide === "red"} preview={step?.side === "red" ? sel : null} mirror />
        {helper}
      </div>
      {/* Планшет и телефон: команды строками, ниже выбор */}
      <div className="flex flex-col gap-3 lg:hidden">
        <TeamStrip side="blue" st={st} model={model} lanes={lanesOf.blue} pins={mySide === "blue" ? pins : undefined} onLane={pickLane("blue")} me={mySide === "blue"} preview={step?.side === "blue" ? sel : null} />
        <TeamStrip side="red" st={st} model={model} lanes={lanesOf.red} pins={mySide === "red" ? pins : undefined} onLane={pickLane("red")} me={mySide === "red"} preview={step?.side === "red" ? sel : null} />
        <div className="surface flex min-w-0 flex-col gap-3 rounded-xl p-3">{grid}</div>
        {action && <div className="sticky bottom-3 z-10">{action}</div>}
        {helper}
      </div>
      {laneFor && lanesOf[mySide][laneFor] !== undefined && (
        <LaneDialog hero={laneFor} model={model} cur={lanesOf[mySide][laneFor]} pinned={!!pins[laneFor]} onPick={(l) => setLane(laneFor, l)} onClose={() => setLaneFor(null)} />
      )}
    </Frame>
  );
}

// Вся страница: без меню сайта, по центру, с отступами
function Frame({ children }: { children: React.ReactNode }) {
  return <div className="pb-safe mx-auto flex w-full max-w-[1600px] flex-col gap-3 px-3 py-3 sm:px-5 sm:py-4 lg:h-full lg:py-3">{children}</div>;
}

function ForecastBar({ blue }: { blue: number }) {
  return (
    <div className="flex items-center gap-2 text-xs font-bold tabular-nums">
      <span className="text-blue">{blue.toFixed(0)}%</span>
      <div className="flex h-1.5 flex-1 overflow-hidden rounded-pill" aria-label="Перевес драфта">
        <span className="h-full bg-blue" style={{ width: `${blue}%` }} />
        <span className="h-full flex-1 bg-red" />
      </div>
      <span className="text-red">{(100 - blue).toFixed(0)}%</span>
    </div>
  );
}

// ── ПК: колонка команды ──
function TeamColumn({ side, st, model, lanes, pins, onLane, me, preview, mirror }: { side: Side; st: DraftState; model: DraftModel; lanes: Record<string, Lane>; pins?: Record<string, Lane>; onLane?: (hero: string) => void; me: boolean; preview: string | null; mirror?: boolean }) {
  const picks = picksOf(st, side);
  const bans = bansOf(st, side);
  const step = currentStep(st);
  const activePick = step?.side === side && step.kind === "pick" ? picks.length : -1;
  const activeBan = step?.side === side && step.kind === "ban" ? bans.length : -1;
  return (
    <section aria-label={SIDE_RU[side]} className="surface flex min-h-0 min-w-0 flex-col gap-2.5 rounded-xl p-3">
      <header className={cn("flex items-baseline gap-2", mirror && "flex-row-reverse")}>
        <span className={cn("font-display text-lg font-extrabold", sideText(side))}>{SIDE_RU[side]}</span>
        <span className="text-xs text-txt-3">{me ? "ты" : "ИИ"}</span>
      </header>
      <Bans bans={bans} active={activeBan} preview={activeBan >= 0 ? preview : null} model={model} mirror={mirror} size={28} />
      <div className="flex min-h-0 flex-1 flex-col gap-2">
        {Array.from({ length: 5 }, (_, i) => {
          const h = picks[i] ?? (i === activePick ? preview : null);
          const isPrev = !picks[i] && i === activePick && !!preview;
          const key = h ? model.keyOf[h] : null;
          const lane = picks[i] ? lanes[picks[i]] : undefined;
          const canLane = !!onLane && !!picks[i];
          const Row = canLane ? "button" : "div";
          return (
            <Row
              key={i}
              {...(canLane ? { type: "button" as const, onClick: () => onLane!(picks[i]), title: "Поставить линию" } : {})}
              className={cn(
                "flex min-h-0 min-w-0 max-h-16 flex-1 items-center gap-3 rounded-lg px-2.5 text-left",
                canLane && "press",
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
                <span className={cn("block truncate text-sm font-bold", isPrev && "text-txt-3")}>{key ? ruName(key) : i === activePick ? "выбирает…" : `Пик ${i + 1}`}</span>
                {lane && (
                  <span className={cn("mt-0.5 flex items-center gap-1 text-xs", canLane ? "text-txt-2" : "text-txt-3", mirror && "flex-row-reverse")}>
                    <RoleIcon role={LANE_ROLE[lane]} className="size-3.5" />
                    {LANE_LABEL[lane]}
                    {canLane && <span className="text-txt-3">{pins?.[picks[i]] ? "· твоя ▾" : "▾"}</span>}
                  </span>
                )}
              </span>
            </Row>
          );
        })}
      </div>
      {onLane && picks.length > 0 && <p className="text-[10px] leading-tight text-txt-3">Нажми на своего чемпиона — поставишь линию. Соперник её не видит.</p>}
    </section>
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
function TeamStrip({ side, st, model, lanes, pins, onLane, me, preview }: { side: Side; st: DraftState; model: DraftModel; lanes: Record<string, Lane>; pins?: Record<string, Lane>; onLane?: (hero: string) => void; me: boolean; preview: string | null }) {
  const picks = picksOf(st, side);
  const bans = bansOf(st, side);
  const step = currentStep(st);
  const activePick = step?.side === side && step.kind === "pick" ? picks.length : -1;
  const activeBan = step?.side === side && step.kind === "ban" ? bans.length : -1;
  return (
    <section aria-label={SIDE_RU[side]} className="surface flex flex-col gap-2 rounded-xl p-2.5">
      <div className="flex items-center gap-2">
        <span className={cn("font-display text-base font-extrabold", sideText(side))}>{SIDE_RU[side]}</span>
        <span className="text-xs text-txt-3">{me ? "ты" : "ИИ"}</span>
        <span className="ml-auto">
          <Bans bans={bans} active={activeBan} preview={activeBan >= 0 ? preview : null} model={model} size={26} />
        </span>
      </div>
      <div className="grid grid-cols-5 gap-1.5">
        {Array.from({ length: 5 }, (_, i) => {
          const h = picks[i] ?? (i === activePick ? preview : null);
          const isPrev = !picks[i] && i === activePick && !!preview;
          const key = h ? model.keyOf[h] : null;
          const lane = picks[i] ? lanes[picks[i]] : undefined;
          const canLane = !!onLane && !!picks[i];
          const Cellw = canLane ? "button" : "div";
          return (
            <Cellw key={i} {...(canLane ? { type: "button" as const, onClick: () => onLane!(picks[i]), title: "Поставить линию" } : {})} className={cn("flex min-w-0 flex-col items-center gap-1", canLane && "press")}>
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
                {lane && (
                  <span className={cn("absolute bottom-0.5 right-0.5 grid size-5 place-items-center rounded", canLane && pins?.[picks[i]] ? "bg-txt text-txt-inv" : "bg-black/60")}>
                    <RoleIcon role={LANE_ROLE[lane]} className="size-3.5" />
                  </span>
                )}
              </span>
              <span className={cn("w-full truncate text-center text-[10px]", key && !isPrev ? "text-txt-2" : "text-txt-3")}>{key ? ruName(key) : i === activePick ? "выбирает" : ""}</span>
            </Cellw>
          );
        })}
      </div>
      {onLane && picks.length > 0 && <p className="text-[10px] leading-tight text-txt-3">Нажми на своего чемпиона — поставишь линию. Соперник её не видит.</p>}
    </section>
  );
}

// ── окно: линия своему чемпиону. Если линия занята своим — меняются местами (это делает useDraft) ──
function LaneDialog({ hero, model, cur, pinned, onPick, onClose }: { hero: string; model: DraftModel; cur: Lane; pinned: boolean; onPick: (l: Lane) => void; onClose: () => void }) {
  const key = model.keyOf[hero];
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" onClick={onClose} role="presentation">
      <div role="dialog" aria-label="Линия чемпиона" onClick={(e) => e.stopPropagation()} className="surface flex w-full max-w-sm flex-col gap-3 rounded-xl p-4 shadow-pop">
        <div className="flex items-center gap-3">
          <ChampionIcon id={champOf(key)?.id ?? key} size={44} />
          <div className="min-w-0 flex-1">
            <div className="truncate font-display text-base font-bold">{ruName(key)}</div>
            <div className="text-xs text-txt-3">{pinned ? "линию поставил ты" : "линию угадал ИИ"} — можно поменять</div>
          </div>
          <IconBtn onClick={onClose} label="Закрыть">
            <X className="size-5" />
          </IconBtn>
        </div>
        <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="Линия">
          {LANES.map((l) => (
            <button
              key={l}
              type="button"
              role="radio"
              aria-checked={cur === l}
              onClick={() => {
                onPick(l);
                onClose();
              }}
              className={cn("press flex h-16 min-w-0 flex-col items-center justify-center gap-1 rounded-md text-[11px] font-semibold", cur === l ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}
            >
              <RoleIcon role={LANE_ROLE[l]} className="size-5" />
              <span className="w-full truncate px-0.5 text-center">{LANE_LABEL[l]}</span>
            </button>
          ))}
        </div>
        <p className="text-xs text-txt-3">Если линия занята твоим чемпионом — они поменяются местами. Соперник твои линии не видит.</p>
      </div>
    </div>
  );
}

// ── выбор чемпиона: поиск + линия, сетка фиксированной высоты (фильтр не двигает блок) ──
function Picker({ st, model, locked, sel, best, onSelect }: { st: DraftState; model: DraftModel; locked: boolean; sel: string | null; best: string | null; onSelect: (h: string) => void }) {
  const [q, setQ] = useState("");
  const [lane, setLane] = useState<"all" | Lane>("Baron"); // по умолчанию выбран Топ
  const taken = useMemo(() => unavailable(st), [st]);
  const list = useMemo(() => {
    const n = normalizeSearch(q);
    return model.heroes
      .map((h) => ({ h, c: champOf(model.keyOf[h]) }))
      .filter(({ h, c }) => c && (!n || c.search.includes(n)) && (lane === "all" || model.lanes(h).includes(lane)))
      .sort((a, b) => a.c!.ru.localeCompare(b.c!.ru, "ru"));
  }, [model, q, lane]);
  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-2">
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
        <div className="grid w-full grid-cols-5 gap-1 sm:w-auto" role="group" aria-label="Линия (нажми ещё раз — снова все)">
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
      <div className="scroll-thin h-[44vh] min-h-[260px] overflow-y-auto pr-1 lg:h-auto lg:min-h-0 lg:flex-1">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(58px,1fr))] gap-1.5 sm:grid-cols-[repeat(auto-fill,minmax(66px,1fr))]">
          {list.map(({ h, c }) => (
            <Cell key={h} h={h} id={c!.id} ru={c!.ru} off={taken.has(h)} on={sel === h} star={best === h} locked={locked} onSelect={onSelect} />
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
      <span className={cn("w-full truncate text-center text-[10px] sm:text-[11px]", on ? "font-semibold text-txt-inv" : "text-txt-2")}>{ru}</span>
      {star && !off && <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-gold ring-2 ring-black/40" aria-label="совет ИИ" />}
    </button>
  );
});

// ── кнопка хода: выбранный чемпион + «Забанить / Взять» ──
function ActionBar({ kind, side, sel, opt, model, onLock, onSkip }: { kind: "ban" | "pick"; side: Side; sel: string | null; opt?: Option; model: DraftModel; onLock: () => void; onSkip: () => void }) {
  const key = sel ? model.keyOf[sel] : null;
  return (
    <div className="surface flex items-center gap-2.5 rounded-xl p-2 shadow-pop">
      {key ? (
        <ChampionIcon id={champOf(key)?.id ?? key} size={40} />
      ) : (
        <span className="grid size-10 shrink-0 place-items-center rounded-md border border-dashed border-line-strong text-[10px] text-txt-3">?</span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-bold">{key ? ruName(key) : kind === "ban" ? "Кого банишь?" : "Кого берёшь?"}</span>
        <span className="block truncate text-xs text-txt-3">
          {opt ? (
            <>
              оценка ИИ <b className={opt.score >= 0 ? "text-good" : "text-bad"}>{fmt(opt.score)}</b>
              {opt.lane ? ` · ${laneRu(opt.lane)}` : ""}
            </>
          ) : (
            <>
              <span className={sideText(side)}>{SIDE_RU[side]}</span> · выбери в сетке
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
}: {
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
          <div className="scroll-thin grid min-h-0 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-1">
            {options.slice(0, 6).map((o, i) => (
              <OptionRow key={o.hero} o={o} model={model} best={i === 0} active={sel === o.hero} onPick={() => onPick(o.hero)} />
            ))}
          </div>
        </>
      )}
    </section>
  );
  const log = (
    <section className="surface flex min-h-0 min-w-0 flex-col gap-2 rounded-xl p-3 lg:flex-1">
      <h2 className="font-display text-base font-bold">Разбор ходов</h2>
      {comments.length === 0 ? (
        <p className="text-sm text-txt-3">ИИ комментирует каждый ход — и твой, и соперника. Пока ходов нет.</p>
      ) : (
        <ol className="scroll-thin grid max-h-[420px] min-h-0 content-start gap-1.5 overflow-y-auto pr-1 lg:max-h-none">
          {comments.map((c) => (
            <CommentRow key={c.step} c={c} model={model} mine={c.side === mySide} />
          ))}
        </ol>
      )}
    </section>
  );
  // Везде вкладками; на ПК — колонкой справа на всю высоту, длинное прокручивается внутри
  return (
    <div className="flex min-h-0 min-w-0 flex-col gap-2">
      <Seg label="Помощник" value={tab} onChange={setTab} options={[{ v: "tips", l: done ? "Итог" : "Совет ИИ" }, { v: "log", l: `Разбор${comments.length ? ` · ${comments.length}` : ""}` }]} />
      {tab === "tips" ? tips : log}
      <a href={LIQUIPEDIA} target="_blank" rel="noopener noreferrer" className="flex shrink-0 items-center gap-1 self-end px-1 text-[10px] text-txt-3 hover:text-txt-2">
        Турнирные данные: Liquipedia <ExternalLink className="size-3" />
      </a>
    </div>
  );
}

function OptionRow({ o, model, best, active, onPick }: { o: Option; model: DraftModel; best: boolean; active: boolean; onPick: () => void }) {
  const key = model.keyOf[o.hero];
  const why = o.parts
    .slice()
    .sort((a, b) => Math.abs(b.value) - Math.abs(a.value))
    .slice(0, 4);
  const flex = o.flex.length >= 2 ? o.flex : o.lane ? [o.lane] : [];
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
              {flex.length >= 2 && <span className="ml-0.5 text-[10px] font-semibold">флекс</span>}
            </span>
          )}
        </span>
        {why.map((w) => (
          <span key={w.label} className={cn("mt-0.5 block text-[11px] leading-snug", active ? "opacity-80" : "text-txt-2")}>
            <b className="tabular-nums">{fmt(w.value)}</b> · {w.label}
          </span>
        ))}
        {o.note && <span className={cn("mt-0.5 block text-[11px] leading-snug", active ? "opacity-80" : "text-bad")}>{o.note}</span>}
      </span>
      <span className={cn("shrink-0 font-display text-base font-bold tabular-nums", active ? "" : o.score >= 0 ? "text-good" : "text-bad")}>{fmt(o.score)}</span>
    </button>
  );
}

function CommentRow({ c, model, mine }: { c: Comment; model: DraftModel; mine: boolean }) {
  const key = c.hero ? model.keyOf[c.hero] : null;
  const better = c.better ? model.keyOf[c.better.hero] : null;
  return (
    <li className="glass-inset flex gap-2.5 rounded-lg p-2">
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
        {c.why.slice(0, 4).map((w) => (
          <div key={w.label} className="mt-0.5 leading-snug text-txt-2">
            <b className="tabular-nums">{fmt(w.value)}</b> · {w.label}
          </div>
        ))}
        {c.kind === "pick" && c.win && <div className="mt-1 leading-snug text-txt">Как играть: {c.win}</div>}
        {better && c.better && (
          <div className="text-txt-3">
            Лучше было: {ruName(better)} ({fmt(c.better.gain)})
          </div>
        )}
      </div>
    </li>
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
            <span className="truncate text-blue">{nm(l.blue)}</span>
            <span className="text-xs text-txt-3">vs</span>
            <span className="truncate text-red">{nm(l.red)}</span>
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
