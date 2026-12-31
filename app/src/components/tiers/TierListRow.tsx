// Вид «Со сборкой» тир-листа «Мета»: чемп + винрейт + лучшая сборка из builds.json
// (кейстоун, 3 предмета, ботинки, заклинания). Нет сборки — честно «сборки нет».
import { cn } from "@/lib/utils";
import { ChampAvatar as ChampIcon } from "@/components/ChampAvatar";
import { WinRateValue as WinRate } from "@/components/WinRateValue";
import { LOW_SAMPLE_PR as LOW_PICK_RATE } from "@/live/tierRows";
import { IdIcon } from "@/live/IdIcon";
import type { TencentMap, TierBuild } from "@/live/types";
import { TierDeltaBadge } from "./TierDeltaBadge";
import { loc } from "@/i18n";

export function TierListRow({
  r: e,
  sel: a,
  onSel: n,
  build,
  map,
}: {
  r: { id: string; ru: string; wr: number; pr: number; tier: string; prevTier?: string | null; prevDate?: string };
  sel: boolean;
  onSel: () => void;
  build: TierBuild | null | undefined;
  map: TencentMap | null;
}) {
  const has = !!(map && build && (build.keystone || build.items?.length || build.boots || build.spells?.length));
  return (
    <button
      type="button"
      aria-pressed={a}
      onClick={n}
      className={cn(
        "press flex min-w-0 items-center gap-2 rounded-md border-t border-line py-1.5 text-left first:border-t-0 first:pt-0",
        e.pr < LOW_PICK_RATE && !a && "opacity-40",
        a && "bg-[rgb(255_255_255/0.08)]",
      )}
    >
      <ChampIcon id={e.id} size={40} />
      <span className="w-[72px] min-w-0 shrink-0 sm:w-28">
        <span className="block truncate text-sm font-semibold">{loc(e)}</span>
        <span className="flex items-center gap-1">
          <WinRate value={e.wr} className="text-xs" />
          <TierDeltaBadge r={e} />
        </span>
      </span>
      {has ? (
        <span className="flex min-w-0 flex-1 items-center justify-end gap-1">
          {build!.keystone && <IdIcon kind="runes" id={build!.keystone} map={map!} />}
          {(build!.items ?? []).slice(0, 3).map((id, i) => (
            <IdIcon key={id + i} kind="items" id={id} map={map!} />
          ))}
          {build!.boots && <IdIcon kind="items" id={build!.boots} map={map!} />}
          {(build!.spells ?? []).length > 0 && (
            <span className="ml-1 hidden gap-0.5 sm:flex">
              {build!.spells!.map((id) => (
                <IdIcon key={id} kind="spells" id={id} map={map!} size={20} />
              ))}
            </span>
          )}
        </span>
      ) : (
        <span className="flex-1 text-right text-xs text-txt-3">сборки нет</span>
      )}
    </button>
  );
}
