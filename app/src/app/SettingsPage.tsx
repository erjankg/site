// Настройки: посмотреть фон (он один у всех — живой Гекарим) и затемнение фона.
import { useCallback, useState } from "react";
import { setVariant, useVariants } from "./variants";
import { BgPeek } from "./BgPeek";

export function SettingsPage() {
  const v = useVariants();
  const [peek, setPeek] = useState(false);
  const closePeek = useCallback(() => setPeek(false), []);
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
