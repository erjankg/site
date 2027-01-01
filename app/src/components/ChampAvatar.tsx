// Small champion avatar, optionally with a patch buff/nerf badge. min: Ie
import { cn } from "@/lib/utils"; // min: E
import { ChampionIcon } from "./ChampionIcon"; // min: Kp
// EXTERNAL (defined outside this span):
import { usePatchChange } from "@/lib/patchFresh";
import { PatchBadge } from "@/components/PatchBadge"; // min: Ir

interface ChampAvatarProps {
  id: string;
  size?: number;
  className?: string;
  patch?: boolean;
}

// min: Ie
export function ChampAvatar({ patch, ...p }: ChampAvatarProps) {
  return patch ? <Marked {...p} /> : <Plain {...p} />;
}
const Plain = ({ id, size = 32, className }: Omit<ChampAvatarProps, "patch">) => (
  <ChampionIcon id={id} size={size} rounded="xl" className={cn("rounded-sm", size >= 48 && "rounded-md", className)} />
);
function Marked({ id, size = 32, className }: Omit<ChampAvatarProps, "patch">) {
  const icon = <Plain id={id} size={size} className={className} />;
  const change = usePatchChange("champions", id);
  return change ? (
    <span className="relative block shrink-0" style={{ width: size, height: size }}>
      {icon}
      <PatchBadge
        type={change.type}
        patch={change.patch}
        size={size >= 48 ? 13 : 10}
        entity={{ kind: "champions", key: id }}
        className="absolute right-0.5 top-0.5"
      />
    </span>
  ) : (
    icon
  );
}
