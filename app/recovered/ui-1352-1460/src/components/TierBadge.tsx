// Tier badge (S+..D). min: Qt (component), K6 (colors). Bundle line 1448.
import { cn } from "@/lib/utils"; // min: E
import type { Tier } from "@/data/tierStats";

// min: K6
export const TIER_CLASSES: Record<Tier, string> = {
  "S+": "bg-tier-splus/15 text-tier-splus",
  S: "bg-tier-s/15 text-tier-s",
  A: "bg-tier-a/15 text-tier-a",
  B: "bg-tier-b/15 text-tier-b",
  C: "bg-tier-c/15 text-tier-c",
  D: "bg-tier-d/15 text-tier-d",
};

// min: Qt
export function TierBadge({ tier, size = "md" }: { tier: Tier; size?: "sm" | "md" }) {
  return (
    <span
      aria-label={`Тир ${tier}`}
      className={cn(
        "inline-grid place-items-center rounded-sm font-display font-extrabold tnum",
        size === "sm" ? "h-6 w-8 text-sm" : "h-7 w-9 text-base",
        TIER_CLASSES[tier],
      )}
    >
      {tier}
    </span>
  );
}
