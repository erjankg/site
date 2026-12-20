// Драфтер: тренировка капитана против ИИ (компет, турнирный порядок) + ИИ-помощник с цифрами.
// Раскладка — по макету Claude Design (ScreenDraftsPage «draft»): Синие · баны/сетка · Красные.
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RotateCcw, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/Panel";
import { SectionHeader } from "@/components/SectionHeader";
import { SegmentedControl } from "@/components/SegmentedControl";
import { SearchField } from "@/components/SearchField";
import { ChampionIcon } from "@/components/ChampionIcon";
import { DraftPickSlot } from "@/components/DraftPickSlot";
import { RoleIcon } from "@/components/RoleIcon";
import { CHAMPIONS, CHAMPION_BY_ID } from "@/data/champions";
import { normalizeSearch } from "@/lib/normalizeSearch";
import { cn } from "@/lib/utils";
import { LANE_LABEL, LANE_ROLE, RANK_LABEL } from "@/live/resolve";
import type { TRank } from "@/live/types";
import type { DraftKb } from "./kb";
import { loadDraftKb, loadDraftModel, type DraftModel } from "./model";
import { LANES, type Lane, type Side, bansOf, currentStep, isDone, newDraft, picksOf, stepLabel, unavailable, type DraftState } from "./rules";
import { aiMove, commentMove, forecast, laneRu, likelyLanes, rankMoves, setNameFn, type BrainCtx, type Comment, type Option } from "./brain";

const loose = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
const BY_LOOSE = Object.fromEntries(CHAMPIONS.map((c) => [loose(c.id), c]));
const champOf = (key: string) => CHAMPION_BY_ID[key] ?? BY_LOOSE[loose(key)];
const ruName = (key: string) => champOf(key)?.ru ?? key;
setNameFn(ruName);

type Level = "1" | "2" | "3";
const RANK_OPTS: TRank[] = ["challenger", "master_plus", "diamond_plus", "apex"];
const VERDICT: Record<Comment["verdict"], string> = { best: "Лучший ход", good: "Хороший ход", ok: "Нормально", weak: "Слабый ход" };
const fmt = (v: number) => `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(1)}`;

