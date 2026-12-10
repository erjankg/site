// Normalized champion list + lookup map. Recovered from bundle v43, line ~1352.
import { championsData } from "./roster"; // min: cw
import { ROSTER_ROLE_TO_ROLE, type Role } from "./roles"; // min: uw
import { normalizeSearch } from "@/lib/normalizeSearch"; // min: ca

export interface Champion {
  id: string;
  name: string;
  ru: string;
  alt: string;
  roles: Role[];
  icon: string;
  search: string;
}

// min: ma
export const CHAMPIONS: Champion[] = championsData.champions.map((c) => ({
  id: c.key,
  name: c.name,
  ru: c.ru,
  alt: c.ru,
  roles: c.roles.map((r) => ROSTER_ROLE_TO_ROLE[r]).filter(Boolean),
  icon: c.icon,
  search: [c.name, c.ru, c.key].map(normalizeSearch).join("|"),
}));

// min: Se
export const CHAMPION_BY_ID: Record<string, Champion> = Object.fromEntries(
  CHAMPIONS.map((c) => [c.id, c]),
);
