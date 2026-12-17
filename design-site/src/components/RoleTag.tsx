// Role icon (role-colored) + optional label. min: Z6 (component), q6 (role colors). Bundle lines 1448–1449.
import { cn } from "@/lib/utils"; // min: E
import { ROLE_LABEL, type Role } from "@/data/roles"; // min: Ha
import { RoleIcon } from "@/components/RoleIcon"; // min: qa

// min: q6
export const ROLE_TEXT_CLASS: Record<Role, string> = {
  top: "text-role-top",
  jungle: "text-role-jungle",
  mid: "text-role-mid",
  adc: "text-role-adc",
  support: "text-role-support",
};

// min: Z6
export function RoleTag({ role, label = true, className }: { role: Role; label?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-sm text-txt-2", className)} title={ROLE_LABEL[role]}>
      <RoleIcon role={role} className={cn("size-4", ROLE_TEXT_CLASS[role])} />
      {label ? ROLE_LABEL[role] : <span className="sr-only">{ROLE_LABEL[role]}</span>}
    </span>
  );
}
