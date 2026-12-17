// Tactics board "Страта" (used by the coach page). min: yS. Bundle lines ~1757–1762.
// Features: tokens drag (multi-select via long-press / shift / lasso), drawing tools (arrow, pen, zone, ward, text, eraser),
// route tool with wall-avoiding pathfinding + timing playback, phases with animated playback, undo/redo,
// share link (#coach?b=…), PNG export, fullscreen editor (mobile), keyboard shortcuts.
// localStorage: "wr-strata-v1" (board JSON), "wr-strata-layout" ("top" | "bottom").
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom"; // min: ra
import { toast } from "sonner"; // min: ya
// Lucide names guessed from usage (min names in comments)
import { Pause as Square, Play, Undo2, Redo2, Trash2, Users, Plus, Copy, X, RotateCw, Minimize2, Maximize2, Share2, ImageDown, ChevronDown } from "lucide-react"; // min: Ci, Di, Fu, Qu, ud, yt, qs, zg, In, Vu, Y2, Ju, ew, J2
import { Button } from "@/components/ui/button"; // min: Z
import { Panel as Card } from "@/components/Panel"; // min: q
import { SegmentedControl } from "@/components/SegmentedControl"; // min: Xe
import { cn } from "@/lib/utils"; // min: E
import { round1, simplify } from "@/map/mapModel"; // min: Hr, Dd
import { MapCanvas, type MapHandle } from "@/map/MapCanvas"; // min: C5
import { usePhonePortrait } from "@/hooks/usePhonePortrait"; // min: I5
import { ROLES } from "@/data/roles"; // min: dt
import { BOARD_STORAGE_KEY, LAYOUT_STORAGE_KEY, DRAW_COLORS, DRAW_COLOR_LABELS, TOOLS, newBoard, uid, clampPt, type Board, type Phase, type Shape, type ShapeColor, type ToolKey } from "./boardConfig"; // min: Fm, Wn, g0, Jo, Wm, Qo, ps
import { encodeBoard, decodeBoard } from "./shareCodec"; // min: fS, bS
import { useBoardHistory } from "./useBoardHistory"; // min: kS
import { computeRoute, defaultWait, positionAt, type Route } from "./routeSim"; // min: dS, lS, pS
import { RouteOverlay, type BoardRoute } from "./RouteOverlay"; // min: cS
import { RoutePanel } from "./RoutePanel"; // min: uS
import { BoardDefs } from "./BoardDefs"; // min: vS
import { ShapeView } from "./ShapeView"; // min: qm
import { BoardToken } from "./BoardToken"; // min: xS
import { BoardTextInput } from "./BoardTextInput"; // min: SS
import { RosterPanel } from "./RosterPanel"; // min: PS
import { ChampPickerModal } from "./ChampPickerModal"; // min: Zm
import { type Pt } from "./navGrid";

type Gesture =
  | { t: "drag"; ids: string[]; shapeIds: string[]; start: Pt; moved: boolean; timer: number; tok: string }
  | { t: "lasso"; start: Pt; end: Pt }
  | { t: "draw"; shape: Shape }
  | { t: "erase" };

