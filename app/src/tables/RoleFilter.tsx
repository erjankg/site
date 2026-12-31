// Role chip group (5 roles, optional "Все"), container-query responsive. min: Ac. Bundle line 1451.
import { cn } from "@/lib/utils"; // min: E
import { ROLES, type Role } from "@/data/roles"; // min: dt
import { RoleIcon } from "@/components/RoleIcon"; // min: qa
import { FilterChip } from "@/components/FilterChip"; // min: Ad

export type RoleFilterValue = Role | "all";

interface RoleFilterProps {
  role: RoleFilterValue;
  setRole: (r: RoleFilterValue) => void;
  counts: Partial<Record<RoleFilterValue, number>>;
  withAll?: boolean;
}

// min: Ac
export function RoleFilter({ role, setRole, counts, withAll }: RoleFilterProps) {
  return (
    <div className="@container min-w-0">
      <div
        role="group"
        aria-label="Роль"
        data-tray={withAll ? "all" : ""}
        className={cn(
          "grid gap-1 @[36rem]:flex @[36rem]:flex-wrap @[36rem]:gap-1.5",
          withAll ? "grid-cols-[auto_repeat(5,minmax(0,1fr))]" : "grid-cols-5",
        )}
      >
        {withAll && (
          <FilterChip active={role === "all"} onClick={() => setRole("all")}>
            Все
            <span className="tnum pl-1 text-sm opacity-60">{counts.all}</span>
          </FilterChip>
        )}
        {ROLES.map((r) => (
          <FilterChip
            key={r.key}
            className="!w-full @[36rem]:!w-auto"
            iconOnly
            active={role === r.key}
            onClick={() => setRole(r.key)}
            icon={<RoleIcon role={r.key} />}
            count={counts[r.key] ?? 0}
            title={r.label}
          >
            {r.label}
          </FilterChip>
        ))}
      </div>
    </div>
  );
}
