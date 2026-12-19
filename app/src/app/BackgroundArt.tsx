// Сплэш-арт за всем сайтом (фон под стеклом) + стабильная высота вьюпорта.
import { useEffect, useState } from "react";
import { SPLASH_ART, SPLASH_FALLBACK } from "@/data/splashArt"; // min: Zl
import { resolveImg } from "@/lib/resolveImg";
import { cn } from "@/lib/utils";
import { useVariants } from "./variants";
import { BG_VIDEOS } from "@/data/bgVideos";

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
// Телефон вертикально — берём версию для телефона (если она есть у фона).
function usePortraitPhone() {
  const q = "(orientation: portrait) and (max-width: 900px)";
  const [on, setOn] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const l = () => setOn(m.matches);
    m.addEventListener("change", l);
    return () => m.removeEventListener("change", l);
  }, []);
  return on;
}

export function BackgroundArt({ champ }: { champ?: string | null }) {
  const v = useVariants();
  const portrait = usePortraitPhone();
  const height = useStableViewportHeight();
  // Анимированный фон (выбирается в «Настройках»); на странице чемпиона — его собственный сплеш, без видео.
  const found = v.bgVideo ? BG_VIDEOS.find((x) => x.id === v.bgVideo) : undefined;
  const video = found && portrait && found.phone ? { ...found, ...found.phone } : found;
  if (v.bg === "plain") return null;
  const champSrc = champ && v.champArt === "on" ? SPLASH_ART[champ] : undefined;
  const src = champSrc ?? SPLASH_ART[v.splash] ?? SPLASH_ART.Thresh;
  if (!src) return null;
  // Арты чемпионов ярче общего фона — притемняем их сильнее, чтобы текст и блоки читались.
  const dim = Math.min(Number(v.dim) / 100 + (champSrc ? 0.14 : 0), 0.96);
  return (
    <div aria-hidden="true" data-bg-art="" className="pointer-events-none fixed left-0 top-0 z-0 w-full" style={{ height }}>
      <img
        src={resolveImg(src)}
        alt=""
        className="size-full object-cover"
        onError={(e) => { const i = e.currentTarget; if (i.src !== new URL(SPLASH_FALLBACK, location.href).href) i.src = SPLASH_FALLBACK; }}
      />
      {!champSrc && video?.poster && <img src={video.poster} alt="" className="absolute inset-0 size-full object-cover" />}
      {!champSrc && video && <BgVideoLayer key={video.src} src={video.src} />}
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
