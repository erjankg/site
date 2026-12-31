// Статы предмета плитками — одинаково в окне и на странице: подпись, значок и прибавка своим цветом.
import { StatIcon } from "@/components/StatIcon";
import { STAT_FORMATTERS } from "@/data/statFormatters";
import { STAT_BY_KEY, STAT_TEXT_CLASS } from "@/data/statCatalog";
import type { CatalogItem } from "@/data/catalog";
import { Tile } from "@/look/parts";
import { loc } from "@/i18n";

export const hasStats = (it: CatalogItem) => Object.keys(it.stats ?? {}).some((k) => STAT_FORMATTERS[k]);

export function ItemStatTiles({ it }: { it: CatalogItem }) {
  if (!hasStats(it)) return null;
  return (
    <dl className="nw-tiles" data-wrap="">
      {Object.entries(it.stats ?? {}).map(([k, v]) => {
        const f = STAT_FORMATTERS[k];
        if (!f) return null;
        const def = STAT_BY_KEY[f.stat];
        return (
          <Tile
            key={k}
            label={loc(def)}
            tone={STAT_TEXT_CLASS[def?.color ?? ""]}
            value={
              <span className="inline-flex items-center gap-1.5">
                <StatIcon stat={f.stat} size={16} />
                {f.fmt(v!)}
              </span>
            }
          />
        );
      })}
    </dl>
  );
}