export function DraftScreen() {
  const [rank, setRank] = useState<TRank>("challenger");
  const [mySide, setMySide] = useState<Side>("blue");
  const [level, setLevel] = useState<Level>("2");
  const [model, setModel] = useState<DraftModel | null>(null);
  const [kb, setKb] = useState<DraftKb | null>(null);
  // Линии, которые капитан назначил своим чемпионам
  const [pins, setPins] = useState<Record<string, Lane>>({});
  const [err, setErr] = useState<string | null>(null);
  // Ход и его разбор — одно состояние: обновляются вместе одним чистым шагом
  const [game, setGame] = useState<{ st: DraftState; comments: Comment[] }>(() => ({ st: newDraft(), comments: [] }));
  const { st, comments } = game;
  const [hover, setHover] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    setErr(null);
    Promise.all([loadDraftModel(rank), loadDraftKb()]).then(
      ([m, k]) => live && (setModel(m), setKb(k)),
      (e: Error) => live && setErr(e.message),
    );
    return () => {
      live = false;
    };
  }, [rank]);

  const ctx = useMemo<BrainCtx | null>(
    () => (model && kb ? { model, kb, pins: { [mySide]: pins }, teams: { blue: { name: "Синие", players: null }, red: { name: "Красные", players: null } } } : null),
    [model, kb, pins, mySide],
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
      setHover(null);
    },
    [ctx],
  );

  // Ход ИИ — с небольшой паузой, чтобы было видно, что он «думает»
  useEffect(() => {
    if (!ctx || !aiTurn || done) return;
    const t = setTimeout(() => apply(aiMove(ctx, st, Number(level) as 1 | 2 | 3)), 650);
    return () => clearTimeout(t);
  }, [ctx, aiTurn, done, st, level, apply]);

  const restart = (side = mySide) => {
    setMySide(side);
    setGame({ st: newDraft(), comments: [] });
    setPins({});
    setHover(null);
  };
  // Назначить линию: если она занята другим своим чемпионом, они меняются местами
  const setLane = (hero: string, lane: Lane) => {
    const cur = lanesOf?.[mySide] ?? {};
    const swap = Object.keys(cur).find((h) => h !== hero && cur[h] === lane);
    setPins((p) => ({ ...p, [hero]: lane, ...(swap && cur[hero] ? { [swap]: cur[hero] } : {}) }));
  };
  // Отмена: снимаем ходы назад до последнего своего хода (включительно)
  const undo = () => {
    let n = st.actions.length;
    while (n > 0 && st.steps[n - 1].side !== mySide) n--;
    if (n === 0) return;
    n--;
    const kept = new Set(st.actions.slice(0, n));
    setGame((g) => ({ st: { ...g.st, actions: g.st.actions.slice(0, n) }, comments: g.comments.filter((c) => c.step < n) }));
    setPins((p) => Object.fromEntries(Object.entries(p).filter(([h]) => kept.has(h))));
    setHover(null);
  };

  const options = useMemo(() => (ctx && step ? rankMoves(ctx, st) : []), [ctx, st, step]);
  const fc = useMemo(() => (ctx && picksOf(st, "blue").length + picksOf(st, "red").length ? forecast(ctx, st) : null), [ctx, st]);
  const lanesOf = useMemo(
    () => (ctx ? { blue: likelyLanes(ctx, "blue", picksOf(st, "blue")), red: likelyLanes(ctx, "red", picksOf(st, "red")) } : null),
    [ctx, st],
  );

  const date = model?.dates.matchups ? model.dates.matchups.split("-").reverse().join(".") : null;

  return (
    <>
      <SectionHeader
        title="Драфт"
        subtitle={`Тренировка капитана против ИИ · турнирный порядок · составы: ${kb?.pro.total ?? "…"} турнирных драфта (Liquipedia) · винрейты: ${RANK_LABEL[rank]}${date ? `, ${date}` : ""}`}
        actions={
          <>
            <Button variant="ghost" onClick={undo} disabled={!st.actions.some((_, i) => st.steps[i].side === mySide)}>
              <Undo2 />
              Отменить ход
            </Button>
            <Button variant="primary" onClick={() => restart()}>
              <RotateCcw />
              Заново
            </Button>
          </>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SegmentedControl<Side>
          label="Моя сторона"
          size="sm"
          value={mySide}
          onChange={(v) => restart(v)}
          options={[
            { value: "blue", label: "Я за синих" },
            { value: "red", label: "Я за красных" },
          ]}
        />
        <SegmentedControl<Level>
          label="Сила ИИ"
          size="sm"
          value={level}
          onChange={setLevel}
          options={[
            { value: "1", label: "ИИ: новичок" },
            { value: "2", label: "Средний" },
            { value: "3", label: "Сильный кэп" },
          ]}
        />
        <SegmentedControl<TRank>
          label="Чьи данные"
          size="sm"
          value={rank}
          onChange={setRank}
          options={RANK_OPTS.map((r) => ({ value: r, label: RANK_LABEL[r] }))}
        />
      </div>

      {err ? (
        <Panel inset>
          <p className="text-sm text-txt-2">Не удалось загрузить данные для драфта ({err}). Обнови страницу.</p>
        </Panel>
      ) : !model || !ctx || !lanesOf ? (
        <p className="py-16 text-center text-sm text-txt-3">Загружаю данные…</p>
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1fr)]">
            <TeamColumn side="blue" st={st} model={model} lanes={lanesOf.blue} me={mySide === "blue"} onLane={setLane} hover={step?.side === "blue" && step.kind === "pick" ? hover : null} />
            <Center
              st={st}
              model={model}
              mySide={mySide}
              aiTurn={aiTurn}
              hover={hover}
              setHover={setHover}
              onLock={() => hover && apply(hover)}
              onSkip={() => apply(null)}
            />
            <TeamColumn side="red" st={st} model={model} lanes={lanesOf.red} me={mySide === "red"} onLane={setLane} mirror hover={step?.side === "red" && step.kind === "pick" ? hover : null} />
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <Panel
              title={done ? "Драфт завершён" : aiTurn ? "ИИ выбирает…" : step?.kind === "ban" ? "Кого банить — подсказка ИИ" : "Кого брать — подсказка ИИ"}
              subtitle={done ? undefined : "Оценка по составу: связки, вход в бой, контроль, урон, флекс, контрпики. Винрейты — слабая подсказка. Нажми — выберется в сетке."}
            >
              {done ? (
                fc && <ForecastView fc={fc} model={model} />
              ) : aiTurn ? (
                <p className="text-sm text-txt-3">Ходит соперник — ниже появится разбор его хода.</p>
              ) : (
                <div className="grid gap-1.5">
                  {options.slice(0, 6).map((o, i) => (
                    <OptionRow key={o.hero} o={o} model={model} best={i === 0} active={hover === o.hero} onPick={() => setHover(o.hero)} />
                  ))}
                </div>
              )}
            </Panel>
            <Panel title="Разбор ходов" subtitle={fc && !done ? undefined : "ИИ комментирует каждый ход — и твой, и соперника."}>
              {fc && !done && <ForecastView fc={fc} model={model} compact />}
              {comments.length === 0 ? (
                <p className="text-sm text-txt-3">Пока ходов нет.</p>
              ) : (
                <ol className="grid max-h-[420px] gap-2 overflow-y-auto pr-1 scroll-thin">
                  {comments.map((c) => (
                    <CommentRow key={c.step} c={c} model={model} mine={c.side === mySide} />
                  ))}
                </ol>
              )}
            </Panel>
          </div>
        </>
      )}
    </>
  );
}

