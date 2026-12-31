// Каталог предметов и рун сайта — ТОЛЬКО из живых данных (ночной робот, Tencent) + переводы описаний.
// Старого вручную собранного каталога больше нет. Запуск: node scripts/gen-catalog.mjs [адрес данных]
// По умолчанию берёт https://pro-wildrift.com/data/ ; выкладка (deploy-site/deploy.mjs) запускает это перед сборкой.
// Пишет src/data/raw/catalog.json и src/data/raw/live-icons.json.
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAW = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data', 'raw');
const BASE = (process.argv[2] || 'https://pro-wildrift.com/data/').replace(/\/?$/, '/');
const get = async (p) => {
  const r = await fetch(BASE + p);
  if (!r.ok) throw new Error(`${p}: ${r.status}`);
  return r.json();
};

const patches = await get('patches.json');
const cur = patches.current;
const [itemsRaw, runesRaw, builds, index] = await Promise.all([
  get(`patches/${cur}/items.json`),
  get(`patches/${cur}/runes.json`),
  get('builds.json'),
  get('index.json'),
]);
let texts = { items: {}, runes: {} };
try { texts = await get(`patches/${cur}/texts.json`); } catch (e) { console.warn('описаний нет:', e.message); }

// Ключ чемпиона (как в старых полях used: «LeeSin», «Khazix») по heroId
const keyOf = Object.fromEntries((index.champions || []).map((c) => [c.heroId, c.nameEN.replace(/[^A-Za-z]/g, '')]));
const usedBy = (pick) => {
  const m = new Map();
  for (const [k, b] of Object.entries(builds.builds || {})) {
    const hero = keyOf[k.split('|')[0]];
    if (!hero) continue;
    for (const id of pick(b)) {
      if (!id) continue;
      if (!m.has(id)) m.set(id, new Set());
      m.get(id).add(hero);
    }
  }
  return m;
};
const itemUse = usedBy((b) => [...(b.items || []), b.boots]);
const runeUse = usedBy((b) => [b.keystone, ...(b.runes || [])]);

// Статы Tencent → ключи сайта (см. src/data/statFormatters.ts)
const STAT = { ad: 'ad', ap: 'ap', hp: 'hp', mana: 'mp', armor: 'armor', mr: 'mr', critPct: 'crit', attackSpeedPct: 'as', haste: 'ah', moveSpeed: 'ms', moveSpeedPct: 'msPct', armorPen: 'arPenFlat', armorPenPct: 'arPenPct', magicPen: 'mrPenFlat', magicPenPct: 'mrPenPct', tenacityPct: 'ten', hpRegenPct: 'hpRegenPct', manaRegenPct: 'mpRegenPct' };
const PCT_AS_FRACTION = new Set(['arPenPct', 'mrPenPct', 'ten']); // на сайте эти доли: 0.24 = 24%
const stats = (s) => {
  const o = {};
  for (const [k, v] of Object.entries(s || {})) {
    const key = STAT[k];
    if (!key || !v) continue;
    o[key] = PCT_AS_FRACTION.has(key) ? +(v / 100).toFixed(4) : v;
  }
  return Object.keys(o).length ? o : null;
};
const CAT = { Attack: 'AD', Spell: 'AP', Defence: 'Защита', Support: 'Поддержка' };
const cat = (x) => (x.category === 'Active' ? (x.stats?.moveSpeed ? 'Ботинки' : 'Чары') : CAT[x.category] || 'Прочее');
// Названия, которых нет (или они кривые) в данных Tencent
const NAME_FIX = {
  2170: { en: "Oceanid's Trident", ru: 'Трезубец океаниды' },
  2160: { en: 'Staff of Flowing Waters', ru: 'Посох водного потока' },
  2416: { en: 'Immortal Treads', ru: 'Бессмертные шаги' },
  2326: { en: "Jaurim's Fist", ru: 'Кулак Чаурим' },
  2113: { en: 'Ring of Revelation', ru: 'Кольцо откровений' },
  2295: { en: 'Quicksilver Sash', ru: 'Кушак стремительного серебра' },
  572311001: { en: 'Backbone', ru: 'Адаптивный панцирь' },
  572319001: { en: 'Ultimate Shield', ru: 'Абсолютный щит' },
};
const nameOf = (x) => {
  const fix = NAME_FIX[x.id];
  let en = (x.names.en || '').trim();
  if (/[\u4e00-\u9fff]/.test(en) && fix?.en) en = fix.en;
  let ru = (x.names.ru || '').trim();
  if (/[\u4e00-\u9fff]/.test(ru)) ru = '';
  return { en: en || fix?.en || '', ru: fix?.ru && (!ru || ru === en) ? fix.ru : ru || en, enShow: fix?.en || en };
};
const sortUse = (a, b) => b.usedN - a.usedN || a.ru.localeCompare(b.ru, 'ru');

