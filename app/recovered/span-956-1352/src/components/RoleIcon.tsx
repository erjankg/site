// Role icon rendered as a CSS mask tinted with currentColor.
// min: qa (component), gw (roleIconUrl)
import { memo } from "react";
import { cn } from "@/lib/utils"; // min: E
import type { Role } from "@/data/roles";
// EXTERNAL: R4 — map role -> embedded icon data URL (defined outside this span)
import { ROLE_ICON_URLS } from "@/data/roleIcons"; // min: R4

// min: gw
const roleIconUrl = (role: Role): string => ROLE_ICON_URLS[role] ?? `./icons/roles/${role}.png`;

// min: qa
export const RoleIcon = memo(function RoleIcon({ role, className }: { role: Role; className?: string }) {
  const url = `url("${roleIconUrl(role)}")`;
  return (
    <span
      aria-hidden="true"
      className={cn("inline-block size-4 shrink-0 bg-current", className)}
      style={{
        WebkitMaskImage: url,
        maskImage: url,
        WebkitMaskSize: "contain",
        maskSize: "contain",
        WebkitMaskRepeat: "no-repeat",
        maskRepeat: "no-repeat",
        WebkitMaskPosition: "center",
        maskPosition: "center",
      }}
    />
  );
});
