// min: C5 — interactive Wild Rift map: SVG with zoomable viewBox (wheel, pinch, drag-pan, +/- buttons),
// pointer callbacks in map coordinates (onDown/onMove/onUp/onCancel), "lite" mode for phone portrait.
// Source: index.html line 1721.
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils"; // min: E
// lucide icons (min names): qs = zoom in, Op = zoom out, _2 = "whole map" (exact lucide names unknown)
import { Plus as ZoomIn, Minus as ZoomOut, Scan as Maximize } from "lucide-react"; // min: qs, Op, _2
import { MapBase } from "./MapBase"; // min: P8

type VB = { x: number; y: number; w: number };

// min: i0
const FULL_VIEW: VB = { x: 0, y: 0, w: 100 };
// min: l0 — clamp viewBox (min width 22)
const clampView = (e: VB): VB => {
  const a = Math.max(22, Math.min(100, e.w));
  return { w: a, x: Math.max(0, Math.min(100 - a, e.x)), y: Math.max(0, Math.min(100 - a, e.y)) };
};

export type MapHandle = {
  toMap: (clientX: number, clientY: number) => [number, number];
  toClient: (p: [number, number]) => [number, number];
  svg: SVGSVGElement | null;
  scale: number;
};

type Props = {
  children?: ReactNode;
  under?: ReactNode;
  className?: string;
  labels?: boolean;
  showStructures?: boolean;
  showCamps?: boolean;
  cursor?: string;
  ariaLabel?: string;
  overlay?: ReactNode;
  lite?: boolean;
  onDown?: (p: [number, number], e: React.PointerEvent) => boolean | void;
  onMove?: (p: [number, number], e: React.PointerEvent) => void;
  onUp?: (p: [number, number], e: React.PointerEvent) => void;
  onCancel?: () => void;
};

