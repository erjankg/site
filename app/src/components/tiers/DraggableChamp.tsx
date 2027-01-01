// min: Sm
import { soft } from "@/lib/soft";
import { memo } from "react";
import type { PointerEvent } from "react";
import { cn } from "@/lib/utils"; // min: E
import { ChampAvatar as ChampIcon } from "@/components/ChampAvatar"; // min: Ie
import { CHAMPION_BY_ID as championsById } from "@/data/champions"; // min: Se
import { GameIcon } from "@/components/GameIcon";
import { itemsById, runesById } from "@/data/catalog";
import { nameFit } from "@/look/parts";
import { loc, useLang } from "@/i18n";

export const DraggableChamp = memo(function DraggableChamp({
  id: a,
  start: n,
  ghost: t,
  kind = "champs",
}: {
  id: string;
  start: (id: string) => (e: PointerEvent) => void;
  ghost: boolean;
  kind?: "champs" | "items" | "runes";
}) {
  const ent = kind === "items" ? itemsById[a] : kind === "runes" ? runesById[a] : null;
  useLang();
  const label = loc(ent ?? championsById[a]);
  return (
    <button
      type="button"
      data-drag={kind}
      onPointerDown={n(a)}
      onContextMenu={(i) => i.preventDefault()}
      title={label}
      className={cn(
        "flex w-11 cursor-grab touch-pan-y select-none flex-col items-center gap-0.5 [-webkit-touch-callout:none] active:cursor-grabbing sm:w-14",
        t && "opacity-30",
      )}
    >
      <span className="pointer-events-none block overflow-hidden rounded-md">
        {ent ? <GameIcon kind={kind as "items" | "runes"} name={ent.en} size={40} round={kind === "runes"} /> : <ChampIcon id={a} size={40} />}
      </span>
      <span lang="ru" data-name={ent ? undefined : nameFit(label ?? "")} className="pointer-events-none w-full truncate text-center text-xs text-txt-3">
        {ent ? soft(label ?? "") : label}
      </span>
    </button>
  );
});