// min: yS
export function TacticsBoard() {
  const { board, commit, undo, redo, canUndo, canRedo } = useBoardHistory<Board>(() => {
    try {
      const R = localStorage.getItem(BOARD_STORAGE_KEY);
      if (R) return JSON.parse(R);
    } catch {}
    return newBoard();
  });
  const [phaseIdx, setPhaseIdx] = useState(0); // i, l
  const [tool, setTool] = useState<ToolKey>("move"); // d, p
  const [color, setColor] = useState<ShapeColor>("yellow"); // c, m
  const [dash, setDash] = useState(false); // u, h
  const [head, setHead] = useState(true); // w, f
  const [selected, setSelected] = useState<Set<string>>(new Set()); // v, A
  const [preview, setPreview] = useState<Board | null>(null); // g, k — live board while dragging/erasing
  const [gesture, setGesture] = useState<Gesture | null>(null); // y, S
  const gestureRef = useRef<Gesture | null>(null); // x
  gestureRef.current = gesture;
  const [pickFor, setPickFor] = useState<string | null>(null); // P, M — token id for champ picker
  const [textAt, setTextAt] = useState<{ p: Pt; x: number; y: number } | null>(null); // N, C
  const [playback, setPlayback] = useState<{ from: number; k: number } | null>(null); // D, B — phase playback
  const mapRef = useRef<MapHandle>(null); // H
  const [fullscreen, setFullscreen] = useState(false); // J, O
  const [routeTok, setRouteTok] = useState<string | null>(null); // U, $
  const [simPlaying, setSimPlaying] = useState(false); // T, I
  const [simT, setSimT] = useState(0); // j, W
  const [simSpeed, setSimSpeed] = useState(2); // _, ae
  const [layout, setLayoutState] = useState<string>(() => {
    try {
      return localStorage.getItem(LAYOUT_STORAGE_KEY) || "top";
    } catch {
      return "top";
    }
  }); // ne, ye
  // min: Ce
  const setLayout = (R: string) => {
    setLayoutState(R);
    try {
      localStorage.setItem(LAYOUT_STORAGE_KEY, R);
    } catch {}
  };
  // min: ce
  const enterFullscreen = () => {
    setFullscreen(true);
    document.documentElement.requestFullscreen?.().catch(() => {});
  };
  // min: Ma — rotate screen (Android): fullscreen + orientation lock to the opposite orientation
  const rotateScreen = async () => {
    try {
      document.fullscreenElement || (await document.documentElement.requestFullscreen?.());
      const z = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
      await z.lock?.(z.type.startsWith("portrait") ? "landscape" : "portrait");
    } catch {
      toast("Поверни телефон рукой — этот браузер не даёт сайту поворачивать экран");
    }
  };
  useEffect(() => {
    if (!fullscreen) {
      document.fullscreenElement && document.exitFullscreen?.().catch(() => {});
      return;
    }
    const R = (z: KeyboardEvent) => z.key === "Escape" && setFullscreen(false);
    const G = () => {
      document.fullscreenElement || setFullscreen(false);
    };
    document.addEventListener("keydown", R);
    document.addEventListener("fullscreenchange", G);
    return () => {
      document.removeEventListener("keydown", R);
      document.removeEventListener("fullscreenchange", G);
    };
  }, [fullscreen]);

  const wrapRef = useRef<HTMLDivElement>(null); // ee
  const lite = usePhonePortrait() && !fullscreen; // ie
  const view = preview ?? board; // me
  const phase = view.phases[Math.min(phaseIdx, view.phases.length - 1)]; // le

  // open board from share link: #…?b=<code>
  useEffect(() => {
    const R = location.hash.match(/[?&]b=([^&]+)/);
    R &&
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
    phaseIdx > board.phases.length - 1 && setPhaseIdx(board.phases.length - 1);
  }, [board.phases.length, phaseIdx]);

  // min: he — update current phase
  const updatePhase = (R: Board, G: (p: Phase) => Phase): Board => ({ ...R, phases: R.phases.map((L, z) => (z === phaseIdx ? G(L) : L)) });

  // min: Vt — pointer down on board (returns true if the board consumed it, i.e. no pan)
  const onDown = (R: Pt, G: React.PointerEvent): boolean => {
    if (playback) return false;
    const L = (G.target as Element).closest("[data-tok],[data-shape]"),
      tokId = L?.getAttribute("data-tok") ?? null,
      shapeId = L?.getAttribute("data-shape") ?? null;
    if (tool === "route") {
      if (tokId) return setRouteTok(routeTok === tokId ? null : tokId), true;
      if (!routeTok) return toast("Сначала нажми фишку, чей маршрут"), true;
      const Y = clampPt(R);
      commit(
        updatePhase(board, (de) => {
          const fe = de.routes?.[routeTok] ?? { pts: [], waits: [], boots: 0, bonusPct: 0 };
          return { ...de, routes: { ...(de.routes ?? {}), [routeTok]: { ...fe, pts: [...fe.pts, Y], waits: [...fe.waits, defaultWait(Y)] } } };
        }),
      );
      return true;
    }
    if (tool === "move") {
      if (tokId || shapeId) {
        const Y = (tokId ?? shapeId)!;
        let de = new Set(selected);
        G.shiftKey ? (de.has(Y) ? de.delete(Y) : de.add(Y)) : de.has(Y) || (de = new Set([Y]));
        setSelected(de);
        const fe = [...de].filter((ht) => view.toks.some((Kt) => Kt.id === ht)),
          Fe = [...de].filter((ht) => phase.shapes.some((Kt) => Kt.id === ht));
        // long press (480ms without moving) → add to selection (multi-select), vibrate 15ms
        const $a = window.setTimeout(() => {
          const ht = gestureRef.current;
          if (ht && ht.t === "drag" && !ht.moved) {
            setSelected((Z5) => {
              const Bc = new Set(Z5);
              Bc.add(Y);
              return Bc;
            });
            navigator.vibrate?.(15);
            setGesture(null);
            setPreview(null);
          }
        }, 480);
        setGesture({ t: "drag", ids: fe, shapeIds: Fe, start: R, moved: false, timer: $a, tok: Y });
        setPreview(board);
        return true;
      }
      G.shiftKey || setSelected(new Set());
      return false;
    }
    if (tool === "select") {
      if (tokId || shapeId) {
        const Y = (tokId ?? shapeId)!;
        setSelected((de) => {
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
      shapeId && commit(updatePhase(board, (Y) => ({ ...Y, shapes: Y.shapes.filter((de) => de.id !== shapeId) })));
      setPreview(null);
      setGesture({ t: "erase" });
      return true;
    }
    if (tool === "ward") {
      commit(updatePhase(board, (Y) => ({ ...Y, shapes: [...Y.shapes, { id: uid(), kind: "ward", pts: [clampPt(R)], color }] })));
      return true;
    }
    if (tool === "text") {
      const Y = wrapRef.current!.getBoundingClientRect(),
        [de, fe] = mapRef.current!.toClient(R);
      setTextAt({ p: clampPt(R), x: de - Y.left, y: fe - Y.top });
      return true;
    }
    const kind = tool === "arrow" ? "arrow" : tool === "zone" ? "zone" : "pen";
    setGesture({
      t: "draw",
      shape: {
        id: uid(),
        kind,
        pts: kind === "arrow" ? [R, R] : [R],
        // zone with yellow selected → red
        color: tool === "zone" && color === "yellow" ? "red" : color,
        dash: kind !== "zone" ? dash : undefined,
        head: kind === "pen" ? head : undefined,
      },
    });
    return true;
  };

  // min: Wr — pointer move
  const onMove = (R: Pt, G: React.PointerEvent) => {
    if (!gesture) return;
    if (gesture.t === "drag") {
      const z: Pt = [R[0] - gesture.start[0], R[1] - gesture.start[1]];
      if (!gesture.moved && Math.hypot(z[0], z[1]) < 0.8) return;
      if (!gesture.moved) {
        window.clearTimeout(gesture.timer);
        setGesture({ ...gesture, moved: true });
      }
      const F = board.phases[phaseIdx];
      setPreview(
        updatePhase(board, (se) => ({
          ...se,
          pos: { ...se.pos, ...Object.fromEntries(gesture.ids.map((Y) => [Y, clampPt([F.pos[Y][0] + z[0], F.pos[Y][1] + z[1]])])) },
          shapes: se.shapes.map((Y) =>
            gesture.shapeIds.includes(Y.id) ? { ...Y, pts: Y.pts.map(([de, fe]) => [round1(de + z[0]), round1(fe + z[1])] as Pt) } : Y,
          ),
        })),
      );
    } else if (gesture.t === "lasso") setGesture({ ...gesture, end: R });
    else if (gesture.t === "draw") {
      const z = gesture.shape;
      if (z.kind === "arrow") setGesture({ t: "draw", shape: { ...z, pts: [z.pts[0], R] } });
      else {
        const F = z.pts[z.pts.length - 1];
        Math.hypot(R[0] - F[0], R[1] - F[1]) > 0.4 && setGesture({ t: "draw", shape: { ...z, pts: [...z.pts, R] } });
      }
    } else if (gesture.t === "erase") {
      const z = document.elementFromPoint(G.clientX, G.clientY)?.closest("[data-shape]"),
        F = z?.getAttribute("data-shape");
      F && setPreview(updatePhase(preview ?? board, (Y) => ({ ...Y, shapes: Y.shapes.filter((de) => de.id !== F) })));
    }
  };

  // min: Ot — pointer up
  const onUp = () => {
    if (!gesture) return;
    if (gesture.t === "drag") {
      window.clearTimeout(gesture.timer);
      gesture.moved && preview && commit(preview);
    } else if (gesture.t === "lasso") {
      const [R, G] = [Math.min(gesture.start[0], gesture.end[0]), Math.max(gesture.start[0], gesture.end[0])],
        [L, z] = [Math.min(gesture.start[1], gesture.end[1]), Math.max(gesture.start[1], gesture.end[1])],
        F = view.toks
          .filter((se) => !phase.hidden.includes(se.id))
          .filter((se) => {
            const [Y, de] = phase.pos[se.id];
            return Y >= R && Y <= G && de >= L && de <= z;
          })
          .map((se) => se.id);
      setSelected(new Set(F));
      if (F.length) {
        setTool("move");
        toast(`Выбрано: ${F.length}. Тяни любую — поедут все`);
      }
    } else if (gesture.t === "draw") {
      const R = gesture.shape;
      (R.kind === "arrow" ? Math.hypot(R.pts[1][0] - R.pts[0][0], R.pts[1][1] - R.pts[0][1]) > 1.5 : R.pts.length > 2) &&
        commit(
          updatePhase(board, (L) => ({
            ...L,
            shapes: [...L.shapes, { ...R, pts: (R.kind === "arrow" ? R.pts : simplify(R.pts, R.kind === "zone" ? 0.5 : 0.3)).map(clampPt) }],
          })),
        );
    } else if (gesture.t === "erase" && preview) commit(preview);
    setPreview(null);
    setGesture(null);
  };

  // min: Fr — pointer cancel
  const onCancel = () => {
    gesture?.t === "drag" && window.clearTimeout(gesture.timer);
    setPreview(null);
    setGesture(null);
  };

  // min: Za — remove selected: shapes deleted, tokens hidden on this phase
  const removeSelected = useCallback(() => {
    if (!selected.size) return;
    commit(
      updatePhase(board, (R) => ({
        ...R,
        shapes: R.shapes.filter((G) => !selected.has(G.id)),
        hidden: [...new Set([...R.hidden, ...[...selected].filter((G) => board.toks.some((L) => L.id === G))])],
      })),
    );
    setSelected(new Set());
  }, [selected, board, phaseIdx]);

  // min: _a — insert phase after current (tokens copied; shapes copied with new ids only if `withShapes`)
  const addPhase = (withShapes: boolean) => {
    const G = board.phases[phaseIdx],
      L: Phase = { pos: { ...G.pos }, hidden: [...G.hidden], shapes: withShapes ? G.shapes.map((z) => ({ ...z, id: uid() })) : [], title: "" };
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
  const selectTeam = (R: "blue" | "red") => {
    setSelected(new Set(board.toks.filter((G) => G.team === R && !phase.hidden.includes(G.id)).map((G) => G.id)));
    setTool("move");
  };
  // min: un
  const toggleHidden = (R: string) =>
    commit(updatePhase(board, (G) => ({ ...G, hidden: G.hidden.includes(R) ? G.hidden.filter((L) => L !== R) : [...G.hidden, R] })));
  // min: ho
  const setChamp = (R: string, G: string | null) => commit({ ...board, toks: board.toks.map((L) => (L.id === R ? { ...L, champ: G } : L)) });

  // min: xl — share link (native share on touch, else clipboard)
  const share = async () => {
    const R = await encodeBoard(board),
      G = `${location.origin}${location.pathname}#coach?b=${R}`;
    try {
      (navigator as any).share && matchMedia("(pointer: coarse)").matches
        ? await navigator.share({ title: "Страта · pro-wildrift", url: G })
        : (await navigator.clipboard.writeText(G), toast.success("Ссылка скопирована — у всех откроется так же"));
    } catch {}
  };

  // min: la — export current board SVG as 1600×1600 PNG with caption
  const exportPng = async () => {
    const R = mapRef.current?.svg;
    if (!R) return;
    const G = R.cloneNode(true) as SVGSVGElement;
    G.setAttribute("viewBox", "0 0 100 100");
    G.setAttribute("width", "1600");
    G.setAttribute("height", "1600");
    G.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    const L = new XMLSerializer().serializeToString(G),
      z = new Image();
    z.onload = () => {
      const se = document.createElement("canvas");
      se.width = se.height = 1600;
      const Y = se.getContext("2d")!;
      Y.drawImage(z, 0, 0);
      Y.font = "600 28px system-ui";
      Y.fillStyle = "rgba(255,255,255,.55)";
      Y.fillText("pro-wildrift.com · страта" + (phase.title ? ` · ${phase.title}` : ""), 28, 1572);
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

  // Phase playback: each transition 1300ms, 450ms pause between phases
  useEffect(() => {
    if (!playback) return;
    let R = 0;
    const G = performance.now(),
      L = playback.from;
    const z = (F: number) => {
      const se = Math.min(1, (F - G) / 1300);
      setPlayback({ from: L, k: se });
      se < 1
        ? (R = requestAnimationFrame(z))
        : L + 1 < board.phases.length - 1
          ? (setPhaseIdx(L + 1), window.setTimeout(() => setPlayback({ from: L + 1, k: 0 }), 450))
          : (setPhaseIdx(L + 1), setPlayback(null));
    };
    R = requestAnimationFrame(z);
    return () => cancelAnimationFrame(R);
  }, [playback?.from]);

  // min: mn
  const togglePlayback = () => {
    if (playback) {
      setPlayback(null);
      return;
    }
    if (board.phases.length < 2) {
      toast("Добавь вторую фазу — и фишки поедут");
      return;
    }
    setPhaseIdx(0);
    setPlayback({ from: 0, k: 0 });
  };

  // Keyboard: Ctrl/Cmd+Z undo, Ctrl+Shift+Z / Ctrl+Y redo, Delete/Backspace remove, Esc deselect, tool letters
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
        setSelected(new Set());
        return;
      }
      const z = TOOLS.find((se) => se.key.toLowerCase() === G.key.toLowerCase());
      z && !G.ctrlKey && !G.metaKey && setTool(z.k);
    };
    window.addEventListener("keydown", R);
    return () => window.removeEventListener("keydown", R);
  }, [undo, redo, removeSelected]);

  // min: go — token positions (eased in-out quad interpolation during phase playback)
  const animPos = useMemo(() => {
    if (!playback) return phase.pos;
    const R = board.phases[playback.from].pos,
      G = board.phases[playback.from + 1]?.pos ?? R,
      L = playback.k < 0.5 ? 2 * playback.k * playback.k : 1 - Math.pow(-2 * playback.k + 2, 2) / 2;
    return Object.fromEntries(
      Object.keys(R).map((F) => [F, [R[F][0] + ((G[F] ?? R[F])[0] - R[F][0]) * L, R[F][1] + ((G[F] ?? R[F])[1] - R[F][1]) * L]]),
    ) as Record<string, Pt>;
  }, [playback, phase.pos, board.phases]);
  const shownShapes = playback ? board.phases[playback.from].shapes : phase.shapes; // Sl
  const shownHidden = playback ? board.phases[playback.from].hidden : phase.hidden; // Wt
  // min: Dn — computed routes of current phase
  const routes: BoardRoute[] = useMemo(
    () =>
      Object.entries(phase.routes ?? {})
        .filter(([R, G]) => G.pts.length && phase.pos[R])
        .map(([R, G]) => {
          const L = view.toks.find((z) => z.id === R)!;
          return { id: R, team: L.team, c: computeRoute(phase.pos[R], G, L.champ) };
        }),
    [phase.routes, phase.pos, view.toks],
  );
  const maxRouteT = Math.max(0, ...routes.map((R) => R.c.total)); // mt
  // route simulation clock
  useEffect(() => {
    if (!simPlaying) return;
    let R = 0,
      G = performance.now();
    const L = (z: number) => {
      const F = ((z - G) / 1e3) * simSpeed;
      G = z;
      setSimT((se) => {
        const Y = se + F;
        return Y >= maxRouteT ? (setSimPlaying(false), maxRouteT) : Y;
      });
      R = requestAnimationFrame(L);
    };
    R = requestAnimationFrame(L);
    return () => cancelAnimationFrame(R);
  }, [simPlaying, simSpeed, maxRouteT]);
  const showRoutes = (tool === "route" || simPlaying || simT > 0) && !playback; // Ft
  const tokPos: Record<string, Pt> =
    showRoutes && simT > 0 ? { ...animPos, ...Object.fromEntries(routes.map((R) => [R.id, positionAt(R.c, simT)])) } : animPos; // Nn
  // min: Yr
  const setRoute = (R: string, G: Route | null) =>
    commit(
      updatePhase(board, (L) => {
        const z = { ...(L.routes ?? {}) };
        G && G.pts.length ? (z[R] = G) : delete z[R];
        return { ...L, routes: z };
      }),
    );
  const cursor = tool === "move" ? "default" : tool === "erase" ? "cell" : tool === "text" ? "text" : "crosshair"; // Gn
  const activeTool = TOOLS.find((R) => R.k === tool)!; // Ao

  // min: Kr — tools panel (desktop side / mobile card)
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
              tool === R.k ? "border-transparent bg-txt text-txt-inv" : "glass-ctl border-line-strong text-txt-2 hover:text-txt",
            )}
          >
            <R.icon className="size-5" />
            {R.label}
          </button>
        ))}
      </div>
      <p className="min-h-[2.5em] text-sm text-txt-3">{activeTool.hint}</p>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1.5" role="radiogroup" aria-label="Цвет">
          {(Object.keys(DRAW_COLORS) as ShapeColor[]).map((R) => (
            <button
              key={R}
              type="button"
              role="radio"
              aria-checked={color === R}
              aria-label={DRAW_COLOR_LABELS[R]}
              title={DRAW_COLOR_LABELS[R]}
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
          <Undo2 />
        </Button>
        <Button variant="secondary" size="sm" onClick={redo} disabled={!canRedo} aria-label="Вернуть (Ctrl+Shift+Z)" title="Вернуть">
          <Redo2 />
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={removeSelected}
          disabled={!selected.size}
          aria-label="Убрать выбранное (Delete)"
          title="Убрать выбранное (Delete)"
        >
          <Trash2 />
        </Button>
        <Button variant="ghost" size="sm" onClick={clearShapes} disabled={!phase.shapes.length} title="Стереть все рисунки фазы">
          Стереть
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        <Button variant="secondary" size="sm" onClick={() => selectTeam("blue")}>
          <Users className="text-blue" /> Все синие
        </Button>
        <Button variant="secondary" size="sm" onClick={() => selectTeam("red")}>
          <Users className="text-red" /> Все красные
        </Button>
      </div>
      <p className="tnum min-h-[1.5em] text-sm text-txt-2">
        {selected.size ? `Выбрано: ${selected.size} — тяни любую, поедут все` : "Ничего не выбрано"}
      </p>
      <BoardLegend />
    </div>
  );

  // min: qr — phases panel
  const phasesPanel = (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-1.5">
        {board.phases.map((_, G) => (
          <button
            key={G}
            type="button"
            aria-pressed={phaseIdx === G}
            onClick={() => {
              setPlayback(null);
              setPhaseIdx(G);
              setSelected(new Set());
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
          <Plus /> Фаза
        </Button>
        <Button variant="ghost" size="sm" className="h-10" onClick={() => addPhase(true)} title="Копия фазы вместе с рисунками" aria-label="Копия фазы">
          <Copy />
        </Button>
        {board.phases.length > 1 && (
          <Button variant="ghost" size="sm" className="h-10" onClick={deletePhase} aria-label="Удалить фазу" title="Удалить фазу">
            <X />
          </Button>
        )}
        <Button variant="secondary" size="sm" className="ml-auto h-10" onClick={togglePlayback}>
          {playback ? (
            <>
              <Square /> Стоп
            </>
          ) : (
            <>
              <Play /> Проиграть
            </>
          )}
        </Button>
      </div>
      <input
        key={phaseIdx}
        defaultValue={phase.title ?? ""}
        placeholder={`Фаза ${phaseIdx + 1}: подпись (напр. «6:00 — сетап дракона»)`}
        onBlur={(R) => {
          (phase.title ?? "") !== R.target.value && commit(updatePhase(board, (G) => ({ ...G, title: R.target.value.slice(0, 80) })));
        }}
        className="glass-ctl h-10 w-full rounded-sm border border-line-strong px-3 text-base placeholder:text-txt-3"
      />
    </div>
  );

  // min: Yt — the board itself
  const boardEl = (
    <div
      ref={wrapRef}
      className={cn(
        "relative mx-auto",
        fullscreen
          ? "aspect-square portrait:w-full portrait:max-w-[min(100%,calc(100dvh-210px))] landscape:h-full landscape:max-h-full"
          : "w-full max-w-[min(100%,calc(100dvh-var(--sticky-top)-40px))] short:max-w-[calc(100dvh-24px)]",
      )}
    >
      <MapCanvas
        ref={mapRef}
        lite={lite}
        ariaLabel="Тактическая доска"
        cursor={cursor}
        onDown={onDown}
        onMove={onMove}
        onUp={onUp}
        onCancel={onCancel}
        overlay={
          phase.title ? (
            <div className="pointer-events-none absolute left-2 top-2 max-w-[70%] truncate rounded-sm bg-black/60 px-2 py-1 text-sm font-semibold">
              {phaseIdx + 1}. {phase.title}
            </div>
          ) : null
        }
      >
        <BoardDefs />
        {shownShapes.map((R) => (
          <ShapeView key={R.id} s={R} sel={selected.has(R.id)} />
        ))}
        {gesture?.t === "draw" && <ShapeView s={gesture.shape} draft />}
        {showRoutes && <RouteOverlay routes={routes} active={routeTok} />}
        {view.toks
          .filter((R) => !shownHidden.includes(R.id))
          .map((R) => (
            <BoardToken key={R.id} t={R} p={tokPos[R.id]} sel={selected.has(R.id) || (tool === "route" && routeTok === R.id)} />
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
        <BoardTextInput
          at={textAt}
          onDone={(R) => {
            R.trim() &&
              commit(
                updatePhase(board, (G) => ({
                  ...G,
                  shapes: [...G.shapes, { id: uid(), kind: "text", pts: [textAt.p], color, text: R.trim().slice(0, 60) }],
                })),
              );
            setTextAt(null);
          }}
        />
      )}
    </div>
  );

  // min: Ta — compact (fullscreen) button class
  const miniBtn = (R: boolean) =>
    cn("press grid h-11 place-items-center rounded-md border", R ? "border-transparent bg-txt text-txt-inv" : "glass-ctl border-line-strong text-txt-2");

  // min: Zr — compact toolbar for fullscreen editor
  const compactToolbar = (
    <div className="flex flex-col gap-1.5">
      <div className="grid grid-cols-9 gap-1">
        {TOOLS.map((R) => (
          <button key={R.k} type="button" aria-pressed={tool === R.k} aria-label={R.label} title={R.label} onClick={() => setTool(R.k)} className={miniBtn(tool === R.k)}>
            <R.icon className="size-5" />
          </button>
        ))}
      </div>
      <div className="grid grid-cols-8 gap-1">
        {(Object.keys(DRAW_COLORS) as ShapeColor[]).map((R) => (
          <button
            key={R}
            type="button"
            role="radio"
            aria-checked={color === R}
            aria-label={DRAW_COLOR_LABELS[R]}
            onClick={() => setColor(R)}
            className={cn("press grid h-11 place-items-center rounded-md border", color === R ? "border-txt" : "glass-ctl border-line-strong")}
          >
            <span className="size-4 rounded-[4px]" style={{ background: DRAW_COLORS[R] }} />
          </button>
        ))}
        <button type="button" aria-pressed={dash} aria-label="Пунктир" onClick={() => setDash(!dash)} className={miniBtn(dash)}>
          <span className="w-5 border-t-2 border-dashed border-current" />
        </button>
        <button type="button" aria-label="Отменить" onClick={undo} disabled={!canUndo} className={cn(miniBtn(false), "disabled:opacity-40")}>
          <Undo2 className="size-5" />
        </button>
        <button type="button" aria-label="Вернуть" onClick={redo} disabled={!canRedo} className={cn(miniBtn(false), "disabled:opacity-40")}>
          <Redo2 className="size-5" />
        </button>
        <button type="button" aria-label="Убрать выбранное" onClick={removeSelected} disabled={!selected.size} className={cn(miniBtn(false), "disabled:opacity-40")}>
          <Trash2 className="size-5" />
        </button>
      </div>
      <div className="flex items-center gap-1">
        <button type="button" onClick={() => selectTeam("blue")} className={cn(miniBtn(false), "px-2.5 text-sm")}>
          <span className="inline-flex items-center gap-1">
            <Users className="size-4 text-blue" />
            Синие
          </span>
        </button>
        <button type="button" onClick={() => selectTeam("red")} className={cn(miniBtn(false), "px-2.5 text-sm")}>
          <span className="inline-flex items-center gap-1">
            <Users className="size-4 text-red" />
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
                setPlayback(null);
                setPhaseIdx(G);
              }}
              className={cn(miniBtn(phaseIdx === G), "tnum w-11 font-semibold")}
            >
              {G + 1}
            </button>
          ))}
          <button type="button" aria-label="Новая фаза" onClick={() => addPhase(false)} className={cn(miniBtn(false), "w-11")}>
            <Plus className="size-5" />
          </button>
          <button type="button" aria-label={playback ? "Стоп" : "Проиграть фазы"} onClick={togglePlayback} className={cn(miniBtn(!!playback), "w-11")}>
            {playback ? <Square className="size-5" /> : <Play className="size-5" />}
          </button>
        </div>
      </div>
      <p className="tnum truncate text-sm text-txt-3">{selected.size ? `Выбрано: ${selected.size} — тяни любую` : activeTool.hint}</p>
    </div>
  );

  const picker: ReactNode = pickFor && (
    <ChampPickerModal
      tok={board.toks.find((R) => R.id === pickFor)!}
      taken={board.toks.map((R) => R.champ).filter(Boolean) as string[]}
      onPick={(R) => {
        setChamp(pickFor, R);
        setPickFor(null);
      }}
      onClose={() => setPickFor(null)}
    />
  );

  // ---- Fullscreen editor (portal) ----
  if (fullscreen)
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
              Страта{phase.title ? ` · ${phase.title}` : ""}
            </span>
            <Button variant="secondary" size="sm" onClick={rotateScreen} title="Повернуть экран (Android)">
              <RotateCw /> Повернуть
            </Button>
            <Button variant="secondary" size="icon-sm" aria-label="Выйти из полноэкранного режима" onClick={() => setFullscreen(false)}>
              <Minimize2 />
            </Button>
          </div>
          {compactToolbar}
          {picker}
        </div>
      </div>,
      document.body,
    );

  // ---- Normal page layout ----
  return (
    <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_320px] short:grid-cols-[minmax(0,1fr)_300px]">
      <div className="flex min-w-0 flex-col gap-3">
        <div className="hidden items-center justify-end lg:flex short:flex">
          <Button variant="secondary" size="sm" onClick={enterFullscreen} title="Доска на весь экран — максимум места под карту">
            <Maximize2 /> Во весь экран
          </Button>
        </div>
        {lite ? (
          <>
            {boardEl}
            <div className="grid grid-cols-[1fr_auto] gap-2">
              <Button variant="primary" onClick={enterFullscreen}>
                <Maximize2 /> Редактировать доску
              </Button>
              <Button variant="secondary" onClick={rotateScreen}>
                <RotateCw /> Повернуть
              </Button>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-2 lg:hidden short:hidden">
              <SegmentedControl
                size="sm"
                label="Раскладка"
                value={layout}
                onChange={setLayout}
                options={[
                  { value: "top", label: "Панель сверху" },
                  { value: "bottom", label: "Панель снизу" },
                ]}
              />
              <Button variant="secondary" size="sm" className="ml-auto" onClick={enterFullscreen}>
                <Maximize2 /> Во весь экран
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
            const R = routeTok ? board.toks.find((Y) => Y.id === routeTok) : null,
              G = routeTok ? phase.routes?.[routeTok] ?? null : null,
              L = routeTok ? routes.find((Y) => Y.id === routeTok)?.c ?? null : null;
            return (
              <RoutePanel
                tokLabel={R ? `${R.team === "blue" ? "Синие" : "Красные"} · ${ROLES.find((Y) => Y.key === R.role)?.label}` : ""}
                champ={R?.champ ?? null}
                team={R?.team ?? "blue"}
                route={G}
                comp={L}
                onChange={(Y) => routeTok && setRoute(routeTok, Y)}
                onClear={() => routeTok && setRoute(routeTok, null)}
                play={simPlaying}
                onPlay={() => {
                  simPlaying ? setSimPlaying(false) : (simT >= maxRouteT && setSimT(0), setSimPlaying(true));
                }}
                onReset={() => {
                  setSimPlaying(false);
                  setSimT(0);
                }}
                t={simT}
                speed={simSpeed}
                setSpeed={setSimSpeed}
                hasRoutes={routes.length > 0}
              />
            );
          })()}
        <RosterPanel board={board} hidden={phase.hidden} onPick={setPickFor} onHide={toggleHidden} />
        <div className="grid grid-cols-2 gap-2">
          <Button variant="primary" onClick={share}>
            <Share2 /> Поделиться
          </Button>
          <Button variant="secondary" onClick={exportPng}>
            <ImageDown /> Картинка
          </Button>
        </div>
        <Button
          variant="ghost"
          onClick={() => {
            commit(newBoard());
            setPhaseIdx(0);
            setSelected(new Set());
            toast("Новая доска", { action: { label: "Отменить", onClick: () => undo() } });
          }}
        >
          Новая доска
        </Button>
      </div>
      {picker}
    </div>
  );
}

