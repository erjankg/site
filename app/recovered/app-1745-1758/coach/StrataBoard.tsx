// min: yS — «Коуч карта»: тактическая доска (страта) — фишки, рисование, фазы с анимацией, маршруты, шаринг, PNG, фуллскрин.
// localStorage: "wr-strata-v1" (доска), "wr-strata-layout" ("top" | "bottom"). Хэш: #coach?b=<encoded>.
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom"; // min: ra.createPortal
import { toast } from "sonner"; // min: ya (вызовы ya(), ya.success, ya.error, опция action)
import { cn } from "@/lib/utils"; // min: E
import { Button } from "@/components/ui/Button"; // min: Z
import { Card } from "@/components/ui/Card"; // min: q
import { Segmented } from "@/components/ui/Segmented"; // min: Xe
import { useIsCoarse } from "@/hooks/useIsCoarse"; // min: I5 — true на тач/мобилке (облегчённый режим доски)
import { round1 } from "@/lib/math"; // min: Hr
import { simplifyPath } from "@/lib/geometry"; // min: Dd — (pts, tolerance)
import { ROLE_LIST } from "@/data/roles"; // min: dt — [{ key, label }]
import { MapCanvas } from "./MapCanvas"; // min: C5 — ref: { svg, toClient(pt) }; props: lite, ariaLabel, cursor, onDown/onMove/onUp/onCancel, overlay
import { ShapeView } from "./ShapeView"; // min: qm — { s, sel?, draft? }
import { TokenView } from "./TokenView"; // min: xS — { t, p, sel }
import { TextEntry } from "./TextEntry"; // min: SS — { at, onDone(text) }
import { TokenChampPicker } from "./TokenChampPicker"; // min: Zm — { tok, taken, onPick, onClose }
import { TokenRoster } from "./TokenRoster"; // min: PS — { board, hidden, onPick, onHide }
import { MarkerDefs } from "./MarkerDefs"; // min: vS — определён сразу после этого модуля (вне диапазона)
import {
  UndoIcon, // min: Fu
  RedoIcon, // min: Qu
  TrashIcon, // min: ud
  ChampionsIcon, // min: yt
  PlusIcon, // min: qs
  CopyIcon, // min: zg
  XIcon, // min: In
  StopIcon, // min: Ci
  PlayIcon, // min: Di
  RotateIcon, // min: Vu
  MinimizeIcon, // min: Y2
  MaximizeIcon, // min: Ju
  ShareIcon, // min: ew
  ImageIcon, // min: J2
} from "@/components/icons";
import { useBoardHistory } from "./useBoardHistory"; // min: kS
import { encodeBoard, decodeBoard } from "./boardShare"; // min: fS, bS
import { computeRoute, positionAt, defaultWait, type Route } from "./routeTiming"; // min: dS, pS, lS
import { RouteLines } from "./RouteLines"; // min: cS
import { RoutePanel } from "./RoutePanel"; // min: uS
import {
  DRAW_COLORS, // min: Wn
  DRAW_COLOR_NAMES, // min: g0
  TOOLS, // min: Jo
  newBoard, // min: Wm
  BOARD_STORAGE_KEY, // min: Fm
  shortId, // min: Qo
  clampPt, // min: ps
  type Board,
  type Phase,
  type Shape,
} from "./strataConfig";

type Pt = [number, number];
type Gesture =
  | { t: "drag"; ids: string[]; shapeIds: string[]; start: Pt; moved: boolean; timer: number; tok: string }
  | { t: "lasso"; start: Pt; end: Pt }
  | { t: "draw"; shape: Shape }
  | { t: "erase" };

