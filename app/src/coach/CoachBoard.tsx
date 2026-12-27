// «Коуч карта»: доска тренера. Карта на максимум экрана, инструменты — маленькие кнопки рядом с ней, а не поверх.
// Своя доска сохраняется сама (wr-strata-v1). Чужая из ссылки (#coach?b=…) открывается отдельно и свою не затирает.
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, Ellipsis, Eraser, Eye, FilePlus2, Hand, ImageDown, Link2, Maximize2, Minimize2, MoveUpRight, Pencil, Play, Plus, Redo2, Square, SquareDashed, Trash2, Type, Undo2, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { ChampAvatar } from "@/components/ChampAvatar";
import { EntityPickerDialog } from "@/components/EntityPicker";
import { RoleIcon } from "@/components/RoleIcon";
import { CHAMPIONS, CHAMPION_BY_ID } from "@/data/champions";
import { useIndex } from "@/live/hooks";
import { simplify, type Pt } from "@/map/mapModel";
import { MapStage, type StageHandle } from "@/map/MapStage";
import { IconCtl, STAGE_PAGE } from "@/map/controls";
import { BoardDefs, ShapeView, TokenView, Trail } from "./BoardView";
import { exportPng } from "./exportPng";
import { COLORS, COLOR_NAMES, MAX_STEPS, inMap, newBoard, readBoard, shapeDist, uid, type Board, type Color, type Shape, type Step } from "./model";
import { decodeBoard, encodeBoard } from "./shareCodec";
import { useBoardHistory } from "./useBoardHistory";
import { loc } from "@/i18n";

type Tool = "move" | "pen" | "arrow" | "zone" | "ward" | "text" | "erase";
const TOOLS: { k: Tool; label: string; icon: LucideIcon; code: string }[] = [
  { k: "move", label: "Двигать", icon: Hand, code: "V" },
  { k: "pen", label: "Перо", icon: Pencil, code: "P" },
  { k: "arrow", label: "Стрелка", icon: MoveUpRight, code: "A" },
  { k: "zone", label: "Зона", icon: SquareDashed, code: "Z" },
  { k: "ward", label: "Вард", icon: Eye, code: "W" },
  { k: "text", label: "Текст", icon: Type, code: "T" },
  { k: "erase", label: "Ластик", icon: Eraser, code: "E" },
];
const KEY = "wr-strata-v1";
const MOVE_MS = 900;
const HOLD_MS = 700;

const loadOwn = (): Board => {
  try {
    return readBoard(JSON.parse(localStorage.getItem(KEY) ?? "null")) ?? newBoard();
  } catch {
    return newBoard();
  }
};
const saveOwn = (b: Board) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(b));
  } catch {
    /* хранилище закрыто или полное — доска живёт до закрытия страницы */
  }
};
/** Гасит один «клик», который браузер шлёт сразу после касания */
const swallowClick = () => {
  const stop = (e: Event) => {
    e.stopPropagation();
    e.preventDefault();
  };
  window.addEventListener("click", stop, { capture: true, once: true });
  setTimeout(() => window.removeEventListener("click", stop, true), 400);
};
const linkCode = () => location.hash.match(/[?&]b=([^&]+)/)?.[1] ?? null;
const loose = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
const KEY_BY_NAME: Record<string, string> = Object.fromEntries(CHAMPIONS.flatMap((c) => [[loose(c.id), c.id], [loose(c.name), c.id]]));

type Gesture =
  | { t: "token"; id: string; from: Pt; start: Pt; moved: boolean }
  | { t: "shape"; id: string; start: Pt }
  | { t: "draw"; s: Shape }
  | { t: "erase"; gone: Set<string> }
  | { t: "text" };
type Live = { pos?: Record<string, Pt>; shapes?: Shape[]; lift?: string };

