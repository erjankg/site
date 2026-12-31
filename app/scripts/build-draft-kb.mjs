// Собирает src/draft/kb.json из docs/draft-research: чемпионы, связки, матчапы, про-драфты.
// Запуск: node scripts/build-draft-kb.mjs [index.json] — без аргумента список чемпионов берётся из ветки data-hero-tech.
import fs from "node:fs";
import { proStats } from "./pro-stats.mjs";
const dir = new URL("../docs/draft-research/", import.meta.url);
const read = (f, d) => (fs.existsSync(new URL(f, dir)) ? JSON.parse(fs.readFileSync(new URL(f, dir), "utf8")) : d);
const index = process.argv[2]
  ? JSON.parse(fs.readFileSync(process.argv[2], "utf8"))
  : await (await fetch("https://raw.githubusercontent.com/erjankg/site/data-hero-tech/index.json")).json();
const loose = (s) => String(s).toLowerCase().replace(/[^a-z]/g, "");
const canon = new Map(index.champions.map((c) => [loose(c.nameEN), c.nameEN]));
for (const [a, b] of [["wukong", "monkeyking"], ["monkeyking", "wukong"], ["nunuwillump", "nunu"], ["nunuandwillump", "nunu"]]) if (!canon.has(a) && canon.has(b)) canon.set(a, canon.get(b));
const bad = new Set();
const key = (s) => canon.get(loose(s)) ?? (bad.add(s), null);

const LANES = ["Baron", "Jungle", "Mid", "Dragon", "Support"];
// Имена — как на сайте
const ru = (x) => x.replaceAll("Аатрокс", "Атрокс");
const TAGS = ["front", "engage", "peel", "cc", "knockup", "poke", "burst", "dps", "aoe", "pick", "split", "mobility", "heal", "shield", "waveclear", "objective", "invade"];
const num = (x, d = 0) => (Number.isFinite(+x) ? Math.max(0, Math.min(3, +x)) : d);

// Неуязвим к контролю всё время ульты (2). Остальные гасят одно умение — это слабее (1)
const FULL_IMMUNE = new Set(["Olaf"]);
// Начинают бой ПЕРВЫМИ (P73): заходят в пятерых сами. Braum, Galio, Akali, Graves — хороши, когда бой уже начат, сюда не входят
// Глобальный вход (P110): прилетают в бой с любой точки карты — ответ на сплит
const GLOBAL = new Set(["Shen", "TwistedFate", "Pantheon", "Galio", "Nocturne", "Karthus", "Soraka"].map((x) => canon.get(loose(x))).filter(Boolean));
const INIT = new Set(["Malphite", "Alistar", "Amumu", "Nautilus", "Leona", "Rell", "Sejuani", "JarvanIV", "Vi", "Zac", "Ornn", "Rakan", "Nunu", "Hecarim", "MonkeyKing", "Gragas", "Maokai", "Diana", "Volibear", "XinZhao", "Thresh", "Blitzcrank", "Kennen", "Seraphine", "Annie", "Wukong", "Kled", "Sion", "Skarner"].map((x) => canon.get(loose(x))).filter(Boolean));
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
    ...(INIT.has(k) ? { init: 1 } : {}),
    ...(GLOBAL.has(k) ? { global: 1 } : {}),
    ...(FULL_IMMUNE.has(k) ? { ccImmune: 2 } : c.ccImmune === true ? { ccImmune: 1 } : {}),
    ...(num(c.jungle?.invadeRisk) ? { invadeRisk: num(c.jungle.invadeRisk) } : {}),
    ...(c.winCondition ? { win: ru(c.winCondition) } : {}),
    ...(c.shred === true ? { shred: true } : {}),
    ...(["easy", "hard", "no"].includes(c.shieldBreak) ? { shieldBreak: c.shieldBreak } : {}),
  };
}

// Механики из официальных описаний умений (mechanics-tags.json): сколько умений замедляет, держит контролем и т.д.
for (const [slug, t] of Object.entries(read("mechanics-tags.json", { champs: {} }).champs)) {
  const k = canon.get(loose(slug));
  if (!k || !champs[k]) continue;
  const m = Object.fromEntries(Object.entries(t).map(([x, slots]) => [x, slots.length]));
  if (Object.keys(m).length) champs[k].m = m;
}

