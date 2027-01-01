// Память переходов: «Назад» возвращает страницу такой, какой её оставили, — на том же месте и с тем же фильтром.
// Номер записи истории лежит в history.state.wr: 0 — вход на сайт, дальше по одному на каждый переход.
//  • новый переход — страница с начала, память записей «вперёд» стёрта;
//  • «Назад» / «Вперёд» / перезагрузка — прокрутка и всё, что хранит useKept(), на месте (sessionStorage — до закрытия вкладки).
import { useCallback, useEffect, useLayoutEffect, useState } from "react";

interface Page {
  r?: string; // адрес страницы (без #)
  y?: number;
  s?: Record<string, unknown>;
}
const KEY = "wr-nav";
let mem: Record<number, Page> = {};
let last: Record<string, unknown> = {}; // последний выбор человека — см. lastPick()
let cur = 0; // номер открытой записи
let put: number | null | undefined; // куда поставить прокрутку после смены страницы: число — вернулись, null — новая страница, undefined — уже поставили

export const historyDepth = (): number | null => (history.state && typeof history.state.wr === "number" ? history.state.wr : null);

const page = (n: number) => (mem[n] ??= {});
const here = () => location.hash.slice(1);
const store = () => {
  page(cur).y = window.scrollY;
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ mem, last }));
  } catch {
    /* память закрыта или полна — помним до перезагрузки */
  }
};

if (typeof window !== "undefined") {
  try {
    history.scrollRestoration = "manual"; // браузер ставит прокрутку раньше, чем список нарисован, — делаем сами
  } catch {
    /* старый браузер */
  }
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
    if (v?.mem) ({ mem, last } = v);
  } catch {
    /* нет памяти — начинаем с чистой */
  }
  const n = historyDepth();
  if (n === null) {
    mem = {}; // на сайт пришли заново
    history.replaceState({ ...(history.state ?? {}), wr: 0 }, "");
    put = null;
  } else {
    cur = n;
    put = mem[cur]?.y ?? 0;
  }
  page(cur).r = here();
  window.addEventListener("hashchange", (e) => {
    if (!e.isTrusted) return;
    page(cur).y = window.scrollY; // на экране ещё прежняя страница — запомнили её место
    const to = historyDepth();
    if (to === null) {
      cur += 1;
      for (const k of Object.keys(mem)) if (+k >= cur) delete mem[+k];
      history.replaceState({ ...(history.state ?? {}), wr: cur }, "");
      put = null;
    } else {
      cur = to;
      put = mem[cur]?.y ?? 0;
    }
    page(cur).r = here();
  });
  window.addEventListener("pagehide", store);
  document.addEventListener("visibilitychange", () => document.hidden && store());
}

/** Шаг назад. Внутри чужой страницы (макет в окне) он может не случиться — тогда открываем fallback. */
export function goBack(fallback: () => void) {
  if ((historyDepth() ?? 0) <= 0) return fallback();
  const from = location.href;
  history.go(-1 - ((history.state?.nwSheet as number | undefined) ?? 0)); // вместе с записями открытых окон
  setTimeout(() => location.href === from && fallback(), 400);
}
/** Кнопка «Назад» на экране, которая ведёт на известную страницу: если пришли с неё — шаг назад (она на том же месте), иначе открываем. */
export function backTo(route: string) {
  const prev = mem[cur - 1]?.r;
  const open = () => void (location.hash = route);
  if (prev !== undefined && (prev || "winrate") === route) goBack(open);
  else open();
}

/** Поставить прокрутку после смены страницы. Список догружается — ждём, пока страница дорастёт до нужного места. */
let run = 0;
let placing = false;
/** Прокрутку сейчас ставим мы, а не человек — панели на неё не реагируют. */
export const isPlacing = () => placing;
function place() {
  const y = put;
  if (y === undefined) return;
  put = undefined;
  const id = ++run;
  placing = false;
  if (!y) return void window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior }); // void: в новых браузерах scrollTo возвращает Promise
  const t0 = performance.now();
  placing = true;
  const stop = () => {
    if (run === id) {
      run++;
      setTimeout(() => (placing = false), 60); // последнее событие прокрутки ещё в пути
    }
    off();
  };
  const off = () => ["wheel", "touchstart", "keydown"].forEach((k) => window.removeEventListener(k, stop));
  ["wheel", "touchstart", "keydown"].forEach((k) => window.addEventListener(k, stop, { passive: true }));
  let still = 0; // сколько кадров подряд место верное
  const tick = () => {
    if (run !== id) return;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo({ top: Math.min(y, max), behavior: "instant" as ScrollBehavior });
    still = max >= y - 1 && Math.abs(window.scrollY - y) < 2 ? still + 1 : 0;
    if (still > 8 || performance.now() - t0 > 3000) return stop();
    requestAnimationFrame(tick);
  };
  tick();
}
/** Зовёт каркас при каждом переходе. */
export const usePlaceScroll = (step: unknown) => useLayoutEffect(place, [step]);

/** useState, который помнит значение за этой страницей: вернулся «Назад» или обновил страницу — всё как было. */
export function useKept<T>(key: string, init: T | (() => T)) {
  const [at] = useState(() => cur);
  const [v, set] = useState<T>(() => {
    const s = mem[at]?.s;
    return s && key in s ? (s[key] as T) : typeof init === "function" ? (init as () => T)() : init;
  });
  useEffect(() => {
    (page(at).s ??= {})[key] = v;
  }, [at, key, v]);
  return [v, set] as const;
}

/** Последний выбор человека — для следующей такой же страницы: выбрал «Статы» у одного чемпиона, у другого тоже откроются «Статы». */
export const lastPick = <T,>(key: string) => last[key] as T | undefined;
export const setLastPick = (key: string, v: unknown) => void (last[key] = v);
/** useKept, который начинается с последнего выбора. */
export function useSticky<T>(key: string, init: T) {
  const [v, set] = useKept<T>(key, () => (key in last ? (last[key] as T) : init));
  const pick = useCallback(
    (x: T) => {
      setLastPick(key, x);
      set(x);
    },
    [key, set],
  );
  return [v, pick] as const;
}

/** Записать или прочитать что-то за открытой страницей без перерисовки. */
export const keep = (key: string, v: unknown) => void ((page(cur).s ??= {})[key] = v);
export const kept = <T,>(key: string) => mem[cur]?.s?.[key] as T | undefined;
