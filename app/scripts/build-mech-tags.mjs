// Теги механик чемпионов из официальных описаний умений WR (что написано в тексте — то и тег).
// Запуск: node scripts/build-mech-tags.mjs <путь к data-pipeline/abilities-en.json>  → docs/draft-research/mechanics-tags.json
// Глобальные ульты по тексту не ловятся надёжно — их список ведёт build-draft-kb.mjs (GLOBAL).
import fs from "node:fs";
const src = process.argv[2];
if (!src) throw new Error("нужен путь к abilities-en.json");
const j = JSON.parse(fs.readFileSync(src, "utf8"));
const R = {
  slow: /\bslow(s|ed|ing)?\b/i,
  hardcc: /\b(stun(s|ned|ning)?|root(s|ed)?|knock(s|ed|ing)? (them |enemies |targets? )?(up|into the air|airborne)|airborne|suppress(es|ed)?|charm(s|ed)?|fear(s|ed)?|taunt(s|ed)?|sleep|polymorph|pull(s|ed|ing)?|snare)/i,
  knockback: /\bknock(s|ed|ing)? (them |enemies |targets? |the enemy )?(back|away|aside)\b|\bpush(es|ed)? (them |enemies |targets? )?(back|away)\b/i,
  dash: /\b(dash(es)?|leap(s)?|blink(s)?|lunge(s)?|jump(s)? to|teleport(s)?|charge(s)? (forward|toward))/i,
  pctHp: /(max(imum)? health|missing health|current health)/i,
  trueDmg: /\btrue damage\b/i,
  untarget: /\b(untargetable|invulnerable|stasis)\b/i,
  cleanse: /\b(remov(e|es|ing) (all )?(crowd control|disables|debuffs)|cleanse|immune to (crowd control|disables))\b/i,
};
const champs = {};
for (const c of j.champions) {
  const t = {};
  for (const a of c.abilities) for (const [k, re] of Object.entries(R)) if (re.test(a.desc ?? "")) (t[k] ??= []).push(a.slot);
  champs[c.slug] = t;
}
const out = {
  _meta: {
    source: "Официальные описания умений Wild Rift (сайт Riot), data-pipeline/abilities-en.json",
    built: new Date().toISOString().slice(0, 10),
    note: "Значение — умения, в тексте которых есть механика. Нет описаний: Chogath, Hwei, Reksai, Sylas, Yunara.",
  },
  champs,
};
fs.writeFileSync(new URL("../docs/draft-research/mechanics-tags.json", import.meta.url), JSON.stringify(out, null, 1) + "\n");
console.log(Object.keys(champs).length, "чемпионов");
