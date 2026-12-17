/* build-data.mjs — генерирует данные сайта из data-pipeline/ (то, что в сборке v43 было зашито литералами).
   Запуск: node app/scripts/build-data.mjs   (после еженедельного прогона data-pipeline)
   Выход: app/src/data/generated/*.json
     tier-stats.json        — p3/_g (текущий снимок), u3/m3 (предыдущий), g3/A3 (история WR)
     base-stats.json        — f3/b3 (базовые статы)
     calc-champions.json    — xx/Sx/wl (данные калькулятора урона, та же логика, что build-calc-data.mjs)
     champion-details.json  — fc (lean/abilities/qual/tags/counters/countersDate/guide по чемпиону)
     ability-icons.json     — Bg (иконки умений "<dd>_<slot>" → URL, вместо base64) */
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const APP = join(dirname(fileURLToPath(import.meta.url)), "..");
const PIPE = join(APP, "..", "data-pipeline");
const OUT = join(APP, "src", "data", "generated");
mkdirSync(OUT, { recursive: true });
const rd = (f) => JSON.parse(readFileSync(join(PIPE, f), "utf8"));
const wrt = (f, o) => { writeFileSync(join(OUT, f), JSON.stringify(o)); console.log(`${f}: ${(JSON.stringify(o).length / 1024).toFixed(0)} KB`); };

