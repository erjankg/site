import { memo, useState } from "react";
import { CHAMP_BY_ID, fallbackIconUrl } from "@/data/champions";
import { cn } from "@/lib/utils";

/* Портрет. Цепочка: icon из JSON → CommunityDragon по key → инициалы.
   Размер задан заранее во всех трёх состояниях → смена картинки ничего не двигает. */
export const Portrait = memo(function Portrait({
  id,
  size,
  className,
  rounded = "full",
}: {
  id: string;
  /** px; без size — тянется на ширину родителя (квадрат) */
  size?: number;
  className?: string;
  rounded?: "full" | "xl";
}) {
  const champ = CHAMP_BY_ID[id];
  const sources = [champ?.icon, fallbackIconUrl(id)].filter(Boolean) as string[];
  const [stage, setStage] = useState(0);
  const name = champ?.name ?? id;
  const shape = rounded === "full" ? "rounded-full" : "rounded-xl";
  const box = size ? { width: size, height: size } : undefined;
  const fluid = size ? "" : "w-full aspect-square";

  if (stage >= sources.length) {
    return (
      <span
        aria-hidden="true"
        style={{ ...box, fontSize: size ? Math.round(size * 0.34) : undefined }}
        className={cn(
          "grid shrink-0 place-items-center bg-secondary font-display font-bold text-muted-foreground",
          !size && "text-lg",
          fluid, shape, className
        )}
      >
        {initials(name)}
      </span>
    );
  }
  return (
    <img
      key={stage}
      src={sources[stage]}
      alt=""
      width={size ?? 120}
      height={size ?? 120}
      loading="lazy"
      decoding="async"
      draggable={false}
      onError={() => setStage((s) => s + 1)}
      style={box}
      className={cn("block shrink-0 bg-secondary object-cover", fluid, shape, className)}
    />
  );
});

function initials(name: string) {
  const words = name.replace(/[^A-Za-z ]/g, " ").trim().split(/\s+/);
  return (words.length > 1 ? words[0][0] + words[1][0] : name.replace(/[^A-Za-z]/g, "").slice(0, 2)).toUpperCase().slice(0, 2);
}
