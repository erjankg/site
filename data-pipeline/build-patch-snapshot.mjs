// ───────────────────────────────────────────────────────────────────────────
// СЛЕПОК ПАТЧА — «фотография» игры на текущую версию Tencent: чемпионы (статы +
// умения с цифрами по уровням), предметы (статы, цена, сборка, описание), руны
// (ветка, кейстоун/доп, описание). Из слепков строятся: вкладка «Патч» с
// перемоткой, сравнение «до/после», счётчик урона, история для ИИ-помощника.
//
// Источник — официальная библиотека Tencent (CN-версия Wild Rift):
//   heroList/hero_list.js · equip/equip.js · rune/rune.js  (+ поле version, напр. "7.3")
// Статы и умения чемпов берём из уже скачанных за этот прогон файлов
// base-stats.json и abilities.json (fetch-base-stats / fetch-abilities).
// Названия на 5 языках — из i18n-names.json (вшиваем в слепок: удалённый
// позже предмет должен остаться читаемым).
//
// Текст описаний — КИТАЙСКИЙ (как отдаёт Tencent). Числа точные.
//
// Запуск:  node data-pipeline/build-patch-snapshot.mjs [outDir]
// Выход:   data-pipeline/patch-snapshot/{meta,champions,items,runes}.json
//
// Восстановление прошлых патчей из архивов (веб-архив, история git) — те же
// входы, но с диска: SNAP_HERO / SNAP_EQUIP / SNAP_RUNE = путь к файлу Tencent,
// SNAP_INPUT_DIR = папка со старыми base-stats.json / abilities.json / i18n-names.json.
// SNAP_ONLY=items (или items,runes) — записать ТОЛЬКО эти разделы: если в архиве нет
// чемпионов, их в слепке НЕ будет (подставить сегодняшних = соврать «ничего не менялось»).
// ───────────────────────────────────────────────────────────────────────────
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseSpellFormulas } from './ability-formulas.mjs';
import { fixFormulas } from './effects.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = process.argv[2] || join(HERE, 'patch-snapshot');
const LIB = 'https://game.gtimg.cn/images/lgamem/act/lrlib/js';

async function getJson(url, tries = 3) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0' } });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return JSON.parse(await r.text());
    } catch (e) {
      if (i >= tries) throw new Error(`${url}: ${e.message}`);
      await new Promise((res) => setTimeout(res, 1500 * i));
    }
  }
}
const INPUT = process.env.SNAP_INPUT_DIR || HERE;
const readLocal = (f) => JSON.parse(readFileSync(existsSync(join(INPUT, f)) ? join(INPUT, f) : join(HERE, f), 'utf8'));
async function lib(envKey, url) {
  const p = process.env[envKey];
  if (p) return JSON.parse(readFileSync(p, 'utf8'));
  return getJson(url);
}
const asList = (x) => (Array.isArray(x) ? x : Object.values(x || {}));
const num = (v) => (v === '' || v == null || isNaN(+v) ? null : +v);
const round = (v) => Math.round(v * 1000) / 1000;

// Поля предмета Tencent → наш ключ и делитель (сверено с текстом описания:
// hp 2000000 = «+200 здоровья», critRate 2500 = «+25%», moveSpeed 4500 = «+45»).
const ITEM_STATS = {
  hp: ['hp', 10000], ad: ['ad', 10000], magicAttack: ['ap', 10000],
  armor: ['armor', 10000], magicBlock: ['mr', 10000], mp: ['mana', 10000],
  armorPene: ['armorPen', 10000], magicPene: ['magicPen', 10000],
  armorPeneRate: ['armorPenPct', 100], magicPeneRate: ['magicPenPct', 100],
  critRate: ['critPct', 100], critDamage: ['critDmgPct', 100],
  attackSpeed: ['attackSpeedPct', 100], moveRate: ['moveSpeedPct', 100],
  moveSpeed: ['moveSpeed', 100], ductRate: ['tenacityPct', 100],
  hpRegen: ['hpRegenPct', 100], hpRegenRate: ['hpRegenRatePct', 100],
  mpRegen: ['manaRegenPct', 100], healthPerAttack: ['lifestealPct', 100],
  healthPerMagic: ['spellVampPct', 100],
};
// Руны, которые игроки знают под старыми именами (сверено: riftpatchnotes.com, патч-ноты Riot 7.1 от 2026-04-07).
const RUNE_AKA = {
  572123001: { aka: ['Press the Attack'], note: 'версия Press the Attack в Wild Rift' },
  572127001: { aka: ['Glacial Augment', 'Aftershock'], note: 'появилась в 7.1, заменила Glacial Augment и Aftershock' },
};
// Правило страницы рун — проверено на 8817 реальных сборках Tencent (2026-12-18), исключений 0.
const RUNE_PAGE = {
  keystone: { count: 1, from: 'keystone' },
  primary: { count: 3, rule: 'одна ветка, по одной руне из каждого ряда 0, 1, 2' },
  secondary: { count: 1, rule: 'одна руна из ДРУГОЙ ветки, любой ряд' },
  paths: ['domination', 'precision', 'resolve', 'sorcery'],
};
const LEVEL = { '初级': 'basic', '中级': 'epic', '高级': 'legendary' };
const RUNE_PATH = {
  RUNE_PATH_KEY_STONE: 'keystone', RUNE_PATH_PRECISION: 'precision',
  RUNE_PATH_DOMINATION: 'domination', RUNE_PATH_RESOLVE: 'resolve', RUNE_PATH_SORCERY: 'sorcery',
};