export const MapCanvas = forwardRef<MapHandle, Props>(function MapCanvas(
  { children, under, className, labels = false, showStructures = true, showCamps = true, cursor, ariaLabel, overlay, lite = false, ...m },
  ref,
) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [view, setView] = useState<VB>(FULL_VIEW);
  const viewRef = useRef(view);
  viewRef.current = view;
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ d: number; mid: [number, number]; vb: VB } | null>(null);
  const pan = useRef<{ x: number; y: number; vb: VB } | null>(null);
  const drawing = useRef(false);

  const toMap = useCallback((B: number, H: number): [number, number] => {
    const J = svgRef.current;
    if (!J) return [0, 0];
    const O = J.getScreenCTM();
    if (!O) return [0, 0];
    const U = new DOMPoint(B, H).matrixTransform(O.inverse());
    return [U.x, U.y];
  }, []);
  const toClient = useCallback((B: [number, number]): [number, number] => {
    const J = svgRef.current?.getScreenCTM();
    if (!J) return [0, 0];
    const O = new DOMPoint(B[0], B[1]).matrixTransform(J);
    return [O.x, O.y];
  }, []);
  useImperativeHandle(ref, () => ({ toMap, toClient, svg: svgRef.current, scale: view.w / 100 }), [toMap, toClient, view.w]);

  // min: P — zoom by factor around a map point (default: view centre)
  const zoom = (B: number, H?: [number, number]) => {
    const J = viewRef.current;
    const O = H ?? [J.x + J.w / 2, J.y + J.w / 2];
    const U = Math.max(22, Math.min(100, J.w * B));
    const $ = U / J.w;
    setView(clampView({ w: U, x: O[0] - (O[0] - J.x) * $, y: O[1] - (O[1] - J.y) * $ }));
  };

  useEffect(() => {
    lite && setView(FULL_VIEW);
  }, [lite]);

  // min: M
  const onPointerDown = (B: React.PointerEvent<SVGSVGElement>) => {
    if (lite && B.pointerType !== "mouse") {
      const I = m.onDown?.(toMap(B.clientX, B.clientY), B);
      drawing.current = !!I;
      pointers.current.set(B.pointerId, { x: B.clientX, y: B.clientY });
      return;
    }
    pointers.current.set(B.pointerId, { x: B.clientX, y: B.clientY });
    B.currentTarget.setPointerCapture?.(B.pointerId);
    if (pointers.current.size === 2) {
      drawing.current && m.onCancel?.();
      drawing.current = false;
      pan.current = null;
      const [I, j] = [...pointers.current.values()];
      pinch.current = { d: Math.hypot(I.x - j.x, I.y - j.y), mid: toMap((I.x + j.x) / 2, (I.y + j.y) / 2), vb: viewRef.current };
      return;
    }
    if (pointers.current.size > 2) return;
    const H = m.onDown?.(toMap(B.clientX, B.clientY), B);
    drawing.current = !!H;
    !H && viewRef.current.w < 100 && (pan.current = { x: B.clientX, y: B.clientY, vb: viewRef.current });
  };

  // min: N
  const onPointerMove = (B: React.PointerEvent<SVGSVGElement>) => {
    if (!pointers.current.has(B.pointerId)) {
      B.pointerType === "mouse" && m.onMove?.(toMap(B.clientX, B.clientY), B);
      return;
    }
    pointers.current.set(B.pointerId, { x: B.clientX, y: B.clientY });
    if (pinch.current && pointers.current.size >= 2 && !lite) {
      const [O, U] = [...pointers.current.values()];
      const $ = Math.hypot(O.x - U.x, O.y - U.y) || 1;
      const T = pinch.current;
      const I = Math.max(22, Math.min(100, T.vb.w * (T.d / $)));
      const j = I / T.vb.w;
      const W = svgRef.current!.getBoundingClientRect();
      const _ = ((O.x + U.x) / 2 - W.left) / W.width;
      const ae = ((O.y + U.y) / 2 - W.top) / W.height;
      // NB: `- 0 * _` / `- 0 * ae` kept verbatim from the build (no-op terms).
      setView(clampView({ w: I, x: T.mid[0] - (T.mid[0] - T.vb.x) * j - 0 * _, y: T.mid[1] - (T.mid[1] - T.vb.y) * j - 0 * ae }));
      return;
    }
    if (pan.current) {
      const O = svgRef.current!.getBoundingClientRect();
      const U = pan.current.vb.w / O.width;
      setView(
        clampView({
          ...pan.current.vb,
          x: pan.current.vb.x - (B.clientX - pan.current.x) * U,
          y: pan.current.vb.y - (B.clientY - pan.current.y) * U,
        }),
      );
      return;
    }
    drawing.current && m.onMove?.(toMap(B.clientX, B.clientY), B);
  };

  // min: C
  const onPointerUp = (B: React.PointerEvent<SVGSVGElement>) => {
    if (pointers.current.delete(B.pointerId)) {
      if (pinch.current) {
        pointers.current.size === 0 && (pinch.current = null);
        return;
      }
      pan.current = null;
      if (drawing.current) {
        drawing.current = false;
        m.onUp?.(toMap(B.clientX, B.clientY), B);
      } else m.onUp?.(toMap(B.clientX, B.clientY), B);
    }
  };

  // min: D
  const onPointerCancel = (B: React.PointerEvent<SVGSVGElement>) => {
    pointers.current.delete(B.pointerId);
    pointers.current.size === 0 && (pinch.current = null);
    pan.current = null;
    if (drawing.current) {
      drawing.current = false;
      m.onCancel?.();
    }
  };

  return (
    <div
      data-map=""
      className={cn("relative aspect-square w-full select-none overflow-hidden rounded-lg border border-line bg-[rgb(10_14_12)]", className)}
    >
      <svg
        ref={svgRef}
        role="img"
        aria-label={ariaLabel}
        viewBox={`${view.x} ${view.y} ${view.w} ${view.w}`}
        className={cn("block size-full", lite ? "touch-pan-y" : "touch-none")}
        style={{ cursor }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onWheel={(B) => {
          lite || zoom(B.deltaY > 0 ? 1.15 : 1 / 1.15, toMap(B.clientX, B.clientY));
        }}
        onContextMenu={(B) => B.preventDefault()}
      >
        <MapBase labels={labels} showStructures={showStructures} showCamps={showCamps} />
        {under}
        {children}
      </svg>
      {overlay}
      <div className={cn("absolute bottom-1.5 right-1.5 flex flex-col gap-1", lite && "hidden")}>
        <ZoomButton label="Приблизить" onClick={() => zoom(1 / 1.35)}>
          <ZoomIn className="size-4" />
        </ZoomButton>
        <ZoomButton label="Отдалить" onClick={() => zoom(1.35)}>
          <ZoomOut className="size-4" />
        </ZoomButton>
        {view.w < 100 && (
          <ZoomButton label="Вся карта" onClick={() => setView(FULL_VIEW)}>
            <Maximize className="size-4" />
          </ZoomButton>
        )}
      </div>
    </div>
  );
});

// min: d0
function ZoomButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="press glass-ctl grid size-8 place-items-center rounded-md text-txt-2 opacity-80 hover:text-txt hover:opacity-100"
    >
      {children}
    </button>
  );
}