// ───────── Колонка команды ─────────

function TeamColumn({
  side,
  st,
  model,
  lanes,
  me,
  mirror,
  hover,
  onLane,
}: {
  onLane: (hero: string, lane: Lane) => void;
  side: Side;
  st: DraftState;
  model: DraftModel;
  lanes: Record<string, Lane>;
  me: boolean;
  mirror?: boolean;
  hover: string | null;
}) {
  const picks = picksOf(st, side);
  const [sel, setSel] = useState<string | null>(null);
  const chosen = me && sel && picks.includes(sel) ? sel : picks[picks.length - 1];
  const bans = bansOf(st, side);
  const step = currentStep(st);
  const activePick = step?.side === side && step.kind === "pick" ? picks.length : -1;
  const activeBan = step?.side === side && step.kind === "ban" ? bans.length : -1;
  return (
    <section aria-label={side === "blue" ? "Синие" : "Красные"} className="min-w-0">
      <header className={cn("mb-2 flex items-center gap-2", mirror && "flex-row-reverse")}>
        <span className={cn("font-display text-lg font-bold", side === "blue" ? "text-blue" : "text-red")}>{side === "blue" ? "Синие" : "Красные"}</span>
        <span className="text-sm text-txt-3">{me ? "ты" : "ИИ"}</span>
      </header>
      <div className={cn("mb-3 flex gap-1.5", mirror && "flex-row-reverse")} aria-label="Баны">
        {Array.from({ length: 5 }, (_, i) => {
          const h = bans[i];
          const key = h ? model.keyOf[h] : null;
          return (
            <span
              key={i}
              title={key ? `Бан: ${ruName(key)}` : i < bans.length ? "Бан пропущен" : "Бан"}
              className={cn(
                "grid size-9 place-items-center overflow-hidden rounded-md border",
                i === activeBan ? "border-accent" : key ? "border-transparent" : "border-dashed border-line-strong",
              )}
            >
              {key && <ChampionIcon id={key} size={36} className="grayscale" />}
            </span>
          );
        })}
      </div>
      <div className="grid gap-2">
        {Array.from({ length: 5 }, (_, i) => {
          const h = picks[i];
          const key = h ? model.keyOf[h] : null;
          const lane = h ? lanes[h] : undefined;
          const champ = key ? champOf(key) : undefined;
          if (i === activePick && hover) {
            const hk = champOf(model.keyOf[hover]);
            return <DraftPickSlot key={i} state="preview" id={hk?.id} team={side} index={i} mirror={mirror} />;
          }
          const slot = (
            <DraftPickSlot
              key={i}
              state={champ ? "filled" : i === activePick ? "active" : "empty"}
              id={champ?.id}
              team={side}
              index={i}
              mirror={mirror}
              role={lane ? LANE_ROLE[lane] : undefined}
            />
          );
          return me && h && champ ? (
            <button key={i} type="button" className="press text-left" aria-pressed={chosen === h} title="Выбрать, чтобы сменить линию" onClick={() => setSel(h)}>
              {slot}
            </button>
          ) : (
            slot
          );
        })}
      </div>
      {me && chosen && (
        <div className="mt-3 grid gap-1.5">
          <span className="text-sm text-txt-3">Линия: {ruName(model.keyOf[chosen])}. Соперник её не видит.</span>
          <SegmentedControl<Lane>
            label="Линия чемпиона"
            size="sm"
            value={lanes[chosen]}
            onChange={(l) => onLane(chosen, l)}
            options={LANES.map((l) => ({ value: l, ariaLabel: LANE_LABEL[l], icon: <RoleIcon role={LANE_ROLE[l]} /> }))}
          />
        </div>
      )}
    </section>
  );
}

