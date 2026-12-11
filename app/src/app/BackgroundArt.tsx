// Сплэш-арт за всем сайтом (фон под стеклом) + стабильная высота вьюпорта.
import { useEffect, useState } from "react";
import { SPLASH_ART, SPLASH_FALLBACK } from "@/data/splashArt"; // min: Zl
import { resolveImg } from "@/lib/resolveImg";
import { useVariants } from "./variants";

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
export function BackgroundArt({ champ }: { champ?: string | null }) {
  const v = useVariants();
  const height = useStableViewportHeight();
  if (v.bg === "plain") return null;
  const src = (champ && v.champArt === "on" ? SPLASH_ART[champ] : undefined) ?? SPLASH_ART[v.splash] ?? SPLASH_ART.Thresh;
  if (!src) return null;
  const dim = Number(v.dim) / 100;
  return (
    <div aria-hidden="true" className="pointer-events-none fixed left-0 top-0 z-0 w-full" style={{ height }}>
      <img src={resolveImg(src)} alt="" className="size-full object-cover" onError={(e) => { const i = e.currentTarget; if (i.src !== new URL(SPLASH_FALLBACK, location.href).href) i.src = SPLASH_FALLBACK; }} />
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(180deg, rgb(8 9 11 / ${dim - 0.1}) 0%, rgb(8 9 11 / ${dim}) 40%, rgb(8 9 11 / ${Math.min(dim + 0.15, 0.95)}) 100%)`,
        }}
      />
    </div>
  );
}
