// Собирает src/draft/kb.json из docs/draft-research: чемпионы, связки, матчапы, про-драфты.
// Запуск: node scripts/build-draft-kb.mjs [index.json] — без аргумента список чемпионов берётся из ветки data-hero-tech.
import fs from "node:fs";
const dir = new URL("../docs/draft-research/", import.meta.url);
const read = (f, d) => (fs.existsSync(new URL(f, dir)) ? JSON.parse(fs.readFileSync(new URL(f, dir), "utf8")) : d);
const index = process.argv[2]
  ? JSON.parse(fs.readFileSync(process.argv[2], "utf8"))
  : await (await fetch("https://raw.githubusercontent.com/erjankg/site/data-hero-tech/index.json")).json();
const loose = (s) => String(s).toLowerCase().replace(/[^a-z]/g, "");
const canon = new Map(index.champions.map((c) => [loose(c.nameEN), c.nameEN]));
for (const [a, b] of [["wukong", "monkeyking"], ["monkeyking", "wukong"], ["nunuwillump", "nunu"]]) if (!canon.has(a) && canon.has(b)) canon.set(a, canon.get(b));
const bad = new Set();
const key = (s) => canon.get(loose(s)) ?? (bad.add(s), null);

const LANES = ["Baron", "Jungle", "Mid", "Dragon", "Support"];
const TAGS = ["front", "engage", "peel", "cc", "knockup", "poke", "burst", "dps", "aoe", "pick", "split", "mobility", "heal", "shield", "waveclear", "objective", "invade"];
const num = (x, d = 0) => (Number.isFinite(+x) ? Math.max(0, Math.min(3, +x)) : d);

const champs = {};
for (const [k0, c] of Object.entries(read("champions-kb.json", {}))) {
  if (k0.startsWith("_")) continue;
  const k = key(k0);
  if (!k) continue;
  const t = {};
  for (const g of TAGS) if (num(c.tags?.[g])) t[g] = num(c.tags[g]);
  const dmg = /^mix/i.test(c.damage) ? "mix" : /^ap/i.test(c.damage) ? "AP" : "AD";
  champs[k] = {
    roles: (c.roles ?? []).filter((r) => LANES.includes(r)),
    dmg,
    t,
    curve: [0, 1, 2].map((i) => num(c.curve?.[i], 2)),
    skill: num(c.skillcap, 2),
    ...(c.jungle?.clear != null ? { clear: num(c.jungle.clear) } : {}),
    ...(c.ccImmune === true ? { ccImmune: true } : {}),
    ...(c.shred === true ? { shred: true } : {}),
    ...(["easy", "hard", "no"].includes(c.shieldBreak) ? { shieldBreak: c.shieldBreak } : {}),
  };
}

const ms = read("matchups-setups.json", {});
const setups = (ms.setups ?? []).flatMap((s) => {
  const cs = (s.champs ?? []).map(key);
  if (cs.length < 2 || cs.includes(null) || !s.why) return [];
  return [{ champs: cs, why: s.why, by: (s.counteredBy ?? []).map(key).filter(Boolean), w: Math.max(1, num(s.strength, 1)) }];
});
const matchups = (ms.matchups ?? []).flatMap((m) => {
  const [a, b, fav] = [key(m.a), key(m.b), key(m.favored)];
  if (!a || !b || (fav !== a && fav !== b) || !LANES.includes(m.lane) || !m.why) return [];
  return [{ a: fav, b: fav === a ? b : a, lane: m.lane, why: m.why, w: Math.max(1, num(m.severity, 1)) }];
});
for (const [lvl, list] of Object.entries(ms.antiShield?.buyers ?? {}))
  for (const c of Array.isArray(list) ? list : []) {
    const k = key(c.key ?? c);
    if (k && champs[k] && ["easy", "hard", "no"].includes(lvl)) champs[k].shieldBreak = lvl;
  }

const games = read("pro-drafts.json", []);
const list = Array.isArray(games) ? games : games.games ?? [];
// Старые сезоны о нынешней мете ничего не говорят: берём последние 400 дней
const since = new Date(Date.now() - 400 * 864e5).toISOString().slice(0, 10);
const fresh = list.filter((g) => g.date && g.date >= since && (g.blue?.picks?.length || g.red?.picks?.length));
const seen = {};
for (const g of fresh) {
  const s = new Set();
  for (const t of [g.blue, g.red]) for (const x of [...(t?.bans ?? []), ...(t?.picks ?? []).map((p) => p?.champ ?? p)]) if (x) s.add(key(x));
  s.delete(null);
  for (const k of s) seen[k] = (seen[k] ?? 0) + 1;
}
const presence = Object.fromEntries(Object.entries(seen).map(([k, n]) => [k, Math.round((n / fresh.length) * 1000) / 1000]).filter(([, p]) => p >= 0.05).sort((a, b) => b[1] - a[1]));

fs.writeFileSync(new URL("../src/draft/kb.json", import.meta.url), JSON.stringify({ champs, setups, matchups, pro: { games: fresh.length, presence } }) + "\n");
console.log({ champs: Object.keys(champs).length, missing: index.champions.map((c) => c.nameEN).filter((k) => !champs[k]).length, setups: setups.length, matchups: matchups.length, proAll: list.length, proFresh: fresh.length, unknownKeys: [...bad] });