// Вещи других режимов (Арена): у Tencent они лежат в том же списке. На сайте с 28.12.2026 из-за них было 73 лишних
// предмета, 52 — с китайским именем. Признаки: перевода нет вовсе — или нет описания, никто не носит и не собирается ни из чего.
const otherMode = (x) => {
  if (/[\u4e00-\u9fff]/.test(nameOf(x).en)) return true;
  const t = texts.items?.[x.id];
  return x.tier !== 'basic' && !(t?.ru?.length) && !itemUse.has(x.id) && !(x.from || []).length && !(x.into || []).length;
};

const items = Object.values(itemsRaw)
  .filter((x) => x.names?.en && x.category !== 'Recommend') // Recommend — эликсиры особых режимов без названий
  .filter((x) => !otherMode(x))
  .map((x) => {
    const used = [...(itemUse.get(x.id) || [])];
    const t = texts.items?.[x.id];
    return {
      id: x.id,
      en: nameOf(x).en,
      ru: nameOf(x).ru,
      icon: x.icon,
      cat: cat(x),
      tier: x.tier,
      price: x.price ?? null,
      stats: stats(x.stats),
      from: x.from || [],
      into: x.into || [],
      desc: t ? { ru: t.ru, en: t.en } : { ru: [], en: [] },
      act: null,
      demo: false,
      used: used.slice(0, 24),
      usedN: used.length,
    };
  })
  .sort(sortUse);

const TREE = { domination: 'Domination', precision: 'Precision', resolve: 'Resolve', sorcery: 'Sorcery' };
const runes = Object.values(runesRaw)
  .filter((x) => x.names?.en)
  .map((x) => {
    const used = [...(runeUse.get(x.id) || [])];
    const t = texts.runes?.[x.id];
    return {
      id: x.id,
      en: nameOf(x).en,
      ru: nameOf(x).ru,
      tree: TREE[x.path] || null,
      key: x.kind === 'keystone',
      row: x.row, // ряд в ветке (0..2), -1 — вне рядов
      order: x.row * 10 + (x.order || 0),
      icon: x.icon,
      short: t?.short || null,
      desc: t ? { ru: t.ru, en: t.en } : { ru: [], en: [] },
      used: used.slice(0, 24),
      usedN: used.length,
    };
  })
  .sort((a, b) => Number(b.key) - Number(a.key) || a.order - b.order);

writeFileSync(join(RAW, 'catalog.json'), JSON.stringify({ patch: cur, builds: Object.keys(builds.builds || {}).length, items, runes }));
writeFileSync(join(RAW, 'live-icons.json'), JSON.stringify({ items: Object.fromEntries(items.map((i) => [i.en, i.icon])), runes: Object.fromEntries(runes.map((r) => [r.en, r.icon])) }));
const withDesc = (a) => a.filter((x) => x.desc.ru.length).length;
console.log(`каталог ${cur}: предметов ${items.length} (с описанием ${withDesc(items)}), рун ${runes.length} (с описанием ${withDesc(runes)})`);