const ms = read("matchups-setups.json", {});
const setups = (ms.setups ?? []).flatMap((s) => {
  const cs = (s.champs ?? []).map(key);
  if (cs.length < 2 || cs.includes(null) || !s.why) return [];
  return [{ champs: cs, why: ru(s.why), by: (s.counteredBy ?? []).map(key).filter(Boolean), w: Math.max(1, num(s.strength, 1)) * (s.basis === "sourced" ? 1 : 0.8) }];
});
const matchups = (ms.matchups ?? []).flatMap((m) => {
  const [a, b, fav] = [key(m.a), key(m.b), key(m.favored)];
  if (!a || !b || (fav !== a && fav !== b) || !LANES.includes(m.lane) || !m.why) return [];
  return [{ a: fav, b: fav === a ? b : a, lane: m.lane, why: ru(m.why), w: Math.max(1, num(m.severity, 1)) * (m.conflict ? 0.4 : m.basis === "sourced" ? 1 : 0.75) }];
});
// Разборы видео (video-setups.json): WR весит полностью, ПК-лига — меньше. Матчап без линии = «против кого работает» в драке
const LANE_OF = { top: "Baron", baron: "Baron", jungle: "Jungle", mid: "Mid", bot: "Dragon", adc: "Dragon", dragon: "Dragon", support: "Support" };
const counters = [];
const VTAGS = new Set(["tank", "bruiser", "diver", "ganker", "farmer", "anti_engage", "anti_dash", "unstoppable_engage", "zone_control", "disengage", "follow_up"]);
for (const v of read("video-setups.json", [])) {
  const w = v.game === "WR" ? 1 : 0.6;
  if (v.type === "setup") {
    const cs = (v.champs ?? []).map(key);
    if (cs.length < 2 || cs.includes(null) || !v.why) continue;
    const same = setups.find((s) => s.champs.length === cs.length && cs.every((c) => s.champs.includes(c)));
    if (!same) setups.push({ champs: cs, why: ru(v.why), by: [], w });
  } else if (v.type === "tag" && VTAGS.has(v.tag)) {
    // Метки из разборов (танк/брузер, ныряльщик, против входа…): WR весит 1, ПК 0.6
    const k = key(v.champ);
    if (k && champs[k]) champs[k].v = { ...champs[k].v, [v.tag]: Math.max(champs[k].v?.[v.tag] ?? 0, w) };
  } else if (v.type === "matchup") {
    const [a, b, fav] = [key(v.a), key(v.b), key(v.favored)];
    if (!a || !b || (fav !== a && fav !== b) || !v.why) continue;
    const lose = fav === a ? b : a;
    const lane = LANE_OF[String(v.lane).toLowerCase()];
    if (!lane) counters.push({ a: fav, b: lose, why: ru(v.why), w });
    else if (!matchups.some((m) => m.lane === lane && ((m.a === fav && m.b === lose) || (m.a === lose && m.b === fav)))) matchups.push({ a: fav, b: lose, lane, why: ru(v.why), w });
  }
}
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
  for (const t of [g.blue, g.red]) for (const x of [...(t?.bans ?? []), ...(t?.picks ?? []).map((p) => p?.champ)]) if (x) s.add(key(x));
  s.delete(null);
  for (const k of s) seen[k] = (seen[k] ?? 0) + 1;
}
const presence = Object.fromEntries(Object.entries(seen).map(([k, n]) => [k, Math.round((n / fresh.length) * 1000) / 1000]).filter(([, p]) => p >= 0.003).sort((a, b) => b[1] - a[1]));

const st = list.length ? proStats(list, key) : { duos: [], mus: [], roles: {} };
// Короткие записи: [чемпион, чемпион, игр, во сколько раз чаще случайного, перевес в п.п.] и [линия, a, b, игр, WR a, перевес a]
const duos = st.duos.filter((d) => (d.n >= 30 && d.lift >= 1.35) || Math.abs(d.d) >= 3).map((d) => [d.a, d.b, d.n, d.lift, d.d]);
const lanes = st.mus.filter((m) => Math.abs(m.d) >= 1).map((m) => [m.l, m.a, m.b, m.n, m.wr, m.d]);

// Английские пары текстов (winEn/whyEn) переведены прямо в kb.json, в исходниках их нет: переносим из прошлой сборки по русскому тексту
const outUrl = new URL("../src/draft/kb.json", import.meta.url);
const prev = fs.existsSync(outUrl) ? JSON.parse(fs.readFileSync(outUrl, "utf8")) : null;
if (prev) {
  const en = new Map();
  for (const c of Object.values(prev.champs ?? {})) if (c.win && c.winEn) en.set(c.win, c.winEn);
  for (const x of [...(prev.setups ?? []), ...(prev.matchups ?? []), ...(prev.counters ?? [])]) if (x.why && x.whyEn) en.set(x.why, x.whyEn);
  for (const c of Object.values(champs)) if (c.win && en.has(c.win)) c.winEn = en.get(c.win);
  for (const x of [...setups, ...matchups, ...counters]) if (x.why && en.has(x.why)) x.whyEn = en.get(x.why);
  const lost = [...Object.values(champs).filter((c) => c.win && !c.winEn), ...[...setups, ...matchups, ...counters].filter((x) => x.why && !x.whyEn)].length;
  if (lost) console.warn(`без английского текста: ${lost} (новые или изменённые — перевести)`);
}
fs.writeFileSync(outUrl, JSON.stringify({ champs, setups, matchups, counters, pro: { games: fresh.length, total: list.length, presence, roles: st.roles, duos, lanes } }) + "\n");
console.log({ champs: Object.keys(champs).length, missing: index.champions.map((c) => c.nameEN).filter((k) => !champs[k]).length, setups: setups.length, matchups: matchups.length, counters: counters.length, init: Object.values(champs).filter((c) => c.init).length, mech: Object.values(champs).filter((c) => c.m).length, proAll: list.length, proFresh: fresh.length, duos: duos.length, lanes: lanes.length, unknownKeys: [...bad] });
