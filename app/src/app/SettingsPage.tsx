// Настройки: фон сайта (обычный сплеш Треша или анимированная запись) и затемнение фона.
import { cn } from "@/lib/utils";
import { BG_VIDEOS } from "@/data/bgVideos";
import { SPLASH_FALLBACK } from "@/data/splashArt";
import { useCallback, useState } from "react";
import { setVariant, useVariants } from "./variants";
import { BgPeek } from "./BgPeek";

export function SettingsPage() {
  const v = useVariants();
  const [peek, setPeek] = useState(false);
  const closePeek = useCallback(() => setPeek(false), []);
  const opts = [...BG_VIDEOS.slice(0, 1), { id: "still", label: "Треш (картинка, без видео)", poster: SPLASH_FALLBACK }, ...BG_VIDEOS.slice(1)];
  return (
    <section className="mx-auto flex w-full max-w-[720px] flex-col gap-4">
      <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">Настройки</h1>

      <div className="surface flex flex-col gap-3 rounded-xl p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold">Фон</h2>
          <button type="button" onClick={() => setPeek(true)} className="press glass-ctl h-9 rounded-md px-3 text-sm font-semibold text-txt">
            Посмотреть фон
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {opts.map((o) => {
            const on = v.bgVideo === o.id;
            return (
              <button
                key={o.id}
                type="button"
                aria-pressed={on}
                onClick={() => setVariant("bgVideo", o.id)}
                className={cn(
                  "press flex flex-col overflow-hidden rounded-lg border text-left",
                  on ? "border-txt" : "border-line-strong",
                )}
              >
                <span className="block aspect-[20/9] w-full overflow-hidden bg-surface-3">
                  {o.poster && <img src={o.poster} alt="" className="size-full object-cover" loading="lazy" />}
                </span>
                <span className={cn("px-2 py-1.5 text-sm font-semibold", on ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}>{o.label}</span>
              </button>
            );
          })}
        </div>
        <p className="text-xs text-txt-3">
          Анимированный фон грузится после загрузки страницы и встаёт на паузу в свёрнутой вкладке. При «уменьшить движение» или экономии
          трафика остаётся картинка.
        </p>
      </div>

      <label className="surface flex flex-col gap-2 rounded-xl p-4">
        <span className="flex items-center justify-between">
          <span className="font-display text-lg font-bold">Затемнение фона</span>
          <span className="tnum text-sm font-semibold">{v.dim}%</span>
        </span>
        <input
          type="range"
          min={0}
          max={95}
          step={5}
          value={Number(v.dim)}
          onChange={(e) => setVariant("dim", e.target.value)}
          className="w-full accent-[rgb(var(--txt))]"
        />
      </label>

      <p className="px-1 text-xs leading-relaxed text-txt-3">
        PRO-WILDRIFT isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in
        producing or managing Riot Games properties. Riot Games and all associated properties are trademarks or registered trademarks of Riot
        Games, Inc. Фан-сайт: не одобрен Riot Games и не выражает мнение компании.
      </p>
      {peek && <BgPeek close={closePeek} />}
    </section>
  );
}
