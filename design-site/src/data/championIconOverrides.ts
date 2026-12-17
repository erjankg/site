// min: Rg — in v43 this was a champId → base64 webp map (lines 83–~190) for the portraits.
// Recovered build: no embedded images. Portraits come from the roster's Data Dragon URLs
// (ChampionIcon falls back to communitydragon / ./champions/Norra.png, then initials).
export const CHAMPION_ICON_OVERRIDES: Record<string, string> = {};