function itemStats(e) {
  const s = {};
  for (const [k, [key, div]] of Object.entries(ITEM_STATS)) {
    const v = num(e[k]);
    if (v) s[key] = round(v / div);
  }
  // Ускорения умений отдельного поля нет — только строкой статов в описании.
  const statBlock = asList(e.description).join('\n').split(/\n\s*\n/)[0] || '';
  const haste = statBlock.match(/\+(\d+(?:\.\d+)?)\s*技能急速/);
  if (haste && !/终极技能急速/.test(haste[0])) s.haste = +haste[1];
  return s;
}

function spellOut(sp) {
  return {
    slot: sp.slot,
    cd: num(sp.cd),
    costType: sp.costType && sp.costType !== 'None' ? sp.costType : null,
    cost: num(sp.cost),
    vars: asList(sp.vars)
      .filter((v) => v && v.type && v.type !== 'None')
      .map((v) => ({ type: v.type, ranks: String(v.value).split('/').map((x) => x.trim()) })),
    icon: sp.icon || null,
    nameCN: sp.name || null,
    textCN: asList(sp.detail).length ? asList(sp.detail) : [sp.desc || ''],
  };
}
// Формулы по рангам (база + коэффициенты) — разобраны из текста один раз, чтобы сайт/ИИ только считали.
function withFormulas(s) {
  return { ...s, formulas: parseSpellFormulas(s.textCN) };
}

const STAT_KEYS = ['AD_Base', 'AD_Growth', 'HP_Base', 'HP_Growth', 'Mana_Base', 'Mana_Growth',
  'Armor_Base', 'Armor_Growth', 'MR_Base', 'MR_Growth', 'Range_Base', 'AS_Base', 'AS_Growth',
  'MS_Base', 'HPRegen_Base', 'HPRegen_Growth', 'MPRegen_Base', 'MPRegen_Growth'];

