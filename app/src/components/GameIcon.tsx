// Item / rune / spell icon with optional patch-change badge and initials fallback.
// Source: index.html line ~952 (be).
import { memo, useState } from "react";
import { cn } from "@/lib/utils";
import { resolveImg, useImgPack } from "@/lib/resolveImg";
import { resolveIcon, type IconKind } from "@/lib/icons";
import { usePatchChange } from "@/lib/patchFresh";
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
export const GameIcon = memo(function GameIcon({ patch, ...p }: GameIconProps) {
  return patch && (p.kind === "items" || p.kind === "runes") ? <Marked {...p} kind={p.kind} /> : <Plain {...p} />;
});

/** Иконка со значком «усилено / ослаблено в таком-то патче». */
function Marked({ kind, ...p }: Omit<GameIconProps, "patch" | "kind"> & { kind: "items" | "runes" }) {
  const change = usePatchChange(kind, p.name);
  const size = p.size ?? 48;
  if (!change) return <Plain kind={kind} {...p} />;
  return (
    // block, как и сама картинка: строчный элемент добавлял снизу 6 px — названия у предметов со значком стояли ниже соседних
    <span className="relative block shrink-0" style={{ width: size, height: size }}>
      <Plain kind={kind} {...p} />
      <PatchBadge type={change.type} patch={change.patch} size={Math.max(10, Math.round(size * 0.24))} entity={{ kind, key: p.name }} className="absolute right-0.5 top-0.5" />
    </span>
  );
}

const Plain = (p: Omit<GameIconProps, "patch">) => <Img key={useImgPack()} {...p} />;
function Img({ kind, name, size = 48, round, className, fallbackSrc }: Omit<GameIconProps, "patch">) {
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
}
