// Окна: закрыть смахиванием вниз (телефон), кнопкой «Назад» (телефон и ПК) и клавишей Esc.
// Работает для любого окна сайта: подложка [data-scrim] (нажатие по ней = закрыть) → внутри [data-sheet].
// Слой без подложки («Всё», поиск, «Подготовка» в драфте) ставит внутрь <BackStep onBack={…} /> — «Назад» нажмёт его.
// Одна установка на документ, как press-fx: сами окна про это не знают.
let installed = false;
const LAYERS = "[data-scrim], [data-back]";
const phone = () => window.matchMedia("(max-width: 599px)").matches;
let order: HTMLElement[] = []; // открытые окна в том порядке, в каком их открывали
const layers = () => {
  const now = Array.from(document.querySelectorAll<HTMLElement>(LAYERS));
  order = order.filter((x) => now.includes(x));
  for (const x of now) if (!order.includes(x)) order.push(x);
  return order;
};
const top = () => {
  const all = layers();
  return all.length ? all[all.length - 1] : null;
};

export function installSheets() {
  if (installed || typeof document === "undefined") return;
  installed = true;

  // ── смахнуть вниз ──
  let sheet: HTMLElement | null = null;
  let y0 = 0;
  let dy = 0;
  let on = false;
  document.addEventListener(
    "touchstart",
    (e) => {
      if (!phone() || e.touches.length !== 1) return;
      const t = e.target as Element;
      sheet = t.closest<HTMLElement>("[data-sheet]");
      if (!sheet || t.closest("input,select,textarea,[role=slider],.touch-none")) return void (sheet = null); // ползунок или то, что тянут пальцем
      // список внутри окна прокручен — палец листает его, а не закрывает окно
      for (let n: Element | null = t; n && n !== sheet.parentElement; n = n.parentElement) if (n.scrollTop > 0) return void (sheet = null);
      y0 = e.touches[0].clientY;
      dy = 0;
      on = false;
    },
    { passive: true },
  );
  document.addEventListener(
    "touchmove",
    (e) => {
      if (!sheet) return;
      dy = e.touches[0].clientY - y0;
      if (!on && dy > 10) on = true;
      if (!on) return dy < -6 ? void (sheet = null) : undefined;
      if (e.cancelable) e.preventDefault();
      sheet.style.transition = "none";
      sheet.style.transform = `translateY(${Math.max(0, dy - 10)}px)`;
    },
    { passive: false },
  );
  const end = () => {
    const s = sheet;
    sheet = null;
    if (!s || !on) return;
    s.style.transition = "transform .13s ease-out";
    if (dy > 110) {
      s.style.transform = "translateY(100%)";
      const scrim = s.closest<HTMLElement>("[data-scrim]");
      setTimeout(() => {
        scrim?.click();
        // окно не закрылось (занято) — вернуть на место
        setTimeout(() => s.isConnected && (s.style.transform = ""), 60);
      }, 110);
    } else s.style.transform = "";
  };
  document.addEventListener("touchend", end, { passive: true });
  document.addEventListener("touchcancel", end, { passive: true });

  // ── Esc закрывает верхнее окно, одно за раз. Поле, где Esc стирает набранное, останавливает событие само (stopPropagation) ──
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || e.defaultPrevented) return;
    const t = top();
    if (!t) return;
    e.preventDefault();
    t.click();
  });

  // ── «Назад» закрывает верхнее окно, а не уводит со страницы ──
  // На каждое открытое окно в истории лежит запись { nwSheet: номер }. Окон и записей всегда поровну.
  const level = () => (history.state?.nwSheet as number | undefined) ?? 0;
  let going = 0; // ждём, пока браузер вернётся на столько записей
  const back = (n: number) => {
    going = n;
    history.go(-n);
    setTimeout(() => (going = 0), 500); // внутри чужой страницы переход может не случиться
  };
  const sync = () => {
    if (going) return;
    const n = layers().length;
    let at = level();
    while (at < n) history.pushState({ ...(history.state ?? {}), nwSheet: ++at }, "");
    if (at > n) back(at - n); // окно закрыли крестиком — убираем его запись
  };
  new MutationObserver(sync).observe(document.body, { childList: true, subtree: true });
  window.addEventListener("popstate", () => {
    if (going) {
      going = 0;
      return sync();
    }
    const want = level();
    let n = layers().length;
    if (n < want) return back(want - n); // запись закрытого окна: перешли из него на другую страницу — пропускаем
    for (; n > want; n--) top()?.click();
    requestAnimationFrame(sync); // окно осталось (занято) — вернуть его запись
  });
  sync();
}
