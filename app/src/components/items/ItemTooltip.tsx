// min: wx — hover tooltip for the items grid (mouse only), rendered in a portal above the hovered cell.
// Imperative API via ref: show(item, anchorEl) / hide().
import { forwardRef, useImperativeHandle, useState } from "react";
import { createPortal } from "react-dom"; // min: ra
import { StatIcon } from "@/components/StatIcon"; // min: cn
import { STAT_FORMATTERS } from "@/data/statFormatters"; // min: vt
import { type CatalogItem } from "@/data/catalog";
import { ItemStat } from "./ItemStat"; // min: w5
import { pickDesc } from "@/components/DescText";
import { getLang, loc } from "@/i18n";

export type ItemTooltipHandle = { show: (it: CatalogItem, el: HTMLElement) => void; hide: () => void };

export const ItemTooltip = forwardRef<ItemTooltipHandle>(function ItemTooltip(_a, n) {
  const [t, s] = useState<{ it: CatalogItem; x: number; y: number } | null>(null);
  useImperativeHandle(
    n,
    () => ({
      show: (l, d) => {
        const p = d.getBoundingClientRect();
        s({ it: l, x: p.left + p.width / 2, y: p.top });
      },
      hide: () => s(null),
    }),
    [],
  );
  if (!t) return null;
  const { it: o } = t;
  const i = 260;
  return createPortal(
    <div
      role="tooltip"
      className="growth-tip pointer-events-none fixed z-50 rounded-md p-3 text-sm shadow-pop"
      style={{
        width: i,
        left: Math.min(Math.max(8, t.x - i / 2), window.innerWidth - i - 8),
        top: Math.max(8, t.y - 8),
        transform: "translateY(-100%)",
      }}
    >
      <div className="flex items-center gap-2">
        <span className="min-w-0 flex-1 truncate font-semibold">{loc(o)}</span>
        {o.price ? (
          <span className="tnum inline-flex items-center gap-1 text-gold">
            <StatIcon stat="gold" size={14} />
            {o.price}
          </span>
        ) : null}
      </div>
      {o.stats ? (
        <div className="mt-2 flex flex-col gap-1">
          {Object.entries(o.stats).map(([l, d]) => STAT_FORMATTERS[l] && <ItemStat key={l} k={l} v={d!} small />)}
        </div>
      ) : null}
      {o.desc.ru.length ? <p className="mt-2 line-clamp-4 text-xs leading-relaxed text-txt-2">{pickDesc(o.desc, getLang())[0]}</p> : null}
      <p className="mt-2 text-xs text-txt-3">Клик — подробнее</p>
    </div>,
    document.body,
  );
});
