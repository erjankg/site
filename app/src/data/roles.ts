// Lane/role config. Recovered from bundle v43, line ~1352.

export type Role = "top" | "jungle" | "mid" | "adc" | "support" | (string & {});

// min: dt
export const ROLES: { key: Role; label: string }[] = [
  { key: "top", label: "Топ" },
  { key: "jungle", label: "Лес" },
  { key: "mid", label: "Мид" },
  { key: "adc", label: "АДК" },
  { key: "support", label: "Саппорт" },
];

// min: Ha
export const ROLE_LABEL: Record<Role, string> = Object.fromEntries(
  ROLES.map((r) => [r.key, r.label]),
) as Record<Role, string>;

// Roster role names -> internal role keys. min: uw
export const ROSTER_ROLE_TO_ROLE: Record<string, Role> = {
  Top: "top",
  Jungle: "jungle",
  Mid: "mid",
  Adc: "adc",
  Support: "support",
};
