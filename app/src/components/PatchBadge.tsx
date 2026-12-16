// Round badge showing a patch change type (N / up arrows / down arrows / cycle).
// Source: index.html lines ~947–948 (y2, Ir).
import { useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";
import { getPatchChange } from "@/lib/patchLookup";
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
  const [tip, setTip] = useState<{ x: number; y: number } | null>(null);
  const details = entity && entity.kind !== "system" ? getPatchChange(entity.kind, entity.key)?.details ?? [] : [];
  const label = `${CHANGE_TYPE_LABEL[type]}${patch ? ` в ${patch}` : ""}`;
  return (
    <span
      aria-label={label}
      onPointerEnter={entity && details.length ? (e) => { if (e.pointerType === "mouse") { const r = e.currentTarget.getBoundingClientRect(); setTip({ x: r.left + r.width / 2, y: r.top }); } } : undefined}
      onPointerLeave={() => setTip(null)}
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
      {tip &&
        createPortal(
          <div
            className="glass-inset pointer-events-none fixed z-[95] w-64 -translate-x-1/2 -translate-y-full rounded-lg border border-line-strong bg-[rgb(14_16_20/0.94)] p-2.5 text-left text-xs font-normal leading-snug text-txt shadow-pop backdrop-blur"
            style={{ left: Math.min(Math.max(tip.x, 140), window.innerWidth - 140), top: tip.y - 8 }}
          >
            <b className="mb-1 block text-[11px] uppercase tracking-wide text-txt-3">{label}</b>
            <ul className="flex flex-col gap-1">
              {details.slice(0, 6).map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          </div>,
          document.body,
        )}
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
