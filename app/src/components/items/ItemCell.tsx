// min: bx — one cell of the items grid
import { memo } from "react";
import { GameIcon } from "@/components/GameIcon"; // min: be
import { type CatalogItem } from "@/data/catalog";
import { openQuick } from "@/lib/compareBus";
import { soft } from "@/lib/soft";
import { loc, useLang } from "@/i18n";

export const ItemCell = memo(function ItemCell({ it: a }: { it: CatalogItem; go?: (route: string) => void }) {
  useLang(); // memo: перерисовать имя при смене языка
  return (
    <button
      type="button"
      data-item={a.id}
      onClick={() => openQuick({ kind: "items", id: a.id })} // окно и на ПК, и на телефоне; страница — только для Google
      className="group flex min-w-0 flex-col items-center gap-1.5 rounded-md p-1 text-center"
    >
      <span className="block overflow-hidden rounded-md" data-zoom="">
        <GameIcon kind="items" name={a.en} size={56} patch />
      </span>
      <span
        lang="ru"
        data-long={a.ru.split(/[\s-]+/).some((w) => w.length > 10) ? "" : undefined}
        className="line-clamp-3 min-h-8 w-full break-words text-xs leading-4 text-txt-2"
      >
        {soft(loc(a))}
      </span>
      <span data-price="" className="tnum h-3.5 text-xs leading-[14px] text-gold">{a.price ?? ""}</span>
    </button>
  );
});
