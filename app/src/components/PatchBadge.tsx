// Round badge showing a patch change type (N / up arrows / down arrows / cycle).
// Source: index.html lines ~947–948 (y2, Ir).
import { cn } from "@/lib/utils";
import { CHANGE_TYPE_LABEL } from "@/lib/patchLookup";
import { type ChangeType } from "@/data/patch73";
import { openPatchInfo, type EntRef } from "@/lib/compareBus";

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
  /** Если задано — значок кликабелен и открывает окно «что изменилось» */
  entity?: EntRef;
}

// min: Ir
export function PatchBadge({ type, patch, size = 16, className, entity }: PatchBadgeProps) {
  const label = `${CHANGE_TYPE_LABEL[type]}${patch ? ` в ${patch}` : ""}`;
  return (
    <span
      title={label}
      aria-label={label}
      {...(entity
        ? {
            role: "button",
            tabIndex: 0,
            onClick: (e: React.MouseEvent) => {
              e.preventDefault();
              e.stopPropagation();
              openPatchInfo(entity);
            },
            onKeyDown: (e: React.KeyboardEvent) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                e.stopPropagation();
                openPatchInfo(entity);
              }
            },
          }
        : {})}
      className={cn(
        "grid place-items-center rounded-pill font-black leading-none ring-2 ring-[rgb(10_12_15)]",
        entity ? "cursor-pointer before:absolute before:-inset-2 before:content-['']" : "pointer-events-none",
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
