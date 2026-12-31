import detailsJson from "./generated/champion-details.json";
// Данные по чемпиону (lean, abilities, tags) — из data-pipeline (Tencent), собирает scripts/build-data.mjs.
// Ключи — id чемпиона (Wukong — "MonkeyKing", Dr. Mundo — "DrMundo").
export const championDetails = detailsJson as unknown as Record<string, { lean: "ad" | "ap"; [k: string]: any }>;
