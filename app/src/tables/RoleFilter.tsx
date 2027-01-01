// Линии для списка чемпионов («Статы», «Чемпионы»): иконка и сколько чемпов; «Все» — по желанию.
import { ROLES, type Role } from "@/data/roles"; // min: dt
import { RoleIcon } from "@/components/RoleIcon"; // min: qa
import { Cells } from "@/look/list";

export type RoleFilterValue = Role | "all";

interface RoleFilterProps {
  role: RoleFilterValue;
  setRole: (r: RoleFilterValue) => void;
  counts: Partial<Record<RoleFilterValue, number>>;
  withAll?: boolean;
}

// min: Ac
export function RoleFilter({ role, setRole, counts, withAll }: RoleFilterProps) {
  const n = (k: RoleFilterValue) => counts[k] !== undefined && <span className="nw-n">{counts[k]}</span>;
  return (
    <div className="nw-row">
      <Cells<RoleFilterValue>
        label="Роль"
        className={withAll ? "nw-cells-all" : undefined}
        value={role}
        onPick={setRole}
        list={[
          ...(withAll ? [{ key: "all" as const, title: "Все линии", node: <><span>Все</span>{n("all")}</> }] : []),
          ...ROLES.map((r) => ({ key: r.key, title: r.label, node: <><RoleIcon role={r.key} className="size-4 shrink-0" />{n(r.key)}</> })),
        ]}
      />
    </div>
  );
}
