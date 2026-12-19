// Resolve item/rune/spell display name -> icon URL. Source: index.html lines ~948–952 (v2, x2, S2, P2, ti, R2, B2).
import iconPaths from "@/data/raw/icon-paths.json"; // v2 / x2 / S2 transcribed verbatim
import { INLINE_ICONS } from "@/data/inlineIcons";
import liveIcons from "@/data/raw/live-icons.json"; // иконки из живых данных Tencent (scripts/gen-catalog.mjs)
const LIVE = liveIcons as Partial<Record<IconKind, Record<string, string>>>;
// «Blade of the Ruined King» = «Blade of The Ruined King» = «blade-of-the-ruined-king»
const loose = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const LIVE_LOOSE = Object.fromEntries(Object.entries(LIVE).map(([k, m]) => [k, Object.fromEntries(Object.entries(m!).map(([n, u]) => [loose(n), u]))])) as typeof LIVE;

export type IconKind = "items" | "runes" | "spells";

// min: P2 (alias ti) = { items: v2, runes: x2, spells: S2 }
export const ICON_PATHS = iconPaths as Record<IconKind, Record<string, string>>;

// min: R2 — same maps keyed by lowercase name
const ICON_PATHS_LOWER = {
  items: Object.fromEntries(Object.entries(ICON_PATHS.items).map(([e, a]) => [e.toLowerCase(), a])),
  runes: Object.fromEntries(Object.entries(ICON_PATHS.runes).map(([e, a]) => [e.toLowerCase(), a])),
  spells: Object.fromEntries(Object.entries(ICON_PATHS.spells).map(([e, a]) => [e.toLowerCase(), a])),
} as Record<IconKind, Record<string, string>>;

// min: B2 — exact name, then case-insensitive; path replaced by inlined data URI (P4) when present
export function resolveIcon(kind: IconKind, name: string): string | undefined {
  const live = LIVE[kind]?.[name] ?? LIVE_LOOSE[kind]?.[loose(name)];
  if (live) return live;
  const n = ICON_PATHS[kind][name] ?? ICON_PATHS_LOWER[kind][name.toLowerCase()];
  return n ? INLINE_ICONS[n] ?? n : undefined;
}