// ───────── Центр: ход, поиск, сетка ─────────

function Center({
  st,
  model,
  mySide,
  aiTurn,
  hover,
  setHover,
  onLock,
  onSkip,
}: {
  st: DraftState;
  model: DraftModel;
  mySide: Side;
  aiTurn: boolean;
  hover: string | null;
  setHover: (h: string | null) => void;
  onLock: () => void;
  onSkip: () => void;
}) {
  const [q, setQ] = useState("");
  const [lane, setLane] = useState<"all" | Lane>("all");
  const step = currentStep(st);
  const taken = useMemo(() => unavailable(st), [st]);

  const list = useMemo(() => {
    const n = normalizeSearch(q);
    return model.heroes
      .map((h) => ({ h, c: champOf(model.keyOf[h]) }))
      .filter(({ h, c }) => c && (!n || c.search.includes(n)) && (lane === "all" || model.lanes(h).includes(lane)))
      .sort((a, b) => a.c!.ru.localeCompare(b.c!.ru, "ru"));
  }, [model, q, lane]);

  const gridRef = useRef<HTMLDivElement>(null);
  const select = useCallback((h: string) => setHover(h), [setHover]);
  const hoverKey = hover ? model.keyOf[hover] : null;

  return (
    <section aria-label="Выбор чемпиона" className="glass-inset min-w-0 rounded-lg border border-line p-3">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-display text-md font-bold">
            {step ? `${step.side === "blue" ? "Синие" : "Красные"} · ${stepLabel(st)}` : "Драфт завершён"}
          </div>
          <div className="text-sm text-txt-3">{!step ? "Итог и прогноз — ниже" : aiTurn ? "ИИ думает…" : step.side === mySide ? "Твой ход" : ""}</div>
        </div>
        {step && !aiTurn && (
          <div className="flex gap-2">
            {step.kind === "ban" && (
              <Button variant="ghost" size="sm" onClick={onSkip}>
                Без бана
              </Button>
            )}
            <Button variant="primary" size="sm" disabled={!hover} onClick={onLock}>
              {step.kind === "ban" ? "Забанить" : "Взять"}
              {hoverKey ? ` ${ruName(hoverKey)}` : ""}
            </Button>
          </div>
        )}
      </div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <SearchField value={q} onValueChange={setQ} label="Поиск чемпиона" placeholder="Поиск: ари, ahri…" className="min-w-[180px] flex-1" />
        <SegmentedControl<"all" | Lane>
          label="Линия"
          size="sm"
          value={lane}
          onChange={setLane}
          options={[
            { value: "all", label: "Все" },
            ...LANES.map((l) => ({ value: l, ariaLabel: LANE_LABEL[l], icon: <RoleIcon role={LANE_ROLE[l]} /> })),
          ]}
        />
      </div>
      <div ref={gridRef} className="grid max-h-[440px] grid-cols-[repeat(auto-fill,minmax(64px,1fr))] gap-1.5 overflow-y-auto pr-1 scroll-thin">
        {list.map(({ h, c }) => (
          <Cell key={h} h={h} id={c!.id} ru={c!.ru} off={taken.has(h)} on={hover === h} locked={!step || aiTurn} onSelect={select} />
        ))}
      </div>
    </section>
  );
}

const Cell = memo(function Cell({
  h,
  id,
  ru,
  off,
  on,
  locked,
  onSelect,
}: {
  h: string;
  id: string;
  ru: string;
  off: boolean;
  on: boolean;
  locked: boolean;
  onSelect: (h: string) => void;
}) {
  return (
    <button
      type="button"
      title={ru}
      disabled={off || locked}
      onClick={() => onSelect(h)}
      className={cn("press flex flex-col items-center gap-1 rounded-md border p-1 disabled:opacity-30", on ? "border-accent" : "border-transparent")}
    >
      <ChampionIcon id={id} size={48} className={off ? "grayscale" : undefined} />
      <span className="w-full truncate text-center text-[11px] text-txt-2">{ru}</span>
    </button>
  );
});

// ───────── Подсказки и разбор ─────────

