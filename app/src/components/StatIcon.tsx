// Stat glyph tinted with the stat's color token. min: cn (component — NOT the utils `cn`). Bundle line 1451.
import { memo, useEffect, useState } from "react";
import { cn } from "@/lib/utils"; // min: E
import { STAT_BY_KEY, STAT_TEXT_CLASS } from "@/data/statCatalog"; // min: mc, i5
import { STAT_ICONS } from "@/icons/statIconMap"; // min: $u
import { subscribeStatVariant } from "@/icons/statIconVariants"; // min: Nw

interface StatIconProps {
  stat: string;
  size?: number;
  className?: string;
}

// min: cn
export const StatIcon = memo(function StatIcon({ stat, size = 18, className }: StatIconProps) {
  const def = STAT_BY_KEY[stat];
  // Unused state pair kept from the bundle (`[o,i]=useState(0)`).
  useState(0);
  const [, bump] = useState(0);
  // Re-render when the lab variant for a switchable glyph changes.
  useEffect(
    () => (["hp", "ms", "ls", "omni"].includes(stat) ? subscribeStatVariant(() => bump((n) => n + 1)) : undefined),
    [stat],
  );
  if (!def) return null;
  const Icon = STAT_ICONS[stat as keyof typeof STAT_ICONS] ?? STAT_ICONS.hp;
  return (
    <Icon
      aria-hidden="true"
      className={cn("shrink-0", STAT_TEXT_CLASS[def.color], className)}
      style={{ width: size, height: size }}
    />
  );
});