export function CoachBoard() {
  // Чужая доска — отдельный экземпляр со своей историей отмены
  const [shared, setShared] = useState<{ code: string; b: Board } | null>(null);
  useEffect(() => {
    const read = () => {
      const code = linkCode();
      if (!code) return setShared(null);
      decodeBoard(code).then((raw) => {
        const b = readBoard(raw);
        if (b) setShared({ code, b });
        else toast.error("Ссылка на доску повреждена — открыта твоя доска");
      });
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  const leave = (b?: Board) => {
    if (b) saveOwn(b);
    history.replaceState(history.state, "", "#coach");
    setShared(null);
  };
  return shared ? <Editor key={shared.code} init={() => shared.b} onKeep={leave} onBack={() => leave()} /> : <Editor key="own" init={loadOwn} autosave />;
}

function Editor({ init, autosave, onKeep, onBack }: { init: () => Board; autosave?: boolean; onKeep?: (b: Board) => void; onBack?: () => void }) {
  const { board, commit, undo, redo, canUndo, canRedo } = useBoardHistory<Board>(init);
  const [idx, setIdx] = useState(0);
  const [tool, setTool] = useState<Tool>("move");
  const [color, setColor] = useState<Color>("yellow");
  const [live, setLive] = useState<Live | null>(null); // то, что под пальцем, до отпускания
  const [pick, setPick] = useState<string | null>(null);
  const [text, setText] = useState<{ at: Pt; px: Pt } | null>(null);
  const [menu, setMenu] = useState(false);
  const [show, setShow] = useState(false);
  const [play, setPlay] = useState<{ from: number; k: number } | null>(null);
  const stage = useRef<StageHandle>(null);
  const g = useRef<Gesture | null>(null);

  const last = board.phases.length - 1;
  const i = Math.min(idx, last);
  const step = board.phases[i];
  const setStep = (fn: (s: Step) => Step) => commit({ ...board, phases: board.phases.map((p, n) => (n === i ? fn(p) : p)) });

  // ---------- сохранение ----------
  const latest = useRef(board);
  latest.current = board;
  useEffect(() => {
    if (!autosave) return;
    const id = setTimeout(() => saveOwn(board), 300);
    return () => clearTimeout(id);
  }, [board, autosave]);
  useEffect(() => {
    if (!autosave) return;
    const flush = () => saveOwn(latest.current);
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [autosave]);

  // ---------- проигрывание ----------
  const playing = !!play;
  useEffect(() => {
    if (!play) return;
    const total = MOVE_MS + HOLD_MS;
    const start = performance.now() - play.from * total;
    let raf = requestAnimationFrame(function tick(now) {
      const n = Math.max(0, now - start) / total;
      const from = Math.floor(n);
      setIdx(Math.min(from, last));
      if (from >= last) return setPlay(null);
      setPlay({ from, k: Math.min(1, ((n - from) * total) / MOVE_MS) });
      raf = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(raf);
    // Запуск и остановка — только по кнопке, не по каждому кадру
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing]);
  const togglePlay = () => {
    if (play) return setPlay(null);
    if (!last) return;
    const from = i >= last ? 0 : i;
    setIdx(from);
    setPlay({ from, k: 0 });
  };

  // ---------- показ на весь экран ----------
  const enterShow = () => {
    setMenu(false);
    setTool("move");
    setShow(true);
    document.documentElement.requestFullscreen?.().catch(() => {}); // на iPhone нет — показ просто закрывает сайт собой
  };
  useEffect(() => {
    if (!show) return;
    const fs = () => {
      if (!document.fullscreenElement) setShow(false);
    };
    document.addEventListener("fullscreenchange", fs);
    return () => {
      document.removeEventListener("fullscreenchange", fs);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, [show]);

  // ---------- жесты ----------
  const px = (n: number) => stage.current!.units(n);
  /** Ближайший рисунок под пальцем; для ластика считается и попадание внутрь зоны */
  const shapeAt = (p: Pt, erase: boolean, skip?: Set<string>) =>
    step.shapes
      .filter((s) => !skip?.has(s.id))
      .map((s) => ({ s, d: shapeDist(s, p, erase) }))
      .filter(({ s, d }) => d < px(s.pts.length === 1 ? 20 : 12))
      .sort((a, b) => a.d - b.d)[0]?.s;
  const eraseAt = (p: Pt, gone: Set<string>) => {
    const s = shapeAt(p, true, gone);
    if (s) gone.add(s.id);
    setLive({ shapes: step.shapes.filter((x) => !gone.has(x.id)) });
  };

  const onDown = (p: Pt): boolean => {
    setMenu(false);
    if (play) return false;
    if (tool === "move") {
      const near = board.toks
        .filter((t) => !step.hidden.includes(t.id))
        .map((t) => ({ t, d: Math.hypot(step.pos[t.id][0] - p[0], step.pos[t.id][1] - p[1]) }))
        .sort((a, b) => a.d - b.d)[0];
      if (near && near.d < px(23)) {
        g.current = { t: "token", id: near.t.id, from: step.pos[near.t.id], start: p, moved: false };
        setLive({ lift: near.t.id });
        return true;
      }
      const s = shapeAt(p, false);
      if (!s) return false; // пустое место двигает саму карту
      g.current = { t: "shape", id: s.id, start: p };
      return true;
    }
    if (tool === "erase") {
      const gone = new Set<string>();
      g.current = { t: "erase", gone };
      eraseAt(p, gone);
      return true;
    }
    if (tool === "text") {
      g.current = { t: "text" };
      return true;
    }
    const s: Shape = { id: uid(), kind: tool === "arrow" ? "pen" : tool, pts: [inMap(p)], color, ...(tool === "arrow" ? { head: true } : {}) };
    g.current = { t: "draw", s };
    if (tool === "ward") setLive({ shapes: [...step.shapes, s] });
    return true;
  };

  const onMove = (p: Pt) => {
    const c = g.current;
    if (!c) return;
    if (c.t === "token") {
      if (!c.moved && Math.hypot(p[0] - c.start[0], p[1] - c.start[1]) < px(6)) return;
      c.moved = true;
      setLive({ lift: c.id, pos: { ...step.pos, [c.id]: inMap([c.from[0] + p[0] - c.start[0], c.from[1] + p[1] - c.start[1]]) } });
    } else if (c.t === "shape") {
      const [dx, dy] = [p[0] - c.start[0], p[1] - c.start[1]];
      setLive({ shapes: step.shapes.map((s) => (s.id === c.id ? { ...s, pts: s.pts.map(([a, b]) => inMap([a + dx, b + dy])) } : s)) });
    } else if (c.t === "erase") eraseAt(p, c.gone);
    else if (c.t === "draw") {
      const q = inMap(p);
      const end = c.s.pts[c.s.pts.length - 1];
      if (c.s.kind === "ward") c.s = { ...c.s, pts: [q] };
      else if (Math.hypot(q[0] - end[0], q[1] - end[1]) < px(3)) return;
      else c.s = { ...c.s, pts: [...c.s.pts, q] };
      setLive({ shapes: [...step.shapes, c.s] });
    }
  };

  const onUp = (p: Pt) => {
    const c = g.current;
    const l = live;
    g.current = null;
    setLive(null);
    if (!c) return;
    if (c.t === "token") {
      if (!c.moved) {
        swallowClick(); // касание пальцем шлёт ещё и «клик» — он не должен попасть в открывшееся окно
        setPick(c.id); // нажал без движения — выбор чемпиона
      }
      else if (l?.pos) setStep((s) => ({ ...s, pos: l.pos! }));
    } else if (c.t === "text") {
      const at = inMap(p);
      setText({ at, px: stage.current!.toLocal(at) });
    } else if (c.t === "draw") {
      let s = c.s;
      if (s.kind !== "ward") {
        const len = s.pts.reduce((n, q, k) => (k ? n + Math.hypot(q[0] - s.pts[k - 1][0], q[1] - s.pts[k - 1][1]) : 0), 0);
        if (len < px(12)) return; // случайное касание
        s = { ...s, pts: simplify(s.pts, 0.25) };
        if (s.kind === "zone" && s.pts.length < 3) return;
      }
      setStep((x) => ({ ...x, shapes: [...x.shapes, s] }));
    } else if (l?.shapes && (c.t === "shape" || c.gone.size)) setStep((s) => ({ ...s, shapes: l.shapes! }));
  };
  const onCancel = () => {
    g.current = null;
    setLive(null);
  };
  const addText = (v: string) => {
    if (text && v.trim()) setStep((s) => ({ ...s, shapes: [...s.shapes, { id: uid(), kind: "text", pts: [text.at], color, text: v.trim().slice(0, 60) }] }));
    setText(null);
  };

  // ---------- шаги и меню ----------
  const go = (n: number) => {
    setPlay(null);
    setIdx(Math.max(0, Math.min(last, n)));
  };
  const addStep = () => {
    if (last + 1 >= MAX_STEPS) {
      toast(`Больше ${MAX_STEPS} шагов нельзя`);
      return;
    }
    setPlay(null);
    // Новый шаг продолжает текущий: фишки и варды остаются, рисунки — нет
    const next: Step = { ...step, shapes: step.shapes.filter((s) => s.kind === "ward").map((s) => ({ ...s, id: uid() })) };
    commit({ ...board, phases: [...board.phases.slice(0, i + 1), next, ...board.phases.slice(i + 1)] });
    setIdx(i + 1);
  };
  const removeStep = () => {
    commit({ ...board, phases: board.phases.filter((_, n) => n !== i) });
    setIdx(Math.max(0, i - 1));
  };
  const reset = () => {
    commit(newBoard());
    setIdx(0);
    toast("Новая доска. Кнопка «Отменить» вернёт прежнюю");
  };
  const share = async () => {
    const url = `${location.origin}${location.pathname}#coach?b=${await encodeBoard(board)}`;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Ссылка на доску скопирована");
    } catch {
      window.prompt("Скопируй ссылку на доску", url);
    }
  };
  const png = () => {
    exportPng(stage.current!.svg!, `wild-rift-shag-${i + 1}.png`).catch(() => toast.error("Картинка не сохранилась: не загрузились иконки. Попробуй ещё раз"));
  };
  const MENU: { label: string; icon: LucideIcon; run: () => void; off?: boolean }[] = [
    { label: "Скопировать ссылку", icon: Link2, run: share },
    { label: "Сохранить картинку", icon: ImageDown, run: png },
    { label: "Стереть рисунки шага", icon: Eraser, run: () => setStep((s) => ({ ...s, shapes: [] })), off: !step.shapes.length },
    { label: "Удалить шаг", icon: Trash2, run: removeStep, off: !last },
    { label: "Новая доска", icon: FilePlus2, run: reset },
  ];

  // ---------- клавиши: по физической кнопке, поэтому работают и в русской раскладке ----------
  const onKey = useRef<(e: KeyboardEvent) => void>(() => {});
  onKey.current = (e) => {
    const el = e.target as HTMLElement;
    if (pick || text || el.closest?.("input,textarea,[role=dialog],[role=slider]")) return;
    if (e.code === "Escape") {
      if (menu) setMenu(false);
      else setShow(false);
    } else if (e.ctrlKey || e.metaKey) {
      if (e.code !== "KeyZ" && e.code !== "KeyY") return;
      e.preventDefault();
      if (e.shiftKey || e.code === "KeyY") redo();
      else undo();
    } else if (e.altKey) return;
    else if (e.code === "ArrowLeft") go(i - 1);
    else if (e.code === "ArrowRight") go(i + 1);
    else if (e.code === "Space" && !el.closest?.("button")) {
      e.preventDefault();
      togglePlay();
    } else if (!show) {
      const t = TOOLS.find((x) => e.code === `Key${x.code}`);
      if (t) setTool(t.k);
    }
  };
  useEffect(() => {
    const h = (e: KeyboardEvent) => onKey.current(e);
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  // ---------- выбор чемпиона ----------
  const index = useIndex();
  const heroes = useMemo(
    () => (index.data?.champions ?? []).map((c) => ({ id: c.heroId, key: KEY_BY_NAME[loose(c.nameEN)] })).filter((c) => c.key),
    [index.data],
  );
  const picked = board.toks.find((t) => t.id === pick);
  const freeIds = useMemo(() => {
    const busy = new Set(board.toks.filter((t) => t.id !== pick).map((t) => t.champ));
    return heroes.filter((c) => !busy.has(c.key)).map((c) => c.id);
  }, [heroes, board.toks, pick]);
  const setChamp = (champ: string | null) => {
    commit({ ...board, toks: board.toks.map((t) => (t.id === pick ? { ...t, champ } : t)) });
    setPick(null);
  };

  // ---------- что рисуем ----------
  const next = play && play.k > 0 ? board.phases[play.from + 1] : null;
  const ease = play ? play.k * play.k * (3 - 2 * play.k) : 0;
  const at = (id: string): Pt => {
    const a = (live?.pos ?? step.pos)[id];
    const b = next?.pos[id];
    return b ? [a[0] + (b[0] - a[0]) * ease, a[1] + (b[1] - a[1]) * ease] : a;
  };
  const prev = !play && i > 0 ? board.phases[i - 1] : null;
  const shapes = live?.shapes ?? step.shapes;
  const toks = board.toks.filter((t) => !step.hidden.includes(t.id));

  const steps = (
    <div className={cn("grid", show ? "surface grid-cols-5 landscape:grid-cols-1 landscape:content-center landscape:px-1 h-full" : "grid-cols-6")}>
      <IconCtl icon={ChevronLeft} label="Прошлый шаг" off={i === 0} onClick={() => go(i - 1)} />
      <span className="tnum grid h-11 place-items-center text-sm font-bold" aria-label={`Шаг ${i + 1} из ${last + 1}`}>
        {i + 1}/{last + 1}
      </span>
      <IconCtl icon={ChevronRight} label="Следующий шаг" off={i === last} onClick={() => go(i + 1)} />
      {!show && <IconCtl icon={Plus} label="Добавить шаг" onClick={addStep} />}
      <IconCtl icon={playing ? Square : Play} label={playing ? "Стоп" : "Проиграть шаги"} off={!last} on={playing} onClick={togglePlay} />
      <IconCtl icon={show ? Minimize2 : Maximize2} label={show ? "Выйти из показа" : "Показ на весь экран"} onClick={show ? () => setShow(false) : enterShow} />
    </div>
  );

  return (
    <div className="@container">
    <div
      className={cn(
        STAGE_PAGE,
        show
          ? "fixed inset-0 z-[60] !h-dvh bg-bg portrait:grid-rows-[minmax(0,1fr)_auto] landscape:grid-cols-[minmax(0,1fr)_auto]"
          : "portrait:grid-rows-[minmax(0,100cqw)_auto_minmax(auto,1fr)] landscape:grid-cols-[auto_minmax(0,1fr)_272px]",
      )}
    >
      <h1 className="sr-only">Коуч карта Wild Rift</h1>
      <MapStage
        ref={stage}
        className="order-1 landscape:order-2"
        label="Доска тренера: фишки и рисунки на карте"
        cursor={tool === "move" || show ? "grab" : "crosshair"}
        onDown={show ? undefined : onDown}
        onMove={onMove}
        onUp={onUp}
        onCancel={onCancel}
        overlay={
          <>
            {onKeep && !show && (
              <div className="surface absolute left-2 top-2 flex max-w-[calc(100%-4rem)] flex-wrap items-center gap-1 rounded-md px-2 py-1 text-sm">
                <span className="px-1 font-semibold">Чужая доска</span>
                <button type="button" onClick={onBack} className="press glass-ctl h-9 rounded-md px-3 text-txt-2">
                  К моей
                </button>
                <button type="button" onClick={() => onKeep(board)} className="press glass-ctl h-9 rounded-md px-3 text-txt-2">
                  Заменить мою
                </button>
              </div>
            )}
            {text && (
              <input
                autoFocus
                maxLength={60}
                aria-label="Подпись на карте"
                placeholder="Подпись"
                style={{ left: `clamp(4px, ${text.px[0] - 88}px, calc(100% - 180px))`, top: Math.max(4, text.px[1] - 22) }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") addText(e.currentTarget.value);
                  if (e.key === "Escape") setText(null);
                }}
                onBlur={(e) => addText(e.currentTarget.value)}
                className="surface absolute h-11 w-44 rounded-md border border-line-strong px-3 text-base text-txt outline-none"
              />
            )}
          </>
        }
      >
        <BoardDefs />
        {shapes.map((s) => s.kind === "zone" && <ShapeView key={s.id} s={s} />)}
        {prev &&
          toks.map((t) => {
            const [a, b] = [prev.pos[t.id], at(t.id)];
            return <Trail key={t.id} ax={a[0]} ay={a[1]} bx={b[0]} by={b[1]} team={t.team} />;
          })}
        {shapes.map((s) => s.kind !== "zone" && <ShapeView key={s.id} s={s} />)}
        {toks.map((t) => {
          const [x, y] = at(t.id);
          return <TokenView key={t.id} t={t} x={x} y={y} lift={live?.lift === t.id} />;
        })}
      </MapStage>

      {show ? (
        <div className="pb-safe order-2 landscape:order-3">{steps}</div>
      ) : (
        <>
          <div role="toolbar" aria-label="Инструменты" className="surface relative z-10 order-2 grid grid-cols-8 px-1 pt-1 landscape:order-1 landscape:grid-cols-1 landscape:content-center landscape:p-1">
            {TOOLS.map((x) => (
              <IconCtl key={x.k} icon={x.icon} label={x.label} hint={`${x.label} (${x.code})`} on={tool === x.k} onClick={() => setTool(x.k)} />
            ))}
            <IconCtl icon={Ellipsis} label="Ещё" on={menu} onClick={() => setMenu((m) => !m)} />
            {menu && (
              <div
                role="menu"
                className="absolute bottom-full right-2 mb-2 grid w-60 rounded-md border border-line-strong bg-[var(--c-pop)] p-1 shadow-pop landscape:bottom-auto landscape:left-full landscape:right-auto landscape:top-1/2 landscape:mb-0 landscape:ml-2 landscape:-translate-y-1/2"
              >
                {MENU.map((m) => (
                  <button
                    key={m.label}
                    type="button"
                    role="menuitem"
                    disabled={m.off}
                    onClick={() => {
                      setMenu(false);
                      m.run();
                    }}
                    className="press flex h-11 items-center gap-3 rounded-md px-3 text-left text-sm text-txt disabled:text-txt-3"
                  >
                    <m.icon className="size-4 shrink-0" />
                    {m.label}
                  </button>
                ))}
              </div>
            )}
          </div>
          <aside aria-label="Цвет, шаги и составы" className="surface scroll-thin order-3 flex min-h-0 flex-col overflow-y-auto px-1 pb-1 landscape:gap-3 landscape:px-1 landscape:py-3 short:gap-0 short:p-1">
            <div className="grid grid-cols-6">
              {(Object.keys(COLORS) as Color[]).map((c) => (
                <button key={c} type="button" aria-label={COLOR_NAMES[c]} aria-pressed={color === c} title={COLOR_NAMES[c]} onClick={() => setColor(c)} className="grid h-11 place-items-center">
                  <span className={cn("press grid size-9 place-items-center rounded-md", color === c ? "bg-txt" : "glass-ctl")}>
                    <span className="size-4 rounded-full ring-1 ring-black/40" style={{ background: COLORS[c] }} />
                  </span>
                </button>
              ))}
              <IconCtl icon={Undo2} label="Отменить" hint="Отменить (Ctrl+Z)" off={!canUndo} onClick={undo} />
              <IconCtl icon={Redo2} label="Вернуть" hint="Вернуть (Ctrl+Shift+Z)" off={!canRedo} onClick={redo} />
            </div>
            {steps}
            <div className="grid grid-cols-5 gap-1 landscape:grid-flow-col landscape:grid-cols-2 landscape:grid-rows-5">
              {board.toks.map((t) => {
                const name = t.champ ? (CHAMPION_BY_ID[t.champ] ? loc(CHAMPION_BY_ID[t.champ]) : t.champ) : null;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setPick(t.id)}
                    aria-label={`${t.team === "blue" ? "Синие" : "Красные"}: ${name ?? "выбрать чемпиона"}`}
                    className="press glass-ctl flex h-11 min-w-0 items-center justify-center gap-2 rounded-md px-1.5 text-txt-2 landscape:justify-start"
                    >
                    <span aria-hidden="true" className="h-5 w-[3px] shrink-0 rounded-full" style={{ background: t.team === "blue" ? COLORS.blue : COLORS.red }} />
                    <RoleIcon role={t.role} className="size-4" />
                    {t.champ ? <ChampAvatar id={t.champ} size={30} /> : <Plus className="size-4 text-txt-3" />}
                    <span className="hidden min-w-0 truncate text-xs landscape:block">{name}</span>
                  </button>
                );
              })}
            </div>
          </aside>
        </>
      )}
      {picked && (
        <EntityPickerDialog
          kind="champion"
          title={picked.team === "blue" ? "Чемпион синих" : "Чемпион красных"}
          value={heroes.find((c) => c.key === picked.champ)?.id ?? null}
          ids={freeIds}
          onPick={(id) => setChamp(heroes.find((c) => c.id === id)?.key ?? null)}
          onClose={() => setPick(null)}
          onClear={picked.champ ? () => setChamp(null) : undefined}
        />
      )}
    </div>
    </div>
  );
}
