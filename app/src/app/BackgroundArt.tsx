// Сплэш-арт за всем сайтом (фон под стеклом) + стабильная высота вьюпорта.
import { useEffect, useState } from "react";
import { SPLASH_ART, SPLASH_FALLBACK } from "@/data/splashArt"; // min: Zl
import { resolveImg } from "@/lib/resolveImg";
import { cn } from "@/lib/utils";
import { useVariants } from "./variants";
import { BG_VIDEO } from "@/data/bgVideos";
import { useNew } from "@/look/look";

// min: CS — высота окна, которая НЕ прыгает при скрытии адресной строки на телефоне:
// при смене ширины берём текущую высоту, иначе только растём.
function useStableViewportHeight() {
  const [h, setH] = useState(() => window.innerHeight);
  useEffect(() => {
    let w = window.innerWidth;
    const onResize = () => {
      window.innerWidth !== w ? ((w = window.innerWidth), setH(window.innerHeight)) : setH((s) => Math.max(s, window.innerHeight));
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return h;
}

// min: DS
// Какая версия фона нужна экрану: телефон вертикально (до 600 px) / планшет вертикально / всё горизонтальное (ПК).
const PHONE_Q = "(orientation: portrait) and (max-width: 600px)";
const PORTRAIT_Q = "(orientation: portrait)";
type Form = "phone" | "tablet" | "wide";
const readForm = (): Form => (matchMedia(PHONE_Q).matches ? "phone" : matchMedia(PORTRAIT_Q).matches ? "tablet" : "wide");
function useScreenForm() {
  const [form, setForm] = useState(readForm);
  useEffect(() => {
    const ms = [PHONE_Q, PORTRAIT_Q].map((q) => window.matchMedia(q));
    const l = () => setForm(readForm());
    ms.forEach((m) => m.addEventListener("change", l));
    return () => ms.forEach((m) => m.removeEventListener("change", l));
  }, []);
  return form;
}

export function BackgroundArt({ champ }: { champ?: string | null }) {
  const v = useVariants();
  const form = useScreenForm();
  const height = useStableViewportHeight();
  // Фон один у всех — живой Гекарим, своя версия под экран. На странице чемпиона — его собственный сплеш, без видео.
  const video = form === "wide" ? BG_VIDEO : BG_VIDEO[form];
  const champSrc = champ && v.champArt === "on" ? SPLASH_ART[champ] : undefined;
  // Арты чемпионов ярче общего фона — притемняем их сильнее, чтобы текст и блоки читались.
  const dim = Math.min(Number(v.dim) / 100 + (champSrc ? 0.14 : 0), 0.96);
  // Новый вид: стекло знает, насколько светлый фон за ним, — фон светлее, стекло плотнее (look.css, --g-light)
  const nw = useNew();
  const light = v.bg === "plain" ? 0.96 : dim;
  useEffect(() => {
    if (nw) document.documentElement.style.setProperty("--bg-dim", String(light));
  }, [nw, light]);
  if (v.bg === "plain") return null;
  // Под видео — его заставка (пока видео грузится или если не играет).
  const src = champSrc ?? video.poster;
  if (!src) return null;
  return (
    <div aria-hidden="true" data-bg-art="" className="pointer-events-none fixed left-0 top-0 z-0 w-full" style={{ height }}>
      <img
        src={champSrc ? resolveImg(src) : src}
        alt=""
        className="size-full object-cover"
        onError={(e) => { const i = e.currentTarget; if (i.src !== new URL(SPLASH_FALLBACK, location.href).href) i.src = SPLASH_FALLBACK; }}
      />
      {!champSrc && <BgVideoLayer key={video.src} src={video.src} />}
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(180deg, rgb(8 9 11 / ${dim - 0.1}) 0%, rgb(8 9 11 / ${dim}) 40%, rgb(8 9 11 / ${Math.min(dim + 0.15, 0.95)}) 100%)`,
        }}
      />
    </div>
  );
}

// Видео-фон: грузится только ПОСЛЕ загрузки страницы, без звука, на паузе в свёрнутой вкладке;
// при «уменьшить движение» или экономии трафика не грузится вовсе — остаётся картинка.
function BgVideoLayer({ src }: { src: string }) {
  const [ready, setReady] = useState(false);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saveData = (navigator as unknown as { connection?: { saveData?: boolean } }).connection?.saveData;
    if (reduce || saveData) return;
    const go = () => setReady(true);
    if (document.readyState === "complete") setTimeout(go, 300);
    else window.addEventListener("load", go, { once: true });
    return () => window.removeEventListener("load", go);
  }, []);
  useEffect(() => {
    const onVis = () => {
      const el = document.getElementById("bg-video") as HTMLVideoElement | null;
      if (!el) return;
      if (document.hidden) el.pause();
      else void el.play().catch(() => {});
    };
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);
  if (!ready) return null;
  return (
    <video
      id="bg-video"
      src={src}
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      onPlaying={() => setShown(true)}
      className={cn("absolute inset-0 size-full object-cover transition-opacity duration-700", shown ? "opacity-100" : "opacity-0")}
    />
  );
}
