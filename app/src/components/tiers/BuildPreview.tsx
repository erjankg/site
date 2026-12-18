// Компактно: кейстоун + 3 предмета из builds.json — в полосе выбранного чемпа тир-листа «Мета».
import { IdIcon } from "@/live/IdIcon";
import type { TencentMap, TierBuild } from "@/live/types";

export function BuildPreview({ build, map }: { build: TierBuild | null | undefined; map: TencentMap | null }) {
  if (!build || !map) return null;
  return (
    <span className="flex shrink-0 items-center gap-0.5">
      {build.keystone && <IdIcon kind="runes" id={build.keystone} map={map} />}
      {(build.items ?? []).slice(0, 3).map((id, i) => (
        <IdIcon key={id + i} kind="items" id={id} map={map} />
      ))}
    </span>
  );
}
