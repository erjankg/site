// Item / rune / spell icon with optional patch-change badge and initials fallback.
// Source: index.html line ~952 (be).
import { memo, useState } from "react";
import { cn } from "@/lib/utils";
import { resolveImg } from "@/lib/resolveImg";
import { resolveIcon, type IconKind } from "@/lib/icons";
import { getPatchChange } from "@/lib/patchLookup";
import { PatchBadge } from "@/components/PatchBadge";

interface GameIconProps {
  kind: IconKind;
  name: string;
  size?: number;
  round?: boolean;
  className?: string;
  patch?: boolean; // show patch badge (items/runes only)
  fallbackSrc?: string; // запасной URL (напр. iconOf(entry) из Tencent-словаря), если по имени иконки нет
}

// min: be
export const GameIcon = memo(function GameIcon({ kind, name, size = 48, round, className, patch, fallbackSrc }: GameIconProps) {
  const change = patch && (kind === "items" || kind === "runes") ? getPatchChange(kind, name) : null;
  if (change)
    return (
      <span className="relative inline-block shrink-0" style={{ width: size, height: size }}>
        <GameIcon kind={kind} name={name} size={size} round={round} className={className} />
        <PatchBadge
          type={change.type}
          patch={change.patch}
          size={Math.max(14, Math.round(size * 0.32))}
          entity={{ kind: kind as "items" | "runes", key: name }}
          className="absolute bottom-0.5 left-1/2 -translate-x-1/2"
        />
      </span>
    );

  // NOTE: hooks are called after an early return in the original build (kept as-is).
  const EMPTY = "data:,";
  const byName = resolveImg(resolveIcon(kind, name));
  const fb = fallbackSrc ? resolveImg(fallbackSrc) : "";
  // по имени (инлайн/пак) → иначе запасной URL из словаря (в артефакте маппится в локальный пак, на боевом — прямой URL)
  const finalSrc = byName && byName !== EMPTY ? byName : fb && fb !== EMPTY ? fb : "";
  const [failed, setFailed] = useState(false);
  const radius = round ? "rounded-full" : "rounded-md";

  if (!finalSrc || failed) {
    const initials = name
      .replace(/[^A-Za-z ]/g, " ")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((h) => h[0])
      .join("")
      .toUpperCase();
    return (
      <span
        aria-hidden="true"
        style={{ width: size, height: size, fontSize: Math.round(size * 0.3) }}
        className={cn(
          "grid shrink-0 place-items-center border border-line bg-surface-3 font-display font-bold text-txt-2",
          radius,
          className,
        )}
      >
        {initials}
      </span>
    );
  }

  return (
    <img
      src={finalSrc}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      onError={() => setFailed(true)}
      className={cn("shrink-0 object-cover", kind === "items" && "border border-line", radius, className)}
      style={{ width: size, height: size }}
    />
  );
});