function OptionRow({ o, model, best, active, onPick }: { o: Option; model: DraftModel; best: boolean; active: boolean; onPick: () => void }) {
  const key = model.keyOf[o.hero];
  const why = o.parts
    .slice()
    .sort((a, b) => Math.abs(b.value) - Math.abs(a.value))
    .slice(0, 3);
  return (
    <button
      type="button"
      onClick={onPick}
      className={cn("press flex w-full items-start gap-3 rounded-md border p-2 text-left", active ? "border-accent" : "border-line")}
    >
      <ChampionIcon id={champOf(key)?.id ?? key} size={40} />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2">
          <span className="truncate font-bold">{ruName(key)}</span>
          {o.lane && <span className="text-sm text-txt-3">{laneRu(o.lane)}</span>}
          {best && <span className="text-sm text-accent">лучший</span>}
        </span>
        <span className="mt-0.5 block text-sm text-txt-2">
          {why.map((w) => (
            <span key={w.label} className="block truncate">
              {fmt(w.value)} · {w.label}
            </span>
          ))}
        </span>
      </span>
      <span className="shrink-0 font-display text-md font-bold tabular-nums">{fmt(o.score)}</span>
    </button>
  );
}

function CommentRow({ c, model, mine }: { c: Comment; model: DraftModel; mine: boolean }) {
  const key = c.hero ? model.keyOf[c.hero] : null;
  const better = c.better ? model.keyOf[c.better.hero] : null;
  return (
    <li className="flex gap-3 rounded-md border border-line p-2">
      {key ? <ChampionIcon id={champOf(key)?.id ?? key} size={36} className={c.kind === "ban" ? "grayscale" : undefined} /> : <span className="size-9 shrink-0 rounded-md border border-dashed border-line-strong" />}
      <div className="min-w-0 flex-1 text-sm">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <span className={cn("font-bold", c.side === "blue" ? "text-blue" : "text-red")}>{c.text}</span>
          <span className={cn(c.verdict === "weak" ? "text-red" : c.verdict === "best" ? "text-accent" : "text-txt-3")}>
            {VERDICT[c.verdict]}
            {mine ? "" : " (соперник)"}
          </span>
        </div>
        {c.why.map((w) => (
          <div key={w.label} className="truncate text-txt-2">
            {fmt(w.value)} · {w.label}
          </div>
        ))}
        {c.win && <div className="text-txt-3">Как играть: {c.win}</div>}
        {better && c.better && (
          <div className="text-txt-3">
            Сильнее для состава: {ruName(better)} ({fmt(c.better.gain)} к оценке)
          </div>
        )}
      </div>
    </li>
  );
}

function ForecastView({ fc, model, compact }: { fc: ReturnType<typeof forecast>; model: DraftModel; compact?: boolean }) {
  const nm = (h: string | null) => (h ? ruName(model.keyOf[h]) : "—");
  return (
    <div className={cn(compact ? "mb-3" : "")}>
      <div className="mb-1 flex items-baseline justify-between text-sm">
        <span className="font-bold text-blue">Синие ≈ {fc.blue.toFixed(0)}%</span>
        <span className="text-txt-3">перевес драфта, не прогноз матча</span>
        <span className="font-bold text-red">{(100 - fc.blue).toFixed(0)}% Красные</span>
      </div>
      <div className="flex h-1.5 overflow-hidden rounded-pill bg-surface-3" aria-hidden="true">
        <span className="h-full bg-blue" style={{ width: `${fc.blue}%` }} />
        <span className="h-full flex-1 bg-red" />
      </div>
      {!compact &&
        (["blue", "red"] as const).map((s) => (
          <div key={s} className="mt-3 text-sm">
            <div className={cn("font-bold", s === "blue" ? "text-blue" : "text-red")}>
              {s === "blue" ? "Синие" : "Красные"}: {fc.teams[s].plan ?? "чёткого плана победы нет"}
            </div>
            {fc.teams[s].links.map((l) => (
              <div key={l} className="text-txt-2">
                {l}
              </div>
            ))}
            {fc.teams[s].holes.length > 0 && <div className="text-txt-3">Слабые места: {fc.teams[s].holes.join("; ")}</div>}
          </div>
        ))}
      {!compact && (
        <ul className="mt-3 grid gap-1 text-sm">
          {fc.lanes.map((l) => (
            <li key={l.lane} className="flex items-center gap-2">
              <RoleIcon role={LANE_ROLE[l.lane]} className="text-txt-3" />
              <span className="w-24 truncate text-blue">{nm(l.blue)}</span>
              <span className="text-txt-3">против</span>
              <span className="w-24 truncate text-red">{nm(l.red)}</span>
              <span className={cn("ml-auto tabular-nums", l.value > 0 ? "text-blue" : l.value < 0 ? "text-red" : "text-txt-3")}>{fmt(l.value)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}


