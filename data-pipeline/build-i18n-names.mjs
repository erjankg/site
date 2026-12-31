// ───────────────────────────────────────────────────────────────────────────
// Названия на 5 языках (en / ru / es / tr / pt) для страниц Google и интерфейса.
//
//   node data-pipeline/build-i18n-names.mjs      → data-pipeline/i18n-names.json
//
// Откуда:
//   • чемпионы, предметы, руны, заклинания — официальные переводы Riot (Data Dragon, LoL):
//     en_US, es_MX (Латинская Америка), tr_TR, pt_BR. Сопоставление по английскому имени
//     из нашего словаря tencent-map.json (id Tencent → en). Чего нет в LoL (предметы/руны только
//     Wild Rift) — остаётся английское имя, помечено в report.
//   • русские названия — НАШИ (tencent-map.json: имена из Wild Rift), не из LoL.
//   • иконка и постер чемпиона — Tencent (hero_list.js), есть у всех, включая Норру.
// Плюс slug чемпиона для адресов /<язык>/champions/<slug>/ и таблица старых адресов старого сайта.
// ───────────────────────────────────────────────────────────────────────────
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const MAP_FILE = `${__dirname}/tencent-map.json`;
const OUT = `${__dirname}/i18n-names.json`;
const HERO_URL = 'https://game.gtimg.cn/images/lgamem/act/lrlib/js/heroList/hero_list.js';
const DD = 'https://ddragon.leagueoflegends.com';
// ru_RU — официальный русский Riot для предметов/рун/заклинаний (имена чемпионов — наши, из таблицы).
const LOCALES = { en: 'en_US', es: 'es_MX', tr: 'tr_TR', pt: 'pt_BR', ru: 'ru_RU' };

// старый сайт (до 2026-12-18) сокращал некоторые адреса — чтобы ссылки из Google не пропали
const OLD_SLUG_ALIASES = {
  mfortune: 'MissFortune', wukong: 'MonkeyKing', mundo: 'DrMundo', jarvan: 'JarvanIV', trynda: 'Tryndamere',
  fiddle: 'Fiddlesticks', seraph: 'Seraphine', 'tw-fate': 'TwistedFate', 'au-sol': 'AurelionSol',
  morde: 'Mordekaiser', heimer: 'Heimerdinger',
};
const SLUG_OVERRIDE = { Nunu: 'nunu' }; // «Nunu & Willump» → короткий адрес, как искали на старом сайте