/* ── roster ids (src/data/roster.ts: key) → letters-only lookup, as the app does ── */
const rosterTxt = readFileSync(join(APP, "src/data/roster.ts"), "utf8");
const ROSTER_IDS = [...rosterTxt.matchAll(/\{ key: "([^"]+)"/g)].map((m) => m[1]);
const letters = (s) => String(s).toLowerCase().replace(/[^a-z]/g, "");
const ID_BY_LETTERS = Object.fromEntries(ROSTER_IDS.map((id) => [letters(id), id]));
const idFromSlug = (s) => ID_BY_LETTERS[letters(s)] ?? s;

/* ── 1. tier stats ── */
const wr = rd("wr-stats.json");
/* Same guard as data-pipeline/wr-stats/backfill.mjs: files built with the OLD Tencent lane map have Baron↔Mid and
   Jungle↔Dragon swapped (e.g. Amumu "Dragon"). Detect by sentinel champions and flip back. */
const LEGACY_ROLE_FIX = { Baron: "Mid", Mid: "Baron", Jungle: "Dragon", Dragon: "Jungle", Support: "Support" };
const ROLE_SENTINELS = { 10004: "Jungle", 10001: "Baron", 10026: "Dragon", 10038: "Mid" }; // Amumu, Garen, Kaisa, Ahri
const fixLegacyRoles = (rows, label) => {
  let ok = 0, swapped = 0;
  for (const [id, expected] of Object.entries(ROLE_SENTINELS)) {
    const rs = rows.filter((c) => c.heroId === id);
    if (!rs.length) continue;
    const main = rs.slice().sort((a, b) => (b.pr ?? 0) - (a.pr ?? 0))[0];
    if (main.role === expected) ok++; else if (LEGACY_ROLE_FIX[main.role] === expected) swapped++;
  }
  if (swapped > ok) { for (const c of rows) c.role = LEGACY_ROLE_FIX[c.role] || c.role; console.log(`↻ ${label}: old lane map — roles flipped`); }
  return rows;
};
fixLegacyRoles(wr.champions, "wr-stats.json");
const RANKS = wr.ranks || { 0: "diamond_plus", 1: "master_plus", 2: "challenger", 3: "apex", 4: "all" };
const archDir = join(PIPE, "wr-stats");
const archDates = readdirSync(archDir).filter((f) => /^\d{8}\.json$/.test(f)).map((f) => f.slice(0, 8)).sort();
const loadArch = (d) => JSON.parse(readFileSync(join(archDir, `${d}.json`), "utf8"));
const rowsOf = (snap) => fixLegacyRoles(snap.rows.map((r) => ({ ...r, rank: RANKS[r.rankSlice] })), `archive ${snap.snapshotDate}`);
const key = (r) => `${r.heroId}|${r.rank}|${r.role}`;
const cur = wr.champions;
const prevDate = archDates.filter((d) => d < wr.snapshotDate).pop() ?? null;
const prevRows = {};
if (prevDate) for (const r of rowsOf(loadArch(prevDate)).sort((a, b) => b.wr - a.wr)) prevRows[key(r)] = [r.tier, r.wr, r.pr, r.br];
const histDates = [...archDates.filter((d) => d < wr.snapshotDate), wr.snapshotDate].slice(-3);
const histMaps = histDates.map((d) => {
  const rows = d === wr.snapshotDate ? cur : rowsOf(loadArch(d));
  return new Map(rows.map((r) => [key(r), r.wr]));
});
const histRows = {};
for (const r of cur) histRows[key(r)] = histMaps.map((m) => m.get(key(r)) ?? null);
wrt("tier-stats.json", {
  snapshotDate: wr.snapshotDate,
  champions: [...cur].sort((a, b) => b.wr - a.wr),
  prev: { date: prevDate ?? wr.snapshotDate, rows: prevRows },
  history: { dates: histDates, rows: histRows },
});

/* ── 2. base stats ── */
const base = rd("base-stats.json");
wrt("base-stats.json", { champions: base.champions });

/* ── 3. calc champions (logic of data-pipeline/build-calc-data.mjs, without ic/desc like the v43 bundle) ── */
const { parseSpell, champLean } = await import(pathToFileURL(join(PIPE, "parse-abilities.mjs")).href);
const abil = rd("abilities.json").champions;
const abilEnPath = join(PIPE, "abilities-en.json");
const abilEn = existsSync(abilEnPath) ? JSON.parse(readFileSync(abilEnPath, "utf8")).champions : [];
const ruNames = rd("ability-names-ru.json").champions;
const splitNums = (s) => String(s || "").split("/").map((x) => +x).filter((x) => !isNaN(x));
const enBySlug = new Map(abilEn.map((c) => [c.slug, c]));
const abilById = new Map(abil.map((c) => [c.heroId, c]));
const metaById = new Map();
for (const r of wr.champions) {
  const p = metaById.get(r.heroId);
  if (!p || (p.rankSlice !== "4" && r.rankSlice === "4")) metaById.set(r.heroId, r);
}
const SLOTS = ["passive", "q", "w", "e", "r"];
const SLOT_KEY = { passive: "P", q: "Q", w: "W", e: "E", r: "R" };
const titleCase = (s) => String(s).toLowerCase().replace(/(^|\s|['-])\S/g, (m) => m.toUpperCase());
const costOf = (sp) => {
  const ct = sp.costType && sp.costType !== "None" ? sp.costType : null;
  if (!ct) return { ct: null, mp: [] };
  const v = (sp.vars || []).find((x) => x.type === ct);
  const arr = v ? splitNums(v.value) : splitNums(sp.cost);
  return { ct, mp: arr.length ? arr : [] };
};
const CC_KEYS = ["ccStun", "ccKnockup", "ccRoot", "ccRootEmpowered", "ccCharm", "ccFear", "ccBlind", "ccTransform"];
const abilityIcons = {};
const champs = base.champions.map((c) => {
  const dd = String(c.nameEN || c.Champion).replace(/[^A-Za-z]/g, "");
  const meta = metaById.get(c.heroId);
  const src = abilById.get(c.heroId);
  const en = enBySlug.get(dd.toLowerCase());
  const lean = src ? champLean(src.spells) : "ap";
  const ruSp = ruNames[dd] || {};
  const abils = [];
  if (src) for (const slot of SLOTS) {
    const sp = src.spells.find((s) => s.slot === slot);
    if (!sp) continue;
    if (sp.icon) abilityIcons[`${dd}_${slot}`] = sp.icon;
    const isP = slot === "passive";
    const p = parseSpell(sp, c, { lean });
    const dmg = p.dmg.filter((d) => d.role !== "chargeMax");
    const head = dmg[0];
    const ranks = [];
    if (head) for (let r = 0; r < head.base.length; r++) {
      const at = (d, f) => (d[f] && d[f][r]) || 0;
      const rank = { base: Math.round(head.base[r]), ad: at(head, "ad"), bad: at(head, "bonusAd"), ap: at(head, "ap"), thp: at(head, "targetMaxHp"), ohp: at(head, "selfMaxHp") };
      if (at(head, "targetMissHp")) rank.tmiss = at(head, "targetMissHp");
      if (at(head, "targetCurHp")) rank.tcur = at(head, "targetCurHp");
      if (head.flags.includes("ratioAssumed")) rank.approx = 1;
      const more = dmg.slice(1).map((d) => {
        const x = { dt: d.dmgType, base: Math.round(d.base[r] || 0), ad: at(d, "ad"), bad: at(d, "bonusAd"), ap: at(d, "ap"), thp: at(d, "targetMaxHp"), ohp: at(d, "selfMaxHp"), approx: d.flags.includes("ratioAssumed") ? 1 : 0 };
        if (at(d, "targetMissHp")) x.tmiss = at(d, "targetMissHp");
        if (at(d, "targetCurHp")) x.tcur = at(d, "targetCurHp");
        return x;
      });
      if (more.length) rank.more = more;
      ranks.push(rank);
    }
    const enSp = en && en.abilities && en.abilities.find((a) => a.slot === slot);
    const rn = ruSp[slot] || {};
    const nameEn = enSp && enSp.name ? titleCase(enSp.name) : rn.en ? titleCase(rn.en) : SLOT_KEY[slot];
    const { ct, mp } = costOf(sp);
    const cd = p.vars.cd && p.vars.cd.length ? p.vars.cd : splitNums(sp.cd);
    const V = p.vars, cc = {};
    for (const k of CC_KEYS) if (V[k]) cc[k.replace(/^cc/, "").toLowerCase()] = V[k];
    if (!ranks.length && !isP) continue;
    const a = { k: SLOT_KEY[slot], name: nameEn, ru: rn.ru || "", dt: head ? head.dmgType : null, cd, ranks };
    if (ct) { a.ct = ct; a.mp = mp; }
    if (p.onHit) a.onHit = 1;
    const fx = {};
    for (const k of ["shield", "heal", "manaRestore", "msBonus", "msSlow", "asBonus", "asSlow", "armorBonus", "mrBonus", "resistBonus", "armorShred", "mrShred", "armorPen", "dmgReduction", "vampPhys", "vampMagic", "vampOmni", "critDmg", "duration"]) if (V[k]) fx[k] = V[k];
    if (Object.keys(fx).length) a.fx = fx;
    if (Object.keys(cc).length) a.cc = cc;
    abils.push(a);
  }
  const roles = [];
  if (c.Is_Top) roles.push("Top");
  if (c.Is_Jungle) roles.push("Jungle");
  if (c.Is_Mid) roles.push("Mid");
  if (c.Is_Adc) roles.push("ADC");
  if (c.Is_Support) roles.push("Support");
  return {
    dd, id: c.heroId, ru: (meta && meta.name) || dd, en: c.nameEN || dd, rng: c.Range_Base || 175, roles,
    ad_b: c.AD_Base, ad_g: c.AD_Growth, hp_b: c.HP_Base, hp_g: c.HP_Growth, ar_b: c.Armor_Base, ar_g: c.Armor_Growth,
    mr_b: c.MR_Base, mr_g: c.MR_Growth, mp_b: c.Mana_Base, mp_g: c.Mana_Growth, res: c.Resource || "None",
    hpr_b: c.HPRegen_Base, hpr_g: c.HPRegen_Growth, mpr_b: c.MPRegen_Base, mpr_g: c.MPRegen_Growth,
    as_b: c.AS_Base, as_g: c.AS_Growth, ms: c.MS_Base,
    meta: meta ? { tier: meta.tier, wr: meta.wr, pr: meta.pr, role: meta.role } : null,
    abils, src: abils.some((a) => a.ranks.length) ? "real" : "partial",
  };
});
wrt("calc-champions.json", { wrDate: wr.snapshotDate, champs });
wrt("ability-icons.json", abilityIcons);

/* ── 4. per-champion details (fc) ── */
const full = rd("champion-abilities.json").champions;
const quals = Object.fromEntries(rd("champion-qualities.json").champions.map((q) => [q.id, q]));
const tagsJ = rd("champion-tags.json");
const counters = rd("counters.json").champions;
const catalog = JSON.parse(readFileSync(join(APP, "src/data/raw/catalog.json"), "utf8"));
const RU_BY_EN = {};
for (const x of [...catalog.items, ...catalog.runes]) RU_BY_EN[x.en.toLowerCase()] = x.ru;
const ref = (en) => {
  const parts = String(en).split(" - ");
  return { en, ru: parts.map((p) => RU_BY_EN[p.toLowerCase()] ?? p).join(" · ") };
};
const guides = {};
for (const f of readdirSync(join(PIPE, "guides"))) if (f.endsWith(".json") && f !== "_index.json") {
  const g = JSON.parse(readFileSync(join(PIPE, "guides", f), "utf8"));
  guides[idFromSlug(g.name || g.slug)] = g;
}
const KEEP_COMP = ["kind", "base", "dmgType", "adRatio", "bonusAdRatio", "apRatio", "flags"];
const details = {};
for (const ch of full) {
  const id = idFromSlug(ch.dd);
  const q = quals[id] || quals[ch.dd];
  const t = tagsJ.champions[ch.dd] || tagsJ.champions[id];
  const k = counters[ch.dd] || counters[id];
  const wc = k?.sources?.wildriftcounter;
  const g = guides[id];
  const rec = {
    lean: ch.lean,
    abilities: ch.abilities.map((a) => ({
      slot: a.slot, key: a.key, nameRu: a.nameRu, nameEn: a.nameEn, maxRank: a.maxRank, cd: a.cd, cost: a.cost, costType: a.costType,
      cc: a.cc, effects: a.effects, onHit: a.onHit,
      components: a.components.map((c) => Object.fromEntries(KEEP_COMP.filter((f) => c[f] !== undefined).map((f) => [f, c[f]]))),
      descEn: a.descEn ?? "", // abilities-en.json (EN descriptions) is not in the repo pipeline
    })),
  };
  if (q) rec.qual = { damage: q.damage, difficult: q.difficult, survive: q.survive, utility: q.utility };
  if (t) rec.tags = t.tags.map((x) => tagsJ.tagNames[x] ?? x);
  if (wc) {
    rec.counters = Object.fromEntries(Object.entries(wc.lanes || {}).map(([lane, v]) => [lane, { by: (v.counteredBy || []).map(idFromSlug), vs: (v.strongAgainst || []).map(idFromSlug) }]));
    rec.countersDate = wc.sourceDate;
  }
  if (g) rec.guide = {
    patch: g.patch, date: g.dataDate ?? null, role: g.role,
    builds: (g.builds || []).map((b) => ({ title: b.title, items: Object.fromEntries(["starting", "core", "boots", "finalBuild"].map((s) => [s, (b.items?.[s] || []).map(ref)])) })),
    runes: (g.runes || []).map(ref),
    spells: g.spells || [],
    skillOrder: g.skillOrder || [],
    matchups: (g.matchups || []).filter((m) => m.rank === "diamond_plus").map((m) => ({
      lane: m.lane, best: m.best.map((x) => ({ id: idFromSlug(x.slug), wr: x.wr })), worst: m.worst.map((x) => ({ id: idFromSlug(x.slug), wr: x.wr })),
    })),
  };
  details[id] = rec;
}
wrt("champion-details.json", details);
