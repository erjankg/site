// Нижняя панель телефона прячется при прокрутке вниз и возвращается при прокрутке вверх и у самого верха.
// Слушаем всё сразу: прокрутку окна и любых больших прокручиваемых блоков, а ещё движение пальца и колёсико —
// так панель реагирует, даже если страницу крутит не окно (например, сайт открыт внутри другой страницы/превью).
// Вместе с ней уезжают и возвращаются фильтры над списками (html[data-down], look.css, .nw-top).
import { useEffect, useState } from "react";
import { isPlacing } from "@/lib/navMemory";

export function useScrollHide(reset: unknown) {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    const pos = new WeakMap<EventTarget, number>();
    let raf = 0;
    const dir = (d: number, y: number) => {
      if (y < 60 && y >= 0) return setHidden(false);
      if (d > 0) setHidden(true);
      else if (d < 0) setHidden(false);
    };
    const onScroll = (e: Event) => {
      const t = e.target;
      const el = t === document || t === window ? document.scrollingElement || document.documentElement : (t as HTMLElement);
      if (!(el instanceof HTMLElement) || el.clientHeight < window.innerHeight * 0.5) return; // мелкие списки внутри страницы не считаем
      const y = el.scrollTop;
      if (isPlacing()) return void pos.set(el, y); // вернулись «Назад» на своё место — панель остаётся на виду
      const last = pos.get(el) ?? y;
      const d = y - last;
      if (Math.abs(d) < 8 && y >= 60) return;
      pos.set(el, y);
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => dir(d, y));
    };
    let ty: number | null = null;
    // screenY, а не clientY: если страницу крутит внешняя рамка, clientY стоит на месте, а screenY — нет
    const ts = (e: TouchEvent) => (ty = e.touches[0]?.screenY ?? null);
    const tm = (e: TouchEvent) => {
      const y = e.touches[0]?.screenY;
      if (ty == null || y == null) return;
      const d = ty - y; // палец вверх = листаем вниз
      if (Math.abs(d) < 14) return;
      ty = y;
      dir(d, -1);
    };
    const wh = (e: WheelEvent) => Math.abs(e.deltaY) > 4 && dir(e.deltaY, -1);
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    window.addEventListener("touchstart", ts, { passive: true });
    window.addEventListener("touchmove", tm, { passive: true });
    window.addEventListener("wheel", wh, { passive: true });
    return () => {
      document.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("touchstart", ts);
      window.removeEventListener("touchmove", tm);
      window.removeEventListener("wheel", wh);
      cancelAnimationFrame(raf);
    };
  }, []);
  useEffect(() => setHidden(false), [reset]);
  useEffect(() => {
    document.documentElement.toggleAttribute("data-down", hidden);
    return () => document.documentElement.removeAttribute("data-down");
  }, [hidden]);
  return hidden;
}
