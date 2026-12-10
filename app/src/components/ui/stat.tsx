import { memo, useState } from "react";
import {
  Sword, Sparkles, Heart, Shield, Zap, Hourglass, Crosshair, Target, Droplet, Droplets,
  Footprints, Anchor, Plus, Coins, Ruler, BatteryCharging, Flame, type LucideIcon,
} from "lucide-react";
import manifest from "@/data/stat-icons.json";
import { cn } from "@/lib/utils";

/* Иконка стата. Порядок: локальная копия (public/icons/stats/…) → riftgg → LoL Wiki →
   линейный значок в цвет стата. Размер фиксирован во всех состояниях — ничего не прыгает.
   ICON_SET переключает стиль, когда выберешь его на странице compare.html. */
export const ICON_SET: "riftgg" | "lolwiki" = "riftgg";

export interface StatDef { key: string; ru: string; en: string; color: string; riftgg: string | null; lolwiki: string | null }
export const STATS: StatDef[] = (manifest as { stats: StatDef[] }).stats;
export const STAT_BY_KEY: Record<string, StatDef> = Object.fromEntries(STATS.map((s) => [s.key, s]));

const GLYPH: Record<string, LucideIcon> = {
  ad: Sword, ap: Sparkles, hp: Heart, armor: Shield, mr: Target, as: Zap, ah: Hourglass,
  crit: Crosshair, critdmg: Flame, mpen: Sparkles, arpen: Sword, hsp: Plus, mana: Droplets,
  ms: Footprints, ls: Droplet, omni: Droplet, tenacity: Anchor, hpregen: Heart, manaregen: Droplets,
  energy: BatteryCharging, range: Ruler, gold: Coins,
};
const COLOR: Record<string, string> = {
  "stat-ad": "text-stat-ad", "stat-ap": "text-stat-ap", "stat-hp": "text-stat-hp", "stat-armor": "text-stat-armor",
  "stat-mr": "text-stat-mr", "stat-as": "text-stat-as", "stat-ah": "text-stat-ah", "stat-crit": "text-stat-crit",
  "stat-mana": "text-stat-mana", "stat-ms": "text-stat-ms", "stat-ls": "text-stat-ls", gold: "text-gold",
};

function sourcesFor(s: StatDef): string[] {
  const ext = (u: string | null) => (u ? (u.split("?")[0].match(/\.(svg|png|webp)$/i)?.[1] ?? "png") : null);
  const prefer = ICON_SET === "riftgg" ? ["riftgg", "lolwiki"] as const : ["lolwiki", "riftgg"] as const;
  const list: string[] = [];
  for (const src of prefer) {
    const u = s[src];
    if (u) list.push(`${import.meta.env.BASE_URL}icons/stats/${src}/${s.key}.${ext(u)}`, u);
  }
  return list;
}

export const StatIcon = memo(function StatIcon({ stat, size = 18, className }: { stat: string; size?: number; className?: string }) {
  const s = STAT_BY_KEY[stat];
  const [i, setI] = useState(0);
  if (!s) return null;
  const list = sourcesFor(s);
  if (i < list.length) {
    return (
      <img
        key={i}
        src={list[i]}
        alt=""
        width={size}
        height={size}
        onError={() => setI((v) => v + 1)}
        className={cn("shrink-0 object-contain", className)}
        style={{ width: size, height: size }}
      />
    );
  }
  const G = GLYPH[stat] ?? Plus;
  return <G aria-hidden="true" className={cn("shrink-0", COLOR[s.color], className)} style={{ width: size, height: size }} strokeWidth={2} />;
});

/** Строка стата как в игре: иконка · цветное «+40» · название. */
export function StatLine({ stat, value }: { stat: string; value: string }) {
  const s = STAT_BY_KEY[stat];
  return (
    <div className="flex items-center gap-3">
      <StatIcon stat={stat} />
      <span className={cn("tnum w-14 font-semibold", COLOR[s?.color ?? ""])}>{value}</span>
      <span className="text-base">{s?.ru}</span>
    </div>
  );
}
