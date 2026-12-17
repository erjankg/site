// min: Sm
import { memo } from "react";
import type { PointerEvent } from "react";
import { cn } from "@/lib/utils"; // min: E
import { ChampAvatar as ChampIcon } from "@/components/ChampAvatar"; // min: Ie
import { CHAMPION_BY_ID as championsById } from "@/data/champions"; // min: Se

export const DraggableChamp = memo(function DraggableChamp({
  id: a,
  start: n,
  ghost: t,
}: {
  id: string;
  start: (id: string) => (e: PointerEvent) => void;
  ghost: boolean;
}) {
  return (
    <button
      type="button"
      onPointerDown={n(a)}
      onContextMenu={(i) => i.preventDefault()}
      title={championsById[a]?.ru}
      className={cn(
        "flex w-11 cursor-grab touch-pan-y select-none flex-col items-center gap-0.5 [-webkit-touch-callout:none] active:cursor-grabbing sm:w-14",
        t && "opacity-30",
      )}
    >
      <span className="pointer-events-none block overflow-hidden rounded-md">
        <ChampIcon id={a} size={40} />
      </span>
      <span className="pointer-events-none w-full truncate text-center text-[10px] text-txt-3">
        {championsById[a]?.ru}
      </span>
    </button>
  );
});