async function main() {
  const [heroLib, equipLib, runeLib] = await Promise.all([
    lib('SNAP_HERO', `${LIB}/heroList/hero_list.js`),
    lib('SNAP_EQUIP', `${LIB}/equip/equip.js`),
    lib('SNAP_RUNE', `${LIB}/rune/rune.js`),
  ]);
  const patch = String(process.env.SNAP_PATCH || heroLib.version || equipLib.version || '').trim();
  if (!patch) throw new Error('Tencent не отдал номер версии — слепок не собираю');
  if (equipLib.version && String(equipLib.version) !== patch) {
    console.warn(`⚠ версии расходятся: героев ${patch}, предметов ${equipLib.version}`);
  }

  // Без названий слепок не пишем: 30–31.12.2026 так пропали имена всех предметов, рун и чемпионов патча.
  if (!existsSync(join(INPUT, 'i18n-names.json')) && !existsSync(join(HERE, 'i18n-names.json'))) throw new Error('нет i18n-names.json — слепок без названий не собираю');
  const i18n = readLocal('i18n-names.json');
  const names = (group, id) => i18n[group]?.[id]?.names || null;

  const base = new Map(asList(readLocal('base-stats.json').champions).map((c) => [String(c.heroId), c]));
  const abil = new Map(asList(readLocal('abilities.json').champions).map((c) => [String(c.heroId), c]));

  const champions = {};
  const missing = [];
  for (const h of asList(heroLib.heroList)) {
    const id = String(h.heroId);
    const b = base.get(id);
    const a = abil.get(id);
    if (!b || !a) missing.push(`${id} ${h.alias}${b ? '' : ' (нет статов)'}${a ? '' : ' (нет умений)'}`);
    const stats = {};
    if (b) for (const k of STAT_KEYS) if (b[k] != null) stats[k] = b[k];
    champions[id] = {
      id,
      nameEN: i18n.heroes?.[id]?.nameEN || b?.nameEN || a?.nameEN || h.alias,
      names: names('heroes', id),
      nameCN: h.name,
      roles: h.roles || [],
      resource: b?.Resource || null,
      stats,
      spells: a ? asList(a.spells).map((sp) => withFormulas(spellOut(sp))) : [],
      avatar: h.avatar || null,
    };
    fixFormulas(champions[id]); // обрывы Tencent: «65+20%额外» → 20% доп. здоровья
  }

  const items = {};
  for (const e of asList(equipLib.equipList)) {
    const id = String(e.equipId);
    items[id] = {
      id,
      names: names('items', id),
      nameCN: e.name,
      price: num(e.price),
      category: e.type,
      tier: LEVEL[e.level] || e.level,
      from: asList(e.from).map(String),
      into: String(e.into || '').split(/[,;|]/).map((s) => s.trim()).filter(Boolean),
      stats: itemStats(e),
      textCN: asList(e.description).join('\n').trim(),
      icon: e.iconPath || null,
    };
  }

  const runes = {};
  for (const r of asList(runeLib.runeList)) {
    const id = String(r.runeId);
    const path = RUNE_PATH[r.type] || r.type;
    runes[id] = {
      id,
      names: names('runes', id),
      nameCN: r.name,
      path,
      kind: path === 'keystone' ? 'keystone' : 'minor',
      // руна ветки без ряда не выбирается в игре (ни в одной из 8817 сборок) — не показывать
      selectable: path === 'keystone' || (num(r.primarySlotIndex) ?? -1) >= 0,
      ...(RUNE_AKA[r.runeId] || {}),
      row: num(r.primarySlotIndex),
      order: num(r.primarySlotSortOrder) ?? num(r.sortOrder),
      shortCN: r.description || '',
      textCN: String(r.detailInfo || '').trim(),
      tagsCN: r.attrName || '',
      icon: r.iconPath || null,
    };
  }

  const nC = Object.keys(champions).length, nI = Object.keys(items).length, nR = Object.keys(runes).length;
  if (nC < 100 || nI < 100 || nR < 30) throw new Error(`слишком мало данных (чемпы ${nC}, предметы ${nI}, руны ${nR}) — слепок не пишу`);

  const ONLY = (process.env.SNAP_ONLY || 'champions,items,runes').split(',').map((x) => x.trim());
  const meta = {
    patch,
    source: 'Tencent CN (game.gtimg.cn lrlib)',
    tencentFileTime: { heroes: heroLib.fileTime, items: equipLib.fileTime, runes: runeLib.fileTime },
    built: new Date().toISOString(),
    groups: ONLY,
    runePage: RUNE_PAGE,
    counts: { champions: nC, items: nI, runes: nR },
    missing,
  };
  mkdirSync(OUT, { recursive: true });
  const w = (f, d) => writeFileSync(join(OUT, f), JSON.stringify(d));
  const groups = { champions, items, runes };
  for (const g of Object.keys(groups)) if (!ONLY.includes(g)) delete meta.counts[g];
  const FILE_OF = { champions: 'heroes', items: 'items', runes: 'runes' };
  for (const g of Object.keys(groups)) if (!ONLY.includes(g)) delete meta.tencentFileTime[FILE_OF[g]];
  if (!ONLY.includes('champions')) delete meta.missing;
  if (process.env.SNAP_NOTE) meta.note = process.env.SNAP_NOTE;
  w('meta.json', meta);
  for (const g of ONLY) w(`${g}.json`, groups[g]);
  console.log(`✓ слепок патча ${patch} (${ONLY.join(', ')}): чемпионов ${nC}, предметов ${nI}, рун ${nR} → ${OUT}`);
  if (missing.length && ONLY.includes('champions')) console.warn(`⚠ без статов/умений: ${missing.join('; ')}`);
}

main().catch((e) => { console.error('✗', e.message); process.exit(1); });
