// «Посмотреть фон»: прячет весь сайт, на экране только фон и ползунок затемнения.
// Выход — нажатие в любом месте экрана (кроме ползунка) или Esc.
import { useEffect } from "react";
import { createPortal } from "react-dom";
import { setVariant, useVariants } from "./variants";

export function BgPeek({ close }: { close: () => void }) {
  const v = useVariants();
  useEffect(() => {
    const html = document.documentElement;
    html.setAttribute("data-bg-peek", "");
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => {
      html.removeAttribute("data-bg-peek");
      window.removeEventListener("keydown", onKey);
    };
  }, [close]);
  return createPortal(
    <div role="dialog" aria-label="Просмотр фона" className="fixed inset-0 z-[200] cursor-pointer select-none" onClick={close}>
      <style>{`html[data-bg-peek]{scrollbar-width:none}html[data-bg-peek]::-webkit-scrollbar{display:none}html[data-bg-peek] [data-bg-art]{width:100vw}html[data-bg-peek] #root *{visibility:hidden}html[data-bg-peek] #root [data-bg-art],html[data-bg-peek] #root [data-bg-art] *{visibility:visible}`}</style>
      <label
        onClick={(e) => e.stopPropagation()}
        className="surface absolute inset-x-3 bottom-[max(16px,env(safe-area-inset-bottom))] mx-auto flex max-w-[420px] cursor-default flex-col gap-2 rounded-xl px-4 py-3"
      >
        <span className="flex items-center justify-between text-sm">
          <span className="font-semibold">Затемнение фона</span>
          <span className="tnum font-semibold">{v.dim}%</span>
        </span>
        <input
          type="range"
          min={0}
          max={95}
          step={5}
          value={Number(v.dim)}
          onChange={(e) => setVariant("dim", e.target.value)}
          style={{ "--v": `${(Number(v.dim) / 95) * 100}%` } as React.CSSProperties}
          className="w-full"
        />
        <span className="text-center text-xs text-txt-3">Нажми на экран, чтобы выйти</span>
      </label>
    </div>,
    document.body,
  );
}
