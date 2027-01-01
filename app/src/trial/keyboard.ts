// Клавиатура телефона закрывает низ экрана. Сколько — говорит visualViewport; панель и список поднимаются на это место.
//  --kb  — на сколько поднять, --vvh — сколько высоты видно.
import { useEffect } from "react";

// Сайт открыт внутри другой страницы (макет в приложении): высоту клавиатуры там не узнать — держим список невысоким.
const framed = (() => {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
})();

export function useKeyboard(on: boolean) {
  useEffect(() => {
    const root = document.documentElement;
    const vv = window.visualViewport;
    const start = window.innerHeight;
    const touch = window.matchMedia("(pointer: coarse)").matches;
    const set = () => {
      const seen = vv?.height ?? window.innerHeight;
      const kb = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0;
      root.style.setProperty("--kb", `${Math.round(kb)}px`);
      root.style.setProperty("--vvh", `${Math.round(framed && touch ? Math.min(seen, start * 0.56) : seen)}px`);
    };
    if (!on) return;
    set();
    vv?.addEventListener("resize", set);
    vv?.addEventListener("scroll", set);
    window.addEventListener("resize", set);
    return () => {
      vv?.removeEventListener("resize", set);
      vv?.removeEventListener("scroll", set);
      window.removeEventListener("resize", set);
      root.style.setProperty("--kb", "0px");
    };
  }, [on]);
}
