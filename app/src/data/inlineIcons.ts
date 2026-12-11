// min: P4 — in v43: "/icons/{items,runes,spells}/<slug>.png|webp" → embedded data URI (lines 488–~658).
// Recovered build: items and runes point to the same CDN the old site uses (wildriftfire.com/images/{items,runes}/<slug>.png).
// Spells have no source on the old site → the "/icons/spells/..." path is kept (file missing → GameIcon shows initials).
import iconPaths from "./raw/icon-paths.json";

const CDN = "https://www.wildriftfire.com/images/";
const toCdn = (p: string) => CDN + p.replace(/^\/icons\//, "").replace(/\.webp$/, ".png");

export const INLINE_ICONS: Record<string, string> = Object.fromEntries(
  [...Object.values(iconPaths.items), ...Object.values(iconPaths.runes)].map((p) => [p, toCdn(p)]),
);
