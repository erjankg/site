// Champion square portrait with fallback chain + initials placeholder.
// min: Kp (component), mw (fallbackIconUrl), hw (initials)
import { memo, useState } from "react";
import { cn } from "@/lib/utils"; // min: E
import { resolveImg, useImgPack } from "@/lib/resolveImg";
import { CHAMPION_BY_ID, CHAMPIONS } from "@/data/champions"; // min: Se
// EXTERNAL: Rg — map champId -> local/embedded icon override (defined outside this span)
import { CHAMPION_ICON_OVERRIDES } from "@/data/championIconOverrides"; // min: Rg

// Имя может прийти и как «Kha'Zix», «Lee Sin» — тот же чемпион, что Khazix, LeeSin
const loose = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");
const BY_LOOSE = Object.fromEntries(CHAMPIONS.map((c) => [loose(c.id), c]));

// min: mw
function fallbackIconUrl(id: string): string {
  if (!id) return ""; // имя ещё не загрузилось
  return id === "Norra"
    ? "./champions/Norra.png"
    : `https://cdn.communitydragon.org/latest/champion/${id}/square`;
}

// min: hw
function initials(name: string): string {
  const parts = name.replace(/[^A-Za-z ]/g, " ").trim().split(/\s+/);
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : name.replace(/[^A-Za-z]/g, "").slice(0, 2))
    .toUpperCase()
    .slice(0, 2);
}

interface ChampionIconProps {
  id: string;
  size?: number;
  className?: string;
  rounded?: "xl" | "full";
}

// min: Kp
export const ChampionIcon = memo(function ChampionIcon(p: ChampionIconProps) {
  return <Icon key={useImgPack()} {...p} />;
});
function Icon({ id, size, className, rounded = "xl" }: ChampionIconProps) {
  const champ = CHAMPION_BY_ID[id] ?? BY_LOOSE[loose(id)];
  const sources = [CHAMPION_ICON_OVERRIDES[id], champ?.icon, fallbackIconUrl(id)].filter(Boolean) as string[];
  const [srcIndex, setSrcIndex] = useState(0);
  const name = champ?.name ?? id;
  // NB: rounded "xl" maps to rounded-md in the source (verbatim)
  const radius = rounded === "full" ? "rounded-full" : "rounded-md";
  const sizeStyle = size ? { width: size, height: size } : undefined;
  const fluid = size ? "" : "w-full aspect-square";

  if (srcIndex >= sources.length) {
    return (
      <span
        aria-hidden="true"
        style={{ ...sizeStyle, fontSize: size ? Math.round(size * 0.34) : undefined }}
        className={cn(
          "grid shrink-0 place-items-center bg-secondary font-display font-bold text-muted-foreground",
          !size && "text-lg",
          fluid,
          radius,
          className,
        )}
      >
        {initials(name)}
      </span>
    );
  }

  return (
    <img
      key={srcIndex}
      src={resolveImg(sources[srcIndex])}
      alt=""
      width={size ?? 120}
      height={size ?? 120}
      loading="lazy"
      decoding="async"
      draggable={false}
      onError={() => setSrcIndex((i) => i + 1)}
      style={sizeStyle}
      className={cn("block shrink-0 bg-secondary object-cover", fluid, radius, className)}
    />
  );
}
