// Смахнуть страницу влево или вправо — соседняя вкладка. Только телефон.
// Не мешаем: прокрутке, ползункам и перетаскиванию, открытым окнам и жесту «Назад» от края экрана.
import { useEffect, useRef, type RefObject } from "react";

const EDGE = 26; // полоса у края — жест самого телефона
const SKIP = "input, textarea, select, [role=slider], .touch-none, .touch-pan-y, [data-drag], [data-noswipe], [data-sheet], [data-scrim], .dk, .dk-panel";

export function useSwipe(ref: RefObject<HTMLElement>, list: readonly string[], value: string, pick: (k: string) => void) {
  const st = useRef({ list, value, pick });
  st.current = { list, value, pick };
  useEffect(() => {
    const phone = window.matchMedia("(max-width: 599px)");
    let x0 = 0;
    let y0 = 0;
    let t0 = 0;
    let dx = 0;
    let mode: "" | "wait" | "x" = "";
    const near = (dir: 1 | -1) => {
      const { list: l, value: v } = st.current;
      return l[l.indexOf(v) + dir];
    };
    const start = (e: TouchEvent) => {
      mode = "";
      if (!phone.matches || e.touches.length !== 1) return;
      const p = e.touches[0];
      const el = e.target as Element;
      if (p.clientX < EDGE || p.clientX > window.innerWidth - EDGE || el.closest(SKIP) || !ref.current?.contains(el) || document.querySelector("[data-scrim]")) return;
      for (let n: Element | null = el; n && n !== ref.current; n = n.parentElement) if (n.scrollWidth > n.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(n).overflowX)) return;
      x0 = p.clientX;
      y0 = p.clientY;
      t0 = e.timeStamp;
      dx = 0;
      mode = "wait";
    };
    const move = (e: TouchEvent) => {
      if (!mode) return;
      const p = e.touches[0];
      dx = p.clientX - x0;
      const dy = p.clientY - y0;
      if (mode === "wait") {
        if (Math.abs(dy) > 9 && Math.abs(dy) >= Math.abs(dx)) return void (mode = ""); // листают вниз
        if (Math.abs(dx) < 12 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
        mode = "x";
      }
      if (e.cancelable) e.preventDefault();
      const has = near(dx < 0 ? 1 : -1);
      const el = ref.current;
      if (el) {
        el.style.transition = "none";
        el.style.transform = `translate3d(${has ? dx : dx * 0.22}px, 0, 0)`; // дальше вкладок нет — страница упирается
      }
    };
    const end = (e: TouchEvent) => {
      if (mode !== "x") return void (mode = "");
      mode = "";
      const el = ref.current;
      const dir = dx < 0 ? 1 : -1;
      const to = near(dir);
      const fast = Math.abs(dx) / Math.max(1, e.timeStamp - t0) > 0.45 && Math.abs(dx) > 36;
      if (!el) return;
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const rest = () => {
        el.style.transition = "";
        el.style.transform = "";
      };
      if (!to || (Math.abs(dx) < window.innerWidth * 0.26 && !fast)) {
        el.style.transition = calm ? "none" : "transform .13s ease-out";
        el.style.transform = "translate3d(0, 0, 0)";
        return void setTimeout(rest, 140);
      }
      el.style.transition = calm ? "none" : "transform .1s ease-in";
      el.style.transform = `translate3d(${-dir * 100}vw, 0, 0)`;
      setTimeout(
        () => {
          st.current.pick(to);
          requestAnimationFrame(() => {
            rest();
            if (!calm) el.animate?.([{ transform: `translate3d(${dir * 34}vw, 0, 0)` }, { transform: "translate3d(0, 0, 0)" }], { duration: 150, easing: "cubic-bezier(.2, .8, .2, 1)" });
          });
        },
        calm ? 0 : 95,
      );
    };
    document.addEventListener("touchstart", start, { passive: true });
    document.addEventListener("touchmove", move, { passive: false });
    document.addEventListener("touchend", end, { passive: true });
    document.addEventListener("touchcancel", end, { passive: true });
    return () => {
      document.removeEventListener("touchstart", start);
      document.removeEventListener("touchmove", move);
      document.removeEventListener("touchend", end);
      document.removeEventListener("touchcancel", end);
    };
  }, [ref]);
}
