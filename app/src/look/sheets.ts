// Окна «Нового вида» на телефоне: закрыть смахиванием вниз и кнопкой «Назад» телефона.
// Работает для любого окна сайта: подложка [data-scrim] (нажатие по ней = закрыть) → внутри [data-sheet].
// Одна установка на документ, как press-fx: сами окна про это не знают.
let installed = false;
const isNew = () => document.documentElement.classList.contains("nw");
const phone = () => window.matchMedia("(max-width: 599px)").matches;
const top = () => {
  const all = document.querySelectorAll<HTMLElement>("[data-scrim]");
  return all.length ? all[all.length - 1] : null;
};
const close = (scrim: HTMLElement | null) => scrim?.click();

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
      if (!isNew() || !phone() || e.touches.length !== 1) return;
      const t = e.target as Element;
      sheet = t.closest<HTMLElement>("[data-sheet]");
      if (!sheet || t.closest("input,select,textarea,[role=slider]")) return void (sheet = null);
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
      setTimeout(() => close(scrim), 110);
    } else s.style.transform = "";
  };
  document.addEventListener("touchend", end, { passive: true });
  document.addEventListener("touchcancel", end, { passive: true });

  // ── кнопка «Назад» телефона закрывает окно, а не уводит со страницы ──
  let depth = 0; // сколько наших записей лежит в истории
  let skip = false;
  new MutationObserver(() => {
    if (!isNew() || !phone()) return;
    const n = document.querySelectorAll("[data-scrim]").length;
    if (n > depth) {
      depth = n;
      history.pushState({ ...(history.state ?? {}), nwSheet: n }, "");
    } else if (n < depth) {
      const back = depth - n;
      depth = n;
      // окно закрыли крестиком — убираем свою запись (если страница не сменилась)
      if (history.state?.nwSheet) {
        skip = true;
        history.go(-back);
      }
    }
  }).observe(document.body, { childList: true, subtree: true });
  window.addEventListener("popstate", () => {
    if (skip) return void (skip = false);
    if (depth > 0) {
      depth -= 1;
      close(top());
    }
  });
}