export function StrataBoard() {
  const { board, commit, undo, redo, canUndo, canRedo } = useBoardHistory<Board>(() => {
    try {
      const R = localStorage.getItem(BOARD_STORAGE_KEY);
      if (R) return JSON.parse(R);
    } catch {}
    return newBoard();
  });
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [tool, setTool] = useState("move");
  const [color, setColor] = useState("yellow");
  const [dash, setDash] = useState(false);
  const [head, setHead] = useState(true);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [preview, setPreview] = useState<Board | null>(null); // черновая доска во время жеста
  const [gesture, setGesture] = useState<Gesture | null>(null);
  const gestureRef = useRef<Gesture | null>(null);
  gestureRef.current = gesture;
  const [pickTok, setPickTok] = useState<string | null>(null);
  const [textAt, setTextAt] = useState<{ p: Pt; x: number; y: number } | null>(null);
  const [anim, setAnim] = useState<{ from: number; k: number } | null>(null);
  const canvasRef = useRef<any>(null);
  const [full, setFull] = useState(false);
  const [routeTok, setRouteTok] = useState<string | null>(null);
  const [routePlay, setRoutePlay] = useState(false);
  const [routeT, setRouteT] = useState(0);
  const [routeSpeed, setRouteSpeed] = useState(2);
  const [layout, setLayoutState] = useState(() => {
    try {
      return localStorage.getItem("wr-strata-layout") || "top";
    } catch {
      return "top";
    }
  });
  const setLayout = (R: string) => {
    setLayoutState(R);
    try {
      localStorage.setItem("wr-strata-layout", R);
    } catch {}
  };
  const enterFull = () => {
    setFull(true);
    document.documentElement.requestFullscreen?.().catch(() => {});
  };
  const rotate = async () => {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen?.();
      const z = screen.orientation as any;
      await z.lock?.(z.type.startsWith("portrait") ? "landscape" : "portrait");
    } catch {
      toast("Поверни телефон рукой — этот браузер не даёт сайту поворачивать экран");
    }
  };

  useEffect(() => {
    if (!full) {
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
      return;
    }
    const R = (z: KeyboardEvent) => z.key === "Escape" && setFull(false);
    const G = () => {
      if (!document.fullscreenElement) setFull(false);
    };
    document.addEventListener("keydown", R);
    document.addEventListener("fullscreenchange", G);
    return () => {
      document.removeEventListener("keydown", R);
      document.removeEventListener("fullscreenchange", G);
    };
  }, [full]);

  const wrapRef = useRef<HTMLDivElement>(null);
  const lite = useIsCoarse() && !full;
  const view = preview ?? board;
  const ph = view.phases[Math.min(phaseIdx, view.phases.length - 1)];

  // открыть доску из ссылки
  useEffect(() => {
    const R = location.hash.match(/[?&]b=([^&]+)/);
    if (R)
      decodeBoard(R[1]).then((G) => {
        if (G?.toks && G.phases?.length) {
          commit(G);
          setPhaseIdx(0);
          toast.success("Открыта доска из ссылки");
        }
      });
  }, [commit]);
  useEffect(() => {
    try {
      localStorage.setItem(BOARD_STORAGE_KEY, JSON.stringify(board));
    } catch {}
  }, [board]);
  useEffect(() => {
    if (phaseIdx > board.phases.length - 1) setPhaseIdx(board.phases.length - 1);
  }, [board.phases.length, phaseIdx]);

  // min: he — заменить текущую фазу
  const updatePhase = (R: Board, G: (p: Phase) => Phase): Board => ({
    ...R,
    phases: R.phases.map((L, z) => (z === phaseIdx ? G(L) : L)),
  });

  // min: Vt
  const onDown = (R: Pt, G: PointerEvent): boolean => {
    if (anim) return false;
    const L = (G.target as Element).closest("[data-tok],[data-shape]");
    const tokId = L?.getAttribute("data-tok") ?? null;
    const shapeId = L?.getAttribute("data-shape") ?? null;

    if (tool === "route") {
      if (tokId) return setRouteTok(routeTok === tokId ? null : tokId), true;
      if (!routeTok) return toast("Сначала нажми фишку, чей маршрут"), true;
      const Y = clampPt(R);
      commit(
        updatePhase(board, (de) => {
          const fe: Route = de.routes?.[routeTok] ?? { pts: [], waits: [], boots: 0, bonusPct: 0 };
          return {
            ...de,
            routes: { ...(de.routes ?? {}), [routeTok]: { ...fe, pts: [...fe.pts, Y], waits: [...fe.waits, defaultWait(Y)] } },
          };
        }),
      );
      return true;
    }

    if (tool === "move") {
      if (tokId || shapeId) {
        const Y = (tokId ?? shapeId)!;
        let de = new Set(sel);
        if (G.shiftKey) de.has(Y) ? de.delete(Y) : de.add(Y);
        else if (!de.has(Y)) de = new Set([Y]);
        setSel(de);
        const toks = [...de].filter((id) => view.toks.some((t) => t.id === id));
        const shapes = [...de].filter((id) => ph.shapes.some((s) => s.id === id));
        // долгое нажатие (480 мс без движения) — добавить к выбранным
        const timer = window.setTimeout(() => {
          const ht = gestureRef.current;
          if (ht && ht.t === "drag" && !ht.moved) {
            setSel((prev) => {
              const n = new Set(prev);
              n.add(Y);
              return n;
            });
            navigator.vibrate?.(15);
            setGesture(null);
            setPreview(null);
          }
        }, 480);
        setGesture({ t: "drag", ids: toks, shapeIds: shapes, start: R, moved: false, timer, tok: Y });
        setPreview(board);
        return true;
      }
      if (!G.shiftKey) setSel(new Set());
      return false;
    }

    if (tool === "select") {
      if (tokId || shapeId) {
        const Y = (tokId ?? shapeId)!;
        setSel((de) => {
          const fe = new Set(de);
          fe.has(Y) ? fe.delete(Y) : fe.add(Y);
          return fe;
        });
        return true;
      }
      setGesture({ t: "lasso", start: R, end: R });
      return true;
    }

    if (tool === "erase") {
      if (shapeId) commit(updatePhase(board, (Y) => ({ ...Y, shapes: Y.shapes.filter((de) => de.id !== shapeId) })));
      setPreview(null);
      setGesture({ t: "erase" });
      return true;
    }

    if (tool === "ward") {
      commit(
        updatePhase(board, (Y) => ({
          ...Y,
          shapes: [...Y.shapes, { id: shortId(), kind: "ward", pts: [clampPt(R)], color }],
        })),
      );
      return true;
    }

    if (tool === "text") {
      const Y = wrapRef.current!.getBoundingClientRect();
      const [de, fe] = canvasRef.current.toClient(R);
      setTextAt({ p: clampPt(R), x: de - Y.left, y: fe - Y.top });
      return true;
    }

    const kind = tool === "arrow" ? "arrow" : tool === "zone" ? "zone" : "pen";
    setGesture({
      t: "draw",
      shape: {
        id: shortId(),
        kind,
        pts: kind === "arrow" ? [R, R] : [R],
        color: tool === "zone" && color === "yellow" ? "red" : color,
        dash: kind !== "zone" ? dash : undefined,
        head: kind === "pen" ? head : undefined,
      },
    });
    return true;
  };

  // min: Wr
  const onMove = (R: Pt, G: PointerEvent) => {
    const y = gesture;
    if (!y) return;
    if (y.t === "drag") {
      const z: Pt = [R[0] - y.start[0], R[1] - y.start[1]];
      if (!y.moved && Math.hypot(z[0], z[1]) < 0.8) return;
      if (!y.moved) {
        window.clearTimeout(y.timer);
        setGesture({ ...y, moved: true });
      }
      const F = board.phases[phaseIdx];
      setPreview(
        updatePhase(board, (se) => ({
          ...se,
          pos: {
            ...se.pos,
            ...Object.fromEntries(y.ids.map((Y) => [Y, clampPt([F.pos[Y][0] + z[0], F.pos[Y][1] + z[1]])])),
          },
          shapes: se.shapes.map((Y) =>
            y.shapeIds.includes(Y.id) ? { ...Y, pts: Y.pts.map(([de, fe]) => [round1(de + z[0]), round1(fe + z[1])] as Pt) } : Y,
          ),
        })),
      );
    } else if (y.t === "lasso") setGesture({ ...y, end: R });
    else if (y.t === "draw") {
      const z = y.shape;
      if (z.kind === "arrow") setGesture({ t: "draw", shape: { ...z, pts: [z.pts[0], R] } });
      else {
        const F = z.pts[z.pts.length - 1];
        if (Math.hypot(R[0] - F[0], R[1] - F[1]) > 0.4) setGesture({ t: "draw", shape: { ...z, pts: [...z.pts, R] } });
      }
    } else if (y.t === "erase") {
      const z = document.elementFromPoint(G.clientX, G.clientY)?.closest("[data-shape]");
      const F = z?.getAttribute("data-shape");
      if (F) setPreview(updatePhase(preview ?? board, (Y) => ({ ...Y, shapes: Y.shapes.filter((de) => de.id !== F) })));
    }
  };

  // min: Ot
  const onUp = () => {
    const y = gesture;
    if (!y) return;
    if (y.t === "drag") {
      window.clearTimeout(y.timer);
      if (y.moved && preview) commit(preview);
    } else if (y.t === "lasso") {
      const [x0, x1] = [Math.min(y.start[0], y.end[0]), Math.max(y.start[0], y.end[0])];
      const [y0, y1] = [Math.min(y.start[1], y.end[1]), Math.max(y.start[1], y.end[1])];
      const F = view.toks
        .filter((se) => !ph.hidden.includes(se.id))
        .filter((se) => {
          const [Y, de] = ph.pos[se.id];
          return Y >= x0 && Y <= x1 && de >= y0 && de <= y1;
        })
        .map((se) => se.id);
      setSel(new Set(F));
      if (F.length) {
        setTool("move");
        toast(`Выбрано: ${F.length}. Тяни любую — поедут все`);
      }
    } else if (y.t === "draw") {
      const R = y.shape;
      const ok =
        R.kind === "arrow" ? Math.hypot(R.pts[1][0] - R.pts[0][0], R.pts[1][1] - R.pts[0][1]) > 1.5 : R.pts.length > 2;
      if (ok)
        commit(
          updatePhase(board, (L) => ({
            ...L,
            shapes: [
              ...L.shapes,
              { ...R, pts: (R.kind === "arrow" ? R.pts : simplifyPath(R.pts, R.kind === "zone" ? 0.5 : 0.3)).map(clampPt) },
            ],
          })),
        );
    } else if (y.t === "erase" && preview) commit(preview);
    setPreview(null);
    setGesture(null);
  };

  // min: Fr
  const onCancel = () => {
    if (gesture?.t === "drag") window.clearTimeout(gesture.timer);
    setPreview(null);
    setGesture(null);
  };

  // min: Za — убрать выбранное (рисунки удаляются, фишки скрываются в фазе)
  const removeSelected = useCallback(() => {
    if (!sel.size) return;
    commit(
      updatePhase(board, (R) => ({
        ...R,
        shapes: R.shapes.filter((G) => !sel.has(G.id)),
        hidden: [...new Set([...R.hidden, ...[...sel].filter((G) => board.toks.some((L) => L.id === G))])],
      })),
    );
    setSel(new Set());
  }, [sel, board, phaseIdx]);

  // min: _a — новая фаза после текущей (copyShapes — с копией рисунков)
  const addPhase = (copyShapes: boolean) => {
    const G = board.phases[phaseIdx];
    const L: Phase = {
      pos: { ...G.pos },
      hidden: [...G.hidden],
      shapes: copyShapes ? G.shapes.map((z) => ({ ...z, id: shortId() })) : [],
      title: "",
    };
    commit({ ...board, phases: [...board.phases.slice(0, phaseIdx + 1), L, ...board.phases.slice(phaseIdx + 1)] });
    setPhaseIdx(phaseIdx + 1);
  };
  // min: mo
  const deletePhase = () => {
    if (board.phases.length < 2) return;
    commit({ ...board, phases: board.phases.filter((_, G) => G !== phaseIdx) });
    setPhaseIdx(Math.max(0, phaseIdx - 1));
  };
  // min: ct
  const clearShapes = () => commit(updatePhase(board, (R) => ({ ...R, shapes: [] })));
  // min: ut
  const selectTeam = (team: string) => {
    setSel(new Set(board.toks.filter((G) => G.team === team && !ph.hidden.includes(G.id)).map((G) => G.id)));
    setTool("move");
  };
  // min: un
  const toggleHidden = (id: string) =>
    commit(
      updatePhase(board, (G) => ({
        ...G,
        hidden: G.hidden.includes(id) ? G.hidden.filter((L) => L !== id) : [...G.hidden, id],
      })),
    );
  // min: ho
  const setTokChamp = (id: string, champ: string | null) =>
    commit({ ...board, toks: board.toks.map((L) => (L.id === id ? { ...L, champ } : L)) });

  // min: xl
  const share = async () => {
    const R = await encodeBoard(board);
    const G = `${location.origin}${location.pathname}#coach?b=${R}`;
    try {
      if (navigator.share && matchMedia("(pointer: coarse)").matches)
        await navigator.share({ title: "Страта · pro-wildrift", url: G });
      else {
        await navigator.clipboard.writeText(G);
        toast.success("Ссылка скопирована — у всех откроется так же");
      }
    } catch {}
  };

  // min: la — экспорт текущей фазы в PNG 1600×1600 с подписью
  const exportPng = async () => {
    const R: SVGSVGElement | undefined = canvasRef.current?.svg;
    if (!R) return;
    const G = R.cloneNode(true) as SVGSVGElement;
    G.setAttribute("viewBox", "0 0 100 100");
    G.setAttribute("width", "1600");
    G.setAttribute("height", "1600");
    G.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    const L = new XMLSerializer().serializeToString(G);
    const z = new Image();
    z.onload = () => {
      const se = document.createElement("canvas");
      se.width = se.height = 1600;
      const Y = se.getContext("2d")!;
      Y.drawImage(z, 0, 0);
      Y.font = "600 28px system-ui";
      Y.fillStyle = "rgba(255,255,255,.55)";
      Y.fillText("pro-wildrift.com · страта" + (ph.title ? ` · ${ph.title}` : ""), 28, 1572);
      se.toBlob((de) => {
        if (!de) return;
        const fe = document.createElement("a");
        fe.href = URL.createObjectURL(de);
        fe.download = `strata-${phaseIdx + 1}.png`;
        fe.click();
        setTimeout(() => URL.revokeObjectURL(fe.href), 2e3);
      });
    };
    z.onerror = () => toast.error("Картинка не собралась: иконки чемпионов с чужого сервера");
    z.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(L);
  };

  // проигрывание фаз: 1300 мс переход, пауза 450 мс
  useEffect(() => {
    if (!anim) return;
    let R = 0;
    const G = performance.now();
    const L = anim.from;
    const z = (F: number) => {
      const se = Math.min(1, (F - G) / 1300);
      setAnim({ from: L, k: se });
      if (se < 1) R = requestAnimationFrame(z);
      else if (L + 1 < board.phases.length - 1) {
        setPhaseIdx(L + 1);
        window.setTimeout(() => setAnim({ from: L + 1, k: 0 }), 450);
      } else {
        setPhaseIdx(L + 1);
        setAnim(null);
      }
    };
    R = requestAnimationFrame(z);
    return () => cancelAnimationFrame(R);
  }, [anim?.from]);

  // min: mn
  const togglePlayPhases = () => {
    if (anim) {
      setAnim(null);
      return;
    }
    if (board.phases.length < 2) {
      toast("Добавь вторую фазу — и фишки поедут");
      return;
    }
    setPhaseIdx(0);
    setAnim({ from: 0, k: 0 });
  };

  // горячие клавиши
  useEffect(() => {
    const R = (G: KeyboardEvent) => {
      const L = document.activeElement?.tagName;
      if (L === "INPUT" || L === "TEXTAREA") return;
      if ((G.ctrlKey || G.metaKey) && G.key.toLowerCase() === "z") {
        G.preventDefault();
        G.shiftKey ? redo() : undo();
        return;
      }
      if ((G.ctrlKey || G.metaKey) && G.key.toLowerCase() === "y") {
        G.preventDefault();
        redo();
        return;
      }
      if (G.key === "Delete" || G.key === "Backspace") {
        removeSelected();
        return;
      }
      if (G.key === "Escape") {
        setSel(new Set());
        return;
      }
      const z = TOOLS.find((se) => se.key.toLowerCase() === G.key.toLowerCase());
      if (z && !G.ctrlKey && !G.metaKey) setTool(z.k);
    };
    window.addEventListener("keydown", R);
    return () => window.removeEventListener("keydown", R);
  }, [undo, redo, removeSelected]);

  // min: go — позиции фишек с учётом анимации фаз (easeInOutQuad)
  const animPos = useMemo(() => {
    if (!anim) return ph.pos;
    const R = board.phases[anim.from].pos;
    const G = board.phases[anim.from + 1]?.pos ?? R;
    const L = anim.k < 0.5 ? 2 * anim.k * anim.k : 1 - Math.pow(-2 * anim.k + 2, 2) / 2;
    return Object.fromEntries(
      Object.keys(R).map((F) => [
        F,
        [R[F][0] + ((G[F] ?? R[F])[0] - R[F][0]) * L, R[F][1] + ((G[F] ?? R[F])[1] - R[F][1]) * L] as Pt,
      ]),
    );
  }, [anim, ph.pos, board.phases]);
  const shownShapes = anim ? board.phases[anim.from].shapes : ph.shapes; // min: Sl
  const shownHidden = anim ? board.phases[anim.from].hidden : ph.hidden; // min: Wt

  // min: Dn — рассчитанные маршруты фазы
  const routes = useMemo(
    () =>
      Object.entries(ph.routes ?? {})
        .filter(([R, G]) => G.pts.length && ph.pos[R])
        .map(([R, G]) => {
          const L = view.toks.find((z) => z.id === R)!;
          return { id: R, team: L.team, c: computeRoute(ph.pos[R], G, L.champ) };
        }),
    [ph.routes, ph.pos, view.toks],
  );
  const maxT = Math.max(0, ...routes.map((R) => R.c.total)); // min: mt

  useEffect(() => {
    if (!routePlay) return;
    let R = 0;
    let G = performance.now();
    const L = (z: number) => {
      const F = ((z - G) / 1e3) * routeSpeed;
      G = z;
      setRouteT((se) => {
        const Y = se + F;
        return Y >= maxT ? (setRoutePlay(false), maxT) : Y;
      });
      R = requestAnimationFrame(L);
    };
    R = requestAnimationFrame(L);
    return () => cancelAnimationFrame(R);
  }, [routePlay, routeSpeed, maxT]);

  const showRoutes = (tool === "route" || routePlay || routeT > 0) && !anim; // min: Ft
  const tokPos =
    showRoutes && routeT > 0
      ? { ...animPos, ...Object.fromEntries(routes.map((R) => [R.id, positionAt(R.c, routeT)])) }
      : animPos; // min: Nn
  // min: Yr
  const setRoute = (id: string, r: Route | null) =>
    commit(
      updatePhase(board, (L) => {
        const z = { ...(L.routes ?? {}) };
        if (r && r.pts.length) z[id] = r;
        else delete z[id];
        return { ...L, routes: z };
      }),
    );
  const cursor = tool === "move" ? "default" : tool === "erase" ? "cell" : tool === "text" ? "text" : "crosshair"; // min: Gn
  const curTool = TOOLS.find((R) => R.k === tool)!; // min: Ao

  // min: Kr — панель инструментов (десктоп / мобилка в Card)
  const toolsPanel = (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-3 gap-1.5" role="toolbar" aria-label="Инструменты доски">
        {TOOLS.map((R) => (
          <button
            key={R.k}
            type="button"
            aria-pressed={tool === R.k}
            title={`${R.label} (${R.key}) — ${R.hint}`}
            onClick={() => setTool(R.k)}
            className={cn(
              "press flex h-14 flex-col items-center justify-center gap-0.5 rounded-md border text-[12px] font-medium",
              tool === R.k
                ? "border-transparent bg-txt text-txt-inv"
                : "glass-ctl border-line-strong text-txt-2 hover:text-txt",
            )}
          >
            <R.icon className="size-5" />
            {R.label}
          </button>
        ))}
      </div>
      <p className="min-h-[2.5em] text-sm text-txt-3">{curTool.hint}</p>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1.5" role="radiogroup" aria-label="Цвет">
          {Object.keys(DRAW_COLORS).map((R) => (
            <button
              key={R}
              type="button"
              role="radio"
              aria-checked={color === R}
              aria-label={DRAW_COLOR_NAMES[R]}
              title={DRAW_COLOR_NAMES[R]}
              onClick={() => setColor(R)}
              className={cn(
                "press grid size-9 place-items-center rounded-sm border coarse:size-10",
                color === R ? "border-txt" : "border-line-strong glass-ctl",
              )}
            >
              <span className="size-4 rounded-[4px]" style={{ background: DRAW_COLORS[R] }} />
            </button>
          ))}
        </div>
        <button
          type="button"
          aria-pressed={dash}
          onClick={() => setDash(!dash)}
          title="Пунктир: «план», сплошная: «делаем»"
          className={cn(
            "press h-9 rounded-sm border px-2.5 text-sm coarse:h-10",
            dash ? "border-transparent bg-txt text-txt-inv" : "glass-ctl border-line-strong text-txt-2",
          )}
        >
          Пунктир
        </button>
        <button
          type="button"
          aria-pressed={head}
          onClick={() => setHead(!head)}
          title="Наконечник у пути"
          className={cn(
            "press h-9 rounded-sm border px-2.5 text-sm coarse:h-10",
            head ? "border-transparent bg-txt text-txt-inv" : "glass-ctl border-line-strong text-txt-2",
          )}
        >
          Наконечник
        </button>
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        <Button variant="secondary" size="sm" onClick={undo} disabled={!canUndo} aria-label="Отменить (Ctrl+Z)" title="Отменить (Ctrl+Z)">
          <UndoIcon />
        </Button>
        <Button variant="secondary" size="sm" onClick={redo} disabled={!canRedo} aria-label="Вернуть (Ctrl+Shift+Z)" title="Вернуть">
          <RedoIcon />
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={removeSelected}
          disabled={!sel.size}
          aria-label="Убрать выбранное (Delete)"
          title="Убрать выбранное (Delete)"
        >
          <TrashIcon />
        </Button>
        <Button variant="ghost" size="sm" onClick={clearShapes} disabled={!ph.shapes.length} title="Стереть все рисунки фазы">
          Стереть
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        <Button variant="secondary" size="sm" onClick={() => selectTeam("blue")}>
          <ChampionsIcon className="text-blue" /> Все синие
        </Button>
        <Button variant="secondary" size="sm" onClick={() => selectTeam("red")}>
          <ChampionsIcon className="text-red" /> Все красные
        </Button>
      </div>
      <p className="tnum min-h-[1.5em] text-sm text-txt-2">
        {sel.size ? `Выбрано: ${sel.size} — тяни любую, поедут все` : "Ничего не выбрано"}
      </p>
    </div>
  );

  // min: qr — панель фаз
  const phasesPanel = (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-1.5">
        {board.phases.map((_, G) => (
          <button
            key={G}
            type="button"
            aria-pressed={phaseIdx === G}
            onClick={() => {
              setAnim(null);
              setPhaseIdx(G);
              setSel(new Set());
            }}
            className={cn(
              "press tnum h-10 min-w-10 rounded-sm border px-2 font-semibold",
              phaseIdx === G ? "border-transparent bg-txt text-txt-inv" : "glass-ctl border-line-strong text-txt-2",
            )}
          >
            {G + 1}
          </button>
        ))}
        <Button variant="secondary" size="sm" className="h-10" onClick={() => addPhase(false)} title="Новая фаза: фишки там же, рисунки чистые">
          <PlusIcon /> Фаза
        </Button>
        <Button variant="ghost" size="sm" className="h-10" onClick={() => addPhase(true)} title="Копия фазы вместе с рисунками" aria-label="Копия фазы">
          <CopyIcon />
        </Button>
        {board.phases.length > 1 && (
          <Button variant="ghost" size="sm" className="h-10" onClick={deletePhase} aria-label="Удалить фазу" title="Удалить фазу">
            <XIcon />
          </Button>
        )}
        <Button variant="secondary" size="sm" className="ml-auto h-10" onClick={togglePlayPhases}>
          {anim ? (
            <>
              <StopIcon /> Стоп
            </>
          ) : (
            <>
              <PlayIcon /> Проиграть
            </>
          )}
        </Button>
      </div>
      <input
        key={phaseIdx}
        defaultValue={ph.title ?? ""}
        placeholder={`Фаза ${phaseIdx + 1}: подпись (напр. «6:00 — сетап дракона»)`}
        onBlur={(R) => {
          if ((ph.title ?? "") !== R.target.value)
            commit(updatePhase(board, (G) => ({ ...G, title: R.target.value.slice(0, 80) })));
        }}
        className="glass-ctl h-10 w-full rounded-sm border border-line-strong px-3 text-base placeholder:text-txt-3"
      />
    </div>
  );

  // min: Yt — сама доска
  const boardEl = (
    <div
      ref={wrapRef}
      className={cn(
        "relative mx-auto",
        full
          ? "aspect-square portrait:w-full portrait:max-w-[min(100%,calc(100dvh-210px))] landscape:h-full landscape:max-h-full"
          : "w-full max-w-[min(100%,calc(100dvh-var(--sticky-top)-40px))] short:max-w-[calc(100dvh-24px)]",
      )}
    >
      <MapCanvas
        ref={canvasRef}
        lite={lite}
        ariaLabel="Тактическая доска"
        cursor={cursor}
        onDown={onDown}
        onMove={onMove}
        onUp={onUp}
        onCancel={onCancel}
        overlay={
          ph.title ? (
            <div className="pointer-events-none absolute left-2 top-2 max-w-[70%] truncate rounded-sm bg-black/60 px-2 py-1 text-sm font-semibold">
              {phaseIdx + 1}. {ph.title}
            </div>
          ) : null
        }
      >
        <MarkerDefs />
        {shownShapes.map((R) => (
          <ShapeView key={R.id} s={R} sel={sel.has(R.id)} />
        ))}
        {gesture?.t === "draw" && <ShapeView s={gesture.shape} draft />}
        {showRoutes && <RouteLines routes={routes} active={routeTok} />}
        {view.toks
          .filter((R) => !shownHidden.includes(R.id))
          .map((R) => (
            <TokenView key={R.id} t={R} p={tokPos[R.id]} sel={sel.has(R.id) || (tool === "route" && routeTok === R.id)} />
          ))}
        {gesture?.t === "lasso" && (
          <rect
            x={Math.min(gesture.start[0], gesture.end[0])}
            y={Math.min(gesture.start[1], gesture.end[1])}
            width={Math.abs(gesture.end[0] - gesture.start[0])}
            height={Math.abs(gesture.end[1] - gesture.start[1])}
            fill="rgb(255 255 255 / 0.06)"
            stroke="white"
            strokeWidth="0.25"
            strokeDasharray="1 0.6"
          />
        )}
      </MapCanvas>
      {textAt && (
        <TextEntry
          at={textAt}
          onDone={(R: string) => {
            if (R.trim())
              commit(
                updatePhase(board, (G) => ({
                  ...G,
                  shapes: [...G.shapes, { id: shortId(), kind: "text", pts: [textAt.p], color, text: R.trim().slice(0, 60) }],
                })),
              );
            setTextAt(null);
          }}
        />
      )}
    </div>
  );

  // min: Ta — класс квадратной кнопки компактной панели (фуллскрин)
  const cBtn = (on: boolean) =>
    cn(
      "press grid h-11 place-items-center rounded-md border",
      on ? "border-transparent bg-txt text-txt-inv" : "glass-ctl border-line-strong text-txt-2",
    );

  // min: Zr — компактная панель для фуллскрина
  const compactBar = (
    <div className="flex flex-col gap-1.5">
      <div className="grid grid-cols-9 gap-1">
        {TOOLS.map((R) => (
          <button
            key={R.k}
            type="button"
            aria-pressed={tool === R.k}
            aria-label={R.label}
            title={R.label}
            onClick={() => setTool(R.k)}
            className={cBtn(tool === R.k)}
          >
            <R.icon className="size-5" />
          </button>
        ))}
      </div>
      <div className="grid grid-cols-8 gap-1">
        {Object.keys(DRAW_COLORS).map((R) => (
          <button
            key={R}
            type="button"
            role="radio"
            aria-checked={color === R}
            aria-label={DRAW_COLOR_NAMES[R]}
            onClick={() => setColor(R)}
            className={cn(
              "press grid h-11 place-items-center rounded-md border",
              color === R ? "border-txt" : "glass-ctl border-line-strong",
            )}
          >
            <span className="size-4 rounded-[4px]" style={{ background: DRAW_COLORS[R] }} />
          </button>
        ))}
        <button type="button" aria-pressed={dash} aria-label="Пунктир" onClick={() => setDash(!dash)} className={cBtn(dash)}>
          <span className="w-5 border-t-2 border-dashed border-current" />
        </button>
        <button type="button" aria-label="Отменить" onClick={undo} disabled={!canUndo} className={cn(cBtn(false), "disabled:opacity-40")}>
          <UndoIcon className="size-5" />
        </button>
        <button type="button" aria-label="Вернуть" onClick={redo} disabled={!canRedo} className={cn(cBtn(false), "disabled:opacity-40")}>
          <RedoIcon className="size-5" />
        </button>
        <button
          type="button"
          aria-label="Убрать выбранное"
          onClick={removeSelected}
          disabled={!sel.size}
          className={cn(cBtn(false), "disabled:opacity-40")}
        >
          <TrashIcon className="size-5" />
        </button>
      </div>
      <div className="flex items-center gap-1">
        <button type="button" onClick={() => selectTeam("blue")} className={cn(cBtn(false), "px-2.5 text-sm")}>
          <span className="inline-flex items-center gap-1">
            <ChampionsIcon className="size-4 text-blue" />
            Синие
          </span>
        </button>
        <button type="button" onClick={() => selectTeam("red")} className={cn(cBtn(false), "px-2.5 text-sm")}>
          <span className="inline-flex items-center gap-1">
            <ChampionsIcon className="size-4 text-red" />
            Красные
          </span>
        </button>
        <div className="ml-auto flex items-center gap-1">
          {board.phases.map((_, G) => (
            <button
              key={G}
              type="button"
              aria-pressed={phaseIdx === G}
              onClick={() => {
                setAnim(null);
                setPhaseIdx(G);
              }}
              className={cn(cBtn(phaseIdx === G), "tnum w-11 font-semibold")}
            >
              {G + 1}
            </button>
          ))}
          <button type="button" aria-label="Новая фаза" onClick={() => addPhase(false)} className={cn(cBtn(false), "w-11")}>
            <PlusIcon className="size-5" />
          </button>
          <button
            type="button"
            aria-label={anim ? "Стоп" : "Проиграть фазы"}
            onClick={togglePlayPhases}
            className={cn(cBtn(!!anim), "w-11")}
          >
            {anim ? <StopIcon className="size-5" /> : <PlayIcon className="size-5" />}
          </button>
        </div>
      </div>
      <p className="tnum truncate text-sm text-txt-3">{sel.size ? `Выбрано: ${sel.size} — тяни любую` : curTool.hint}</p>
    </div>
  );

  const champPicker: ReactNode =
    pickTok && (
      <TokenChampPicker
        tok={board.toks.find((R) => R.id === pickTok)}
        taken={board.toks.map((R) => R.champ).filter(Boolean)}
        onPick={(R: string) => {
          setTokChamp(pickTok, R);
          setPickTok(null);
        }}
        onClose={() => setPickTok(null)}
      />
    );

  if (full)
    return createPortal(
      <div
        className="fixed inset-0 z-[70] flex gap-2 bg-[rgb(9_11_14)] p-2 pb-safe portrait:flex-col landscape:flex-row"
        role="dialog"
        aria-label="Доска во весь экран"
      >
        <div className="flex min-h-0 min-w-0 items-center justify-center portrait:w-full landscape:h-full">{boardEl}</div>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col gap-2">
          <div className="flex items-center gap-2">
            <span className="min-w-0 flex-1 truncate font-display font-bold">
              Страта{ph.title ? ` · ${ph.title}` : ""}
            </span>
            <Button variant="secondary" size="sm" onClick={rotate} title="Повернуть экран (Android)">
              <RotateIcon /> Повернуть
            </Button>
            <Button variant="secondary" size="icon-sm" aria-label="Выйти из полноэкранного режима" onClick={() => setFull(false)}>
              <MinimizeIcon />
            </Button>
          </div>
          {compactBar}
          {champPicker}
        </div>
      </div>,
      document.body,
    );

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px] short:grid-cols-[minmax(0,1fr)_320px]">
      <div className="flex min-w-0 flex-col gap-3">
        {lite ? (
          <>
            {boardEl}
            <div className="grid grid-cols-[1fr_auto] gap-2">
              <Button variant="primary" onClick={enterFull}>
                <MaximizeIcon /> Редактировать доску
              </Button>
              <Button variant="secondary" onClick={rotate}>
                <RotateIcon /> Повернуть
              </Button>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-2 lg:hidden short:hidden">
              <Segmented
                size="sm"
                label="Раскладка"
                value={layout}
                onChange={setLayout}
                options={[
                  { value: "top", label: "Панель сверху" },
                  { value: "bottom", label: "Панель снизу" },
                ]}
              />
              <Button variant="secondary" size="sm" className="ml-auto" onClick={enterFull}>
                <MaximizeIcon /> Во весь экран
              </Button>
            </div>
            {layout === "top" && (
              <div className="lg:hidden short:hidden">
                <Card>{toolsPanel}</Card>
              </div>
            )}
            {boardEl}
            {layout === "bottom" && (
              <div className="lg:hidden short:hidden">
                <Card>{toolsPanel}</Card>
              </div>
            )}
          </>
        )}
        <div className="lg:hidden short:hidden">
          <Card>{phasesPanel}</Card>
        </div>
      </div>
      <div className="flex flex-col gap-4">
        <div className="hidden lg:block short:block">
          <Card>{toolsPanel}</Card>
        </div>
        <div className="hidden lg:block short:block">
          <Card title="Фазы" subtitle="Фишки переходят в новую фазу. «Проиграть» — едут по очереди.">
            {phasesPanel}
          </Card>
        </div>
        {(tool === "route" || routes.length > 0) &&
          (() => {
            const R = routeTok ? board.toks.find((Y) => Y.id === routeTok) : null;
            const G = routeTok ? ph.routes?.[routeTok] ?? null : null;
            const L = routeTok ? routes.find((Y) => Y.id === routeTok)?.c ?? null : null;
            return (
              <RoutePanel
                tokLabel={
                  R ? `${R.team === "blue" ? "Синие" : "Красные"} · ${ROLE_LIST.find((Y) => Y.key === R.role)?.label}` : ""
                }
                champ={R?.champ ?? null}
                team={R?.team ?? "blue"}
                route={G}
                comp={L}
                onChange={(Y) => routeTok && setRoute(routeTok, Y)}
                onClear={() => routeTok && setRoute(routeTok, null)}
                play={routePlay}
                onPlay={() => {
                  if (routePlay) setRoutePlay(false);
                  else {
                    if (routeT >= maxT) setRouteT(0);
                    setRoutePlay(true);
                  }
                }}
                onReset={() => {
                  setRoutePlay(false);
                  setRouteT(0);
                }}
                t={routeT}
                speed={routeSpeed}
                setSpeed={setRouteSpeed}
                hasRoutes={routes.length > 0}
              />
            );
          })()}
        <TokenRoster board={board} hidden={ph.hidden} onPick={setPickTok} onHide={toggleHidden} />
        <div className="grid grid-cols-2 gap-2">
          <Button variant="primary" onClick={share}>
            <ShareIcon /> Поделиться
          </Button>
          <Button variant="secondary" onClick={exportPng}>
            <ImageIcon /> Картинка
          </Button>
        </div>
        <Button
          variant="ghost"
          onClick={() => {
            commit(newBoard());
            setPhaseIdx(0);
            setSel(new Set());
            toast("Новая доска", { action: { label: "Отменить", onClick: () => undo() } });
          }}
        >
          Новая доска
        </Button>
      </div>
      {champPicker}
    </div>
  );
}
