// min: B4 — rank emblem images (webp, base64 in v43, index.html line ~918). Keys in source order:
//   diamond_plus, master_plus, challenger, apex, grandmaster
// Recovered build: NOT embedded and no source found on the old site → RankIcon falls back to
// ./icons/ranks/{Diamond,Master,Challenger,Sovereign}.webp (files missing — see RECOVERY.md).
export type RankEmblemKey = "diamond_plus" | "master_plus" | "challenger" | "apex" | "grandmaster";
export const RANK_EMBLEMS: Partial<Record<string, string>> = {};