const getJSON = async (url, tries = 5) => {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(20000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.json();
    } catch (e) {
      if (i >= tries) throw new Error(`${url}: ${e.message} (после ${tries} попыток)`);
      await new Promise((res) => setTimeout(res, i * 2000));
    }
  }
};
const key = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');
const slugify = (s) => String(s).toLowerCase().normalize('NFKD').replace(/['’.]/g, '').replace(/&/g, ' ')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

async function main() {
  if (!existsSync(MAP_FILE)) throw new Error('нет tencent-map.json — сначала build-tencent-map.mjs');
  const map = JSON.parse(readFileSync(MAP_FILE, 'utf8'));
  const ver = (await getJSON(`${DD}/api/versions.json`))[0];
  console.log(`→ Data Dragon ${ver}`);

  const fix = JSON.parse(readFileSync(`${__dirname}/names-fix.json`, 'utf8'));
  for (const kind of ['items', 'runes', 'heroes']) for (const [id, n] of Object.entries(fix[kind])) if (map[kind]?.[id]) Object.assign(map[kind][id], n.en ? { en: n.en } : {}, { ru: n.ru });

  const dd = {};
  for (const [lang, loc] of Object.entries(LOCALES)) {
    const base = `${DD}/cdn/${ver}/data/${loc}`;
    const [champ, item, runes, spells] = await Promise.all([
      getJSON(`${base}/champion.json`), getJSON(`${base}/item.json`),
      getJSON(`${base}/runesReforged.json`), getJSON(`${base}/summoner.json`),
    ]);
    const runeList = runes.flatMap((t) => t.slots.flatMap((s) => s.runes));
    dd[lang] = {
      champ: champ.data, // id → {name}
      item: item.data,   // id → {name}
      rune: Object.fromEntries(runeList.map((r) => [r.id, r.name])),
      spell: Object.fromEntries(Object.values(spells.data).map((s) => [s.id, s.name])),
    };
  }
  // английское имя → id Data Dragon (для сопоставления)
  const enIndex = (obj, nameOf) => {
    const m = new Map();
    for (const [id, v] of Object.entries(obj)) { const k = key(nameOf(v)); if (k && !m.has(k)) m.set(k, id); }
    return m;
  };
  const itemByEn = enIndex(dd.en.item, (v) => v.name);
  const runeByEn = enIndex(dd.en.rune, (v) => v);
  const spellByEn = enIndex(dd.en.spell, (v) => v);
  const champByEn = enIndex(dd.en.champ, (v) => v.name);

  const report = { heroes: { dd: 0, noDD: [] }, items: { dd: 0, noDD: [] }, runes: { dd: 0, noDD: [] }, spells: { dd: 0, noDD: [] } };

  // ── чемпионы
  const heroList = await getJSON(HERO_URL);
  const heroes = {};
  const slugTaken = new Set();
  for (const h of Object.values(heroList.heroList || heroList)) {
    if (!h || typeof h !== 'object' || !h.heroId) continue;
    const id = String(h.heroId);
    const ddId = String(h.poster || '').match(/\/([A-Za-z]+)_\d+\.jpg/)?.[1] ?? null; // MonkeyKing, Kogmaw…
    const ddKey = ddId && (dd.en.champ[ddId] ? ddId : champByEn.get(key(ddId)));
    const m = map.heroes?.[id] || {};
    const names = { en: (ddKey && dd.en.champ[ddKey]?.name) || m.en || ddId || id };
    for (const lang of ['es', 'tr', 'pt']) names[lang] = (ddKey && dd[lang].champ[ddKey]?.name) || names.en;
    names.ru = m.ru || names.en;
    if (ddKey) report.heroes.dd++; else report.heroes.noDD.push(names.en);
    let slug = SLUG_OVERRIDE[ddId] || slugify(names.en);
    if (slugTaken.has(slug)) slug = `${slug}-${id}`;
    slugTaken.add(slug);
    heroes[id] = { nameEN: ddId, slug, names, avatar: h.avatar || null, poster: h.poster || null };
  }

  // ── предметы / руны / заклинания (id Tencent → 5 языков)
  const localize = (kind, entries, byEn, ddKind) => {
    const out = {};
    for (const [id, e] of Object.entries(entries || {})) {
      const en = e.en || null;
      const ddId = en ? byEn.get(key(en)) : null;
      const ddName = (lang) => { const v = ddId != null ? dd[lang][ddKind][ddId] : null; return (typeof v === 'string' ? v : v?.name) || null; };
      // официальное англ. имя Riot (с апострофами: Mejai's Soulstealer), иначе наше
      const names = { en: ddName('en') || en || e.cn };
      for (const lang of ['es', 'tr', 'pt']) names[lang] = ddName(lang) || names.en;
      names.ru = ddName('ru') || e.ru || names.en;
      if (ddId != null) report[kind].dd++; else if (en) report[kind].noDD.push(en);
      out[id] = { names, icon: e.icon || null, slug: e.slug || null };
    }
    return out;
  };
  const items = localize('items', map.items, itemByEn, 'item');
  const runes = localize('runes', map.runes, runeByEn, 'rune');
  const spells = localize('spells', map.spells, spellByEn, 'spell');
  // Snowball_* — служебные варианты снежка из ARAM, не заклинания для показа
  for (const [id, sp] of Object.entries(spells)) if (/^Snowball_/i.test(sp.names.en)) delete spells[id];

  // старые адреса старого сайта /champions/<old>/ → новый slug
  const bySlugKey = new Map(Object.values(heroes).map((h) => [key(h.slug), h.slug]));
  const byNameEN = new Map(Object.values(heroes).map((h) => [h.nameEN, h.slug]));
  const oldChampionSlugs = {};
  for (const [old, ddId] of Object.entries(OLD_SLUG_ALIASES)) if (byNameEN.get(ddId)) oldChampionSlugs[old] = byNameEN.get(ddId);
  for (const h of Object.values(heroes)) {
    const k = key(h.nameEN);
    if (bySlugKey.get(k) !== h.slug && !oldChampionSlugs[k]) oldChampionSlugs[k] = h.slug; // kaisa → kaisa, kogmaw → kogmaw …
  }

  const out = {
    built: new Date().toISOString(),
    dataDragon: ver,
    patch: map.tencentVersion || null,
    locales: LOCALES,
    heroes, items, runes, spells, oldChampionSlugs,
    report: {
      heroes: { dd: report.heroes.dd, noDD: report.heroes.noDD },
      items: { dd: report.items.dd, noDD: report.items.noDD.length, sampleNoDD: report.items.noDD.slice(0, 15) },
      runes: { dd: report.runes.dd, noDD: report.runes.noDD },
      spells: { dd: report.spells.dd, noDD: report.spells.noDD },
    },
  };
  writeFileSync(OUT, JSON.stringify(out, null, 1), 'utf8');
  console.log(`✓ чемпионы ${Object.keys(heroes).length} (переводы Riot: ${report.heroes.dd}; без перевода: ${report.heroes.noDD.join(', ') || '—'})`);
  console.log(`✓ предметы ${Object.keys(items).length} (с переводом ${report.items.dd}, только англ. ${report.items.noDD.length})`);
  console.log(`✓ руны ${Object.keys(runes).length} (с переводом ${report.runes.dd}; только англ.: ${report.runes.noDD.join(', ') || '—'})`);
  console.log(`✓ заклинания ${Object.keys(spells).length} (с переводом ${report.spells.dd}; только англ.: ${report.spells.noDD.join(', ') || '—'})`);
  console.log(`✓ Записано: ${OUT}`);
}

main().catch((e) => { console.error('✗', e.message); process.exit(1); });
