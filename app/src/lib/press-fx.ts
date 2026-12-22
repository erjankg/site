// src/lib/press-fx.ts — global press feedback (ripple / pulse / haptics) and [data-zoom] pop.
// Recovered from v43 bundle, line 82 (right after react-dom `...338f8080-20240426` + createRoot).
//
// Controlled by attributes on <html> (document.documentElement.dataset):
//   data-press  = "ripple" | "pulse" | "sink" | "ring" | …   (sink/ring are CSS-only, see custom.css)
//   data-ripple = "basic" (default) | "soft" | "hold" | "double"   (only when data-press="ripple")
//   data-haptic = "on"  → navigator.vibrate on touch press
// CSS counterparts: .press, .press-ripple, .rip-basic/.rip-soft/.rip-hold/.rip-ring, .press-pulse (custom.css).

let installed = false; // min: Hu

const prefersReducedMotion = () => // min: a (local)
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Appends a ripple <span> to `el`, centred on (x, y), sized to cover the farthest corner.
 * On light (luma > 160), mostly-opaque backgrounds the ripple ink is switched to black.
 * min: n (local)
 */
function spawnRipple(el: HTMLElement, x: number, y: number, cls: string, delayMs = 0): HTMLSpanElement {
  const r = el.getBoundingClientRect();
  const dx = Math.max(x - r.left, r.right - x);
  const dy = Math.max(y - r.top, r.bottom - y);
  const radius = Math.hypot(dx, dy);

  const span = document.createElement("span");
  span.className = `press-ripple ${cls}`;
  span.style.width = span.style.height = `${radius * 2}px`;
  span.style.left = `${x - r.left - radius}px`;
  span.style.top = `${y - r.top - radius}px`;
  if (delayMs) span.style.animationDelay = `${delayMs}ms`;

  const bg = getComputedStyle(el).backgroundColor.match(/[\d.]+/g);
  if (
    bg &&
    (bg[3] === undefined || +bg[3] > 0.5) &&
    0.299 * +bg[0] + 0.587 * +bg[1] + 0.114 * +bg[2] > 160
  ) {
    span.style.setProperty("--rip", "0 0 0");
  }

  el.appendChild(span);
  return span;
}

/** Installs the document-level listeners once. min: S4 */
export function installPressFx(): void {
  if (installed || typeof document === "undefined") return;
  installed = true;

  const root = document.documentElement; // min: e

  // 1) Icon "zoom pop": pressing a button/link that contains [data-zoom] > * bounces the icon.
  // На телефоне пальцем скроллят список: пружинить иконку надо только по настоящему тапу (click), а не при касании.
  const pop = (ev: Event) => {
    const target = (ev.target as Element | null)
      ?.closest("button, a")
      ?.querySelector<HTMLElement>("[data-zoom] > *");
    if (!target || prefersReducedMotion() || !target.animate) return;
    target.getAnimations().forEach((a) => a.cancel());
    target.animate(
      [
        { transform: "scale(1)" },
        { transform: "scale(1.12)", offset: 0.4 },
        { transform: "scale(1)" },
      ],
      { duration: 300, easing: "cubic-bezier(.2,.8,.2,1)", fill: "none" },
    );
  };
  // Только палец (по click, не при касании для скролла). Мышью «пружину» НЕ делаем: у мыши картинка уже
  // приближена наведением ([data-zoom] в index.css), и пружина с scale(1) сбрасывала зум — иконка дёргалась
  // при нажатии ещё раз. Нажатие мышью показывает только обычная анимация кнопки (.press).
  document.addEventListener("click", (ev) => (ev as PointerEvent).pointerType === "touch" && pop(ev), { passive: true });

  // 2) Haptics + ripple on .press elements.
  document.addEventListener(
    "pointerdown",
    (ev) => {
      const el = (ev.target as Element | null)?.closest<HTMLElement>(".press");
      if (!el || (el as HTMLButtonElement).disabled) return;

      if (root.dataset.haptic === "on" && "vibrate" in navigator && ev.pointerType === "touch") {
        navigator.vibrate(8);
      }
      if (root.dataset.press !== "ripple" || prefersReducedMotion()) return;

      const style = root.dataset.ripple || "basic";

      if (style === "double") {
        for (const delay of [0, 140]) {
          const rip = spawnRipple(el, ev.clientX, ev.clientY, "rip-ring", delay);
          rip.addEventListener("animationend", () => rip.remove(), { once: true });
        }
        return;
      }

      if (style === "hold") {
        const rip = spawnRipple(el, ev.clientX, ev.clientY, "rip-hold");
        const release = () => {
          rip.classList.add("rip-out");
          rip.addEventListener("transitionend", () => rip.remove(), { once: true });
          setTimeout(() => rip.remove(), 600);
          window.removeEventListener("pointerup", release);
          window.removeEventListener("pointercancel", release);
        };
        window.addEventListener("pointerup", release);
        window.addEventListener("pointercancel", release);
        return;
      }

      const rip = spawnRipple(el, ev.clientX, ev.clientY, style === "soft" ? "rip-soft" : "rip-basic");
      rip.addEventListener("animationend", () => rip.remove(), { once: true });
    },
    { passive: true },
  );

  // 3) data-press="pulse": restart the .press-pulse animation on release.
  document.addEventListener(
    "pointerup",
    (ev) => {
      if (root.dataset.press !== "pulse" || prefersReducedMotion()) return;
      const el = (ev.target as Element | null)?.closest<HTMLElement>(".press");
      if (!el) return;
      el.classList.remove("press-pulse");
      void el.offsetWidth; // force reflow so the animation restarts
      el.classList.add("press-pulse");
      el.addEventListener("animationend", () => el.classList.remove("press-pulse"), { once: true });
    },
    { passive: true },
  );
}

let lastTick = 0; // min: ju

/** Short haptic tick (4 ms), throttled to one per 35 ms; only when <html data-haptic="on">. min: Hp */
export function hapticTick(): void {
  if (
    typeof navigator === "undefined" ||
    !("vibrate" in navigator) ||
    document.documentElement.dataset.haptic !== "on"
  )
    return;
  const now = performance.now();
  if (now - lastTick < 35) return;
  lastTick = now;
  navigator.vibrate(4);
}

// Context (same line, just before S4 — library glue, not app source):
//   function xg(){ __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(xg) }  → react-dom entry
//   var ra = x1.exports; const Sg = c1(ra);                      → `import ReactDOM from "react-dom"`
//   Pg = ra.createRoot                                           → `import { createRoot } from "react-dom/client"`
// Next on the line: `const Rg = { Aatrox: "data:image/webp;base64,…", … }`
// DATA: champion icon map (Record<string, string> of base64 webp), starts at line 82 right after Hp — not in this range.
