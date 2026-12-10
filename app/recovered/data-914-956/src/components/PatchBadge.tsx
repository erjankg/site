// Round badge showing a patch change type (N / up arrows / down arrows / cycle).
// Source: index.html lines ~947–948 (y2, Ir).
import { cn } from "@/lib/utils";
import { CHANGE_TYPE_LABEL } from "@/lib/patchLookup";
import type { ChangeType } from "@/data/patch73";

// min: y2
const BADGE_COLORS: Record<ChangeType, string> = {
  new: "bg-[rgb(214_160_60)] text-black",
  buff: "bg-[rgb(46_160_90)] text-white",
  nerf: "bg-[rgb(200_50_60)] text-white",
  adjust: "bg-[rgb(60_130_220)] text-white",
};

interface PatchBadgeProps {
  type: ChangeType;
  patch?: string;
  size?: number;
  className?: string;
}

// min: Ir
export function PatchBadge({ type, patch, size = 16, className }: PatchBadgeProps) {
  const label = `${CHANGE_TYPE_LABEL[type]}${patch ? ` в ${patch}` : ""}`;
  return (
    <span
      title={label}
      aria-label={label}
      className={cn(
        "pointer-events-none grid place-items-center rounded-pill font-black leading-none ring-2 ring-[rgb(10_12_15)]",
        BADGE_COLORS[type],
        className,
      )}
      style={{ width: size, height: size, fontSize: size * 0.62 }}
    >
      {type === "new" ? (
        "N"
      ) : type === "adjust" ? (
        <svg
          viewBox="0 0 16 16"
          width={size * 0.7}
          height={size * 0.7}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
        >
          <path d="M3 7a5 5 0 0 1 9-2.5M13 9a5 5 0 0 1-9 2.5" />
          <path d="M12 1.5v3h-3M4 14.5v-3h3" />
        </svg>
      ) : (
        <svg
          viewBox="0 0 16 16"
          width={size * 0.72}
          height={size * 0.72}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ transform: type === "nerf" ? "rotate(180deg)" : undefined }}
        >
          <path d="M3.5 9.5 8 5l4.5 4.5" />
          <path d="M3.5 13 8 8.5l4.5 4.5" opacity=".6" />
        </svg>
      )}
    </span>
  );
}
