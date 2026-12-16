// min: cx — pointer/touch drag-and-drop to [data-drop] targets with edge auto-scroll.
// Mouse: drag starts after 5px move. Touch: horizontal swipe (>6px, |dx|>|dy|*1.2) or 100ms hold;
// vertical movement >8px cancels (lets page scroll). Tap without drag -> onTap(id).
import { useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";

type Gesture = { id: string; x0: number; y0: number; on: boolean; timer: number; mouse: boolean };
export type DragState = { id: string; x: number; y: number; ox: number; oy: number } | null;

export function useDragToTier(onDrop: (id: string, target: string) => void, onTap: (id: string) => void) {
  const [drag, setDrag] = useState<DragState>(null);
  const [over, setOver] = useState<string | null>(null);
  const gesture = useRef<Gesture | null>(null);

  const dropAt = (m: number, u: number): string | null =>
    (document.elementFromPoint(m, u)?.closest("[data-drop]") as HTMLElement | null)?.dataset.drop ?? null;

  useEffect(() => {
    const move = (g: number, k: number, y?: Event) => {
      const S = gesture.current;
      if (S) {
        if (!S.on) {
          const P = Math.hypot(g - S.x0, k - S.y0),
            M = Math.abs(g - S.x0),
            N = Math.abs(k - S.y0);
          if (S.mouse && P > 5) S.on = true;
          else if (!S.mouse && M > 6 && M > N * 1.2) {
            S.on = true;
            clearTimeout(S.timer);
            "vibrate" in navigator && navigator.vibrate?.(8);
          } else if (!S.mouse && P > 8) {
            clearTimeout(S.timer);
            gesture.current = null;
            return;
          } else return;
        }
        y?.cancelable && y.preventDefault();
        setDrag({ id: S.id, x: g, y: k, ox: S.x0, oy: S.y0 });
        setOver(dropAt(g, k));
      }
    };
    const end = (g: number, k: number) => {
      const y = gesture.current;
      gesture.current = null;
      if (!y) return;
      clearTimeout(y.timer);
      if (y.on) {
        const S = dropAt(g, k);
        S && onDrop(y.id, S);
      } else onTap(y.id);
      setDrag(null);
      setOver(null);
    };
    const onPointerMove = (g: PointerEvent) => {
      g.pointerType === "mouse" && move(g.clientX, g.clientY);
    };
    const onPointerUp = (g: PointerEvent) => {
      g.pointerType === "mouse" && end(g.clientX, g.clientY);
    };
    const onTouchMove = (g: TouchEvent) => move(g.touches[0].clientX, g.touches[0].clientY, g);
    const onTouchEnd = (g: TouchEvent) => {
      const k = g.changedTouches[0];
      end(k.clientX, k.clientY);
    };
    const onTouchCancel = () => {
      gesture.current && clearTimeout(gesture.current.timer);
      gesture.current = null;
      setDrag(null);
      setOver(null);
    };
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd);
    window.addEventListener("touchcancel", onTouchCancel);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchCancel);
    };
  }, [onDrop, onTap]);

  // last pointer position for the auto-scroll loop
  const pos = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => {
    if (!drag) {
      pos.current = null;
      return;
    }
    pos.current = { x: drag.x, y: drag.y };
  }, [drag]);

  const dragging = !!drag;
  useEffect(() => {
    if (!dragging) return;
    let m = 0;
    const tick = () => {
      const h = pos.current;
      if (h) {
        const f = window.innerHeight - 130,
          v = h.y < 110 ? -Math.min(18, (110 - h.y) / 4 + 4) : h.y > f ? Math.min(18, (h.y - f) / 4 + 4) : 0;
        v && (window.scrollBy(0, v), setOver(dropAt(h.x, h.y)));
      }
      m = requestAnimationFrame(tick);
    };
    m = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(m);
  }, [dragging]);

  return {
    drag,
    over,
    start: (id: string) => (u: ReactPointerEvent) => {
      if (u.button > 0) return;
      const h = u.pointerType === "mouse";
      const w: Gesture = { id, x0: u.clientX, y0: u.clientY, on: false, timer: 0, mouse: h };
      h ||
        (w.timer = window.setTimeout(() => {
          if (gesture.current === w) {
            w.on = true;
            "vibrate" in navigator && navigator.vibrate?.(10);
            setDrag({ id, x: w.x0, y: w.y0, ox: w.x0, oy: w.y0 });
            setOver(dropAt(w.x0, w.y0));
          }
        }, 100));
      gesture.current = w;
    },
  };
}
