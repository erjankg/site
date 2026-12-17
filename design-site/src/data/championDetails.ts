import detailsJson from "./generated/champion-details.json";
// min: fc (aliased as g5 in tier-list code) — per-champion detail records (lean, abilities, qual, tags,
// counters, countersDate, guide{patch,date,role,builds[{title,items{starting,core,boots,finalBuild}}],runes,spells,skillOrder,matchups}).
// DATA: per-champion objects vy…ax (Aatrox…Zyra), index.html lines ~<before 1620>–1628. Not transcribed (out of scope).
// The map itself (end of line 1628) is:
//   fc={Aatrox:vy,Ahri:xy,…,MonkeyKing:Qv,…,Yunara:Yv,Yuumi:Kv,Zed:qv,Zeri:Zv,Ziggs:_v,Zilean:$v,Zoe:ex,Zyra:ax}
// Keys are champion ids (note: Wukong is "MonkeyKing", Dr. Mundo is "DrMundo").
export interface GuideEntry { en: string; ru: string }
export interface ChampionGuide {
  patch: string;
  date: string | null;
  role: string;
  builds: { title: string; items: { starting: GuideEntry[]; core: GuideEntry[]; boots: GuideEntry[]; finalBuild: GuideEntry[] } }[];
  runes: GuideEntry[];
  spells: { combo: string; wr: number; pr: number }[];
  skillOrder: { ability: string; levels: number[] }[];
  matchups: { lane: string; best: { id: string; wr: number }[]; worst: { id: string; wr: number }[] }[];
}
// Generated data: src/data/generated/champion-details.json (scripts/build-data.mjs).
export const championDetails = detailsJson as unknown as Record<string, { lean: "ad" | "ap"; guide?: ChampionGuide; [k: string]: any }>;