// Мини-легенда доски: что значат маркеры на карте.
function BoardLegend() {
  const chip = "grid size-5 shrink-0 place-items-center rounded-[4px] text-[9px] font-extrabold";
  return (
    <details className="rounded-md border border-line text-xs text-txt-2 [&[open]_svg]:rotate-180">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-2.5 py-2 font-semibold text-txt">
        Легенда
        <ChevronDown className="size-4 text-txt-3 transition-transform" />
      </summary>
      <ul className="flex flex-col gap-2 border-t border-line px-2.5 py-2.5">
        <li className="flex items-center gap-2.5">
          <span className="flex gap-0.5">
            <span className={chip} style={{ border: `1px solid ${DRAW_COLORS.blue}`, color: DRAW_COLORS.blue, background: "rgb(10 12 15)" }}>
              Т
            </span>
            <span className={chip} style={{ border: `1px solid ${DRAW_COLORS.red}`, color: DRAW_COLORS.red, background: "rgb(10 12 15)" }}>
              А
            </span>
          </span>
          <span>
            Фишки игроков: <b>Т</b> топ · <b>Л</b> лес · <b>М</b> мид · <b>А</b> адк · <b>С</b> саппорт (цвет = команда)
          </span>
        </li>
        <li className="flex items-center gap-2.5">
          <span className={chip} style={{ border: `1px solid ${DRAW_COLORS.yellow}` }} />
          <span>Вард — радиус обзора</span>
        </li>
        <li className="flex items-center gap-2.5">
          <span className="size-5 shrink-0 rounded-[4px]" style={{ background: "rgb(239 80 70 / 0.3)", border: `1px solid ${DRAW_COLORS.red}` }} />
          <span>Опасно — зона под контролем врага</span>
        </li>
        <li className="flex items-center gap-2.5">
          <span className="grid size-5 shrink-0 place-items-center text-base" style={{ color: DRAW_COLORS.white }}>
            →
          </span>
          <span>Стрелка / Маршрут — куда идти (пунктир = план, сплошная = делаем)</span>
        </li>
        <li className="flex items-center gap-2.5">
          <span className="grid size-5 shrink-0 place-items-center">
            <span className="size-3 rounded-full border-2" style={{ borderColor: DRAW_COLORS.blue }} />
          </span>
          <span>Башни — кружки на линиях</span>
        </li>
      </ul>
    </details>
  );
}
