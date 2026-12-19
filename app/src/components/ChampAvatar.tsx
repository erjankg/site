// Small champion avatar, optionally with a patch buff/nerf badge. min: Ie
import { cn } from "@/lib/utils"; // min: E
import { ChampionIcon } from "./ChampionIcon"; // min: Kp
// EXTERNAL (defined outside this span):
import { getPatchChange } from "@/lib/patchLookup"; // min: zp
import { PatchBadge } from "@/components/PatchBadge"; // min: Ir

interface ChampAvatarProps {
  id: string;
  size?: number;
  className?: string;
  patch?: boolean;
}

// min: Ie
export function ChampAvatar({ id, size = 32, className, patch }: ChampAvatarProps) {
  const icon = (
    <ChampionIcon id={id} size={size} rounded="xl" className={cn("rounded-sm", size >= 48 && "rounded-md", className)} />
  );
  const change = patch ? getPatchChange("champions", id) : null;
  return change ? (
    <span className="relative inline-block shrink-0">
      {icon}
      <PatchBadge
        type={change.type}
        patch={change.patch}
        size={size >= 48 ? 13 : 10}
        entity={{ kind: "champions", key: id }}
        className="absolute -right-0.5 -top-0.5"
      />
    </span>
  ) : (
    icon
  );
}
