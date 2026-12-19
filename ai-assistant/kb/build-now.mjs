// «Как сейчас» + механики карты → дописывает в kb/out/box (после build-history.mjs).
//   • чемпионы, предметы, руны: ТОЛЬКО из готовых слепков патчей (kb/.cache/snap, см. fetch-snapshots.mjs)
//   • «было → стало» между слепками: changes.json каждого патча → doc.snapChanges
//   • сверка с патч-нотами Riot: если в слепке ещё старое значение, а патч-нот свежий → hotfixes (верен патч-нот)
//   • темы механик t/<тема>.json: факты jungle-economy.json (с пометкой demo) + изменения из патч-нотов
//   • p/<патч>.json: что изменилось в патче целиком
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const BOX = join(HERE, 'out', 'box');
const SNAP = join(HERE, '.cache', 'snap');
const PIPE = process.env.KB_PIPE || join(HERE, '..', '..', 'data-pipeline'); // только чтение
const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const snap = (v, f) => (existsSync(join(SNAP, `${v}-${f}.json`)) ? read(join(SNAP, `${v}-${f}.json`)) : null);
const fileKey = (k) => k.replace(/[^a-z0-9-]+/gi, '_');
const normEn = (s) => String(s || '').toUpperCase().replace(/[’'`´]/g, '').replace(/[^A-Z0-9]+/g, '');
const isCN = (s) => /[\u4e00-\u9fff]/.test(String(s || ''));

const index = read(join(BOX, 'index.json'));
const current = read(join(BOX, 'current.json'));
const TM = read(join(HERE, '.cache', 'tencent-map.json'));
const SP = read(join(SNAP, 'patches.json'));
const V = SP.current;
const META = snap(V, 'meta');
const NOW_PATCH = V;
// дата «на когда верно»: файл Tencent или хотфикс Riot, наложенный поверх, — что новее
const asOf = (g) => [META.tencentFileTime[g].slice(0, 10), ...Object.values(META.riot || {}).map((r) => r.date || '')].sort().pop();
const SOURCE = `слепок патча ${V} (Tencent${META.riot ? ' + хотфиксы Riot' : ''})`;
const byKey = new Map(index.entities.map((e) => [e.key, e]));
const CH = read(join(HERE, 'out', 'changes.json')).changes;

current.snapshot = { patch: V, tencentFileTime: META?.tencentFileTime || null, source: 'слепок pro-wildrift.com/data/patches (Tencent + хотфиксы Riot)' };
// сравниваем большой патч: свежий хотфикс без слепка — не спор, его показывает missingHotfixes
const major = (p) => String(p).match(/^\d+\.\d+/)?.[0];
current.agree = major(current.official.patch) === major(V);
current.tencent = { patch: V };
writeFileSync(join(BOX, 'current.json'), JSON.stringify(current, null, 1));

function loadDoc(key, section, en, ru) {
  const f = join(BOX, 'e', `${fileKey(key)}.json`);
  if (existsSync(f)) return read(f);
  const doc = { key, section, en, ru, history: [], patches: [] };
  index.entities.push({ key, file: `e/${fileKey(key)}.json`, section, en, ru, n: 0, lastPatch: null });
  byKey.set(key, index.entities[index.entities.length - 1]);
  return doc;
}
function saveDoc(doc, names) {
  writeFileSync(join(BOX, 'e', `${fileKey(doc.key)}.json`), JSON.stringify(doc));
  const e = byKey.get(doc.key);
  e.hasNow = Boolean(doc.now); e.en = doc.en; e.ru = doc.ru;
  e.names = [...new Set((names || []).filter((n) => n && !isCN(n)))];
}

// ── формула умения по рангам → «урон физ.: 40/80/120/160 + 40% СА» ───────────
const STAT = { ad: 'силы атаки', bonusAd: 'доп. силы атаки', ap: 'силы умений', maxHp: 'макс. здоровья', bonusHp: 'доп. здоровья', armor: 'брони', bonusArmor: 'доп. брони', mr: 'сопр. магии', bonusMr: 'доп. сопр. магии', maxMana: 'макс. маны', targetMaxHp: 'макс. здоровья цели', targetMissingHp: 'недостающего здоровья цели', targetCurrentHp: 'текущего здоровья цели' };
const KIND = { damage: 'урон', heal: 'лечение', shield: 'щит', value: 'значение' };
const DT = { physical: ' физ.', magic: ' маг.', true: ' чистый' };
const ranks = (a) => (a.every((x) => x === a[0]) ? `${a[0]}` : a.join('/'));
function formulaLines(sp) {
  const f = sp.formulas || [];
  const n = f[0]?.length || 0;
  if (!n || f.some((r) => r.length !== n)) return f.length && f.some((r) => r.length) ? ['формула меняется по рангам — смотри textCN'] : [];
  return f[0].map((c, j) => {
    const col = f.map((r) => r[j]);
    const bits = [];
    if (col.some((x) => x.basePct != null)) bits.push(`${ranks(col.map((x) => x.basePct ?? 0))}%`);
    if (col.some((x) => x.base)) bits.push(ranks(col.map((x) => x.base || 0)));
    (c.ratios || []).forEach((r, k) => bits.push(`${ranks(col.map((x) => x.ratios?.[k]?.pct ?? 0))}% ${STAT[r.stat] || r.stat}`));
    const odd = col.some((x) => x.unknown || x.basePct != null) ? ' (формула разобрана не до конца — смысл в textCN)' : '';
    return `${KIND[c.kind] || c.kind}${DT[c.dtype] || ''}: ${bits.join(' + ') || '—'}${odd}`;
  });
}
const cdOf = (sp) => { const c = sp.vars?.find((v) => v.type === 'cd')?.ranks; return (c?.length ? c.map(Number) : [sp.cd]).filter((x) => x > 0); };

// ── есть ли эти числа в тексте слепка ───────────────────────────────────────────
const nums = (s) => (String(s ?? '').replace(/,(?=\d)/g, '.').match(/\d+(?:\.\d+)?/g) || []).map(Number).filter((x) => x !== 0);
function hasNums(hay, want) { const set = new Set(hay); return want.length > 0 && want.every((x) => set.has(x)); }
const MAJOR_RE = new RegExp(`^${V.match(/^\d+\.\d+/)[0].replace('.', '\\.')}[a-z]?$`);
// цепочка из патч-нотов против слепка. Слепок = основа; патч-нот важнее, только если он из текущего
// большого патча, а в слепке до сих пор стоит старое значение.
// Какие хотфиксы текущего патча в слепок ещё НЕ попали: там старых чисел больше, чем новых.
function pendingPatches() {
  const cnt = {};
  for (const c of CH) {
    if (c.mode !== 'rift' || c.section !== 'champion' || !c.from || !MAJOR_RE.test(c.patch)) continue;
    const ch = champRaw[String(c.entityKey).split(':')[1]];
    if (!ch || META.riot?.[c.patch]) continue; // этот хотфикс уже наложен на слепок
    const hay = nums(JSON.stringify([ch.stats, ch.spells.map((s) => [s.textCN, s.vars, s.cd])]));
    const x = (cnt[c.patch] ||= { now: 0, was: 0 });
    if (hasNums(hay, nums(c.to))) x.now++; else if (hasNums(hay, nums(c.from))) x.was++;
  }
  return Object.entries(cnt).filter(([, x]) => x.was > x.now).map(([p]) => p).sort();
}
const champRaw = snap(V, 'champions');
const PENDING = pendingPatches();
current.snapshot.missingHotfixes = PENDING;
writeFileSync(join(BOX, 'current.json'), JSON.stringify(current, null, 1));
let st = { official: 0, same: 0, newer: 0, old: 0, skip: 0 };
const reviewNow = [];
const sameNums = (a, b) => nums(a).join() === nums(b).join();
// riot — строки хотфиксов из слепка. inCalc:false = в числа слепка не вошло, верен официальный текст
function check(doc, riot, numsFor, cdFor) {
  const hot = (riot || []).filter((r) => r.inCalc === false).map((r) => ({ patch: r.patch, date: r.date, part: r.partRu || r.part || undefined, stat: r.label || undefined, from: r.before ?? undefined, to: r.after ?? undefined, text: r.lineRu || r.line }));
  for (const h of doc.history) {
    if (h.mode !== 'rift') continue;
    const last = h.steps[h.steps.length - 1];
    const off = (riot || []).find((r) => r.inCalc === false && r.patch === last.patch && normEn(r.part) === normEn(h.part) && sameNums(r.after, last.to) && sameNums(r.before, last.from));
    if (off) { h.nowCheck = `ВЕРНО ${last.to} (официально, патч ${last.patch}); в числах now этой правки нет`; st.official++; continue; }
    const isCd = /cooldown|перезаряд/i.test(h.stat || '') && cdFor?.(h);
    const hay = isCd || numsFor(h);
    const to = nums(last.to), from = nums(last.from);
    if (!hay?.length || !to.length) { st.skip++; continue; }
    const inTo = hasNums(hay, to), inFrom = hasNums(hay, from);
    const recent = MAJOR_RE.test(last.patch), pending = PENDING.includes(last.patch);
    if (inTo && !(pending && inFrom)) { h.nowCheck = 'совпадает со слепком'; st.same++; } else if (pending) {
      h.nowCheck = `ХОТФИКС СВЕЖЕЕ СЛЕПКА: верно ${last.to} (патч-нот Riot ${last.patch}, ${last.date}); слепок ${V} сняли до этого хотфикса, в нём ещё ${last.from}`;
      hot.push({ patch: last.patch, date: last.date, part: h.partRu || h.part, stat: h.stat, from: last.from, to: last.to }); st.newer++;
    } else if (recent) { h.nowCheck = `по патч-ноту ${last.patch} сейчас ${last.to}; в слепке это число не нашлось`; reviewNow.push({ who: doc.ru || doc.en, part: h.partRu || h.part, stat: h.stat, check: `${last.patch}: ${last.from} → ${last.to}, в слепке нет ни старого, ни нового` }); st.skip++; } else {
      h.nowCheck = isCd ? `УСТАРЕЛО: это запись патча ${last.patch} (${last.date}); сейчас, по слепку ${V}, — ${ranks(isCd)} сек` : `последняя запись — патч ${last.patch} (${last.date}), в слепке ${V} этого числа нет. Если в now есть нынешнее число — бери его; если нет — говори «по записи патча ${last.patch}»`; st.old++;
    }
  }
  if (hot.length) doc.hotfixes = hot;
}

// «было → стало» между слепками
const snapDiff = new Map();
for (const p of SP.list) {
  const c = snap(p.patch, 'changes');
  for (const e of c?.entries || []) {
    if (!e.changes.length) continue; // только текст Riot — он уже в hotfixes
    const k = `${e.kind}:${e.id}`;
    if (!snapDiff.has(k)) snapDiff.set(k, []);
    snapDiff.get(k).push({ from: c.from, to: c.to, type: e.type, needsReview: e.needsReview || undefined, fields: e.changes.map((x) => x.field), changes: e.changes.map(({ label, before, after, dir }) => ({ label, before, after, dir })) });
  }
}
// прошлые числа: ближайший более ранний слепок, где у этой сущности было ДРУГОЕ; нет такого — самый ранний, с пометкой same
const before = (group) => SP.list.filter((p) => p.patch !== V && p.groups.includes(group)).map((p) => ({ patch: p.patch, all: snap(p.patch, group) })).reverse();
function prevOf(list, id, part, cur) {
  const had = list.filter((s) => s.all?.[id]);
  const diff = had.find((s) => JSON.stringify(part(s.all[id])) !== JSON.stringify(part(cur)));
  const s = diff || had.at(-1);
  return s ? { patch: s.patch, same: !diff || undefined, was: s.all[id] } : null;
}

// ── 1. чемпионы ─────────────────────────────────────────────────────────────────
const CHAMPS = snap(V, 'champions');
// Старый слепок мог быть разобран старым разборщиком: умение не менялось, а строки чисел другие — вышло бы ложное «было → стало».
// Менялось ли умение, говорит сам слепок (changes.json, поле «e.formula0»). Нет → берём нынешний разбор.
// Менялось, но строк чисел другое количество → они бы съехали: старых чисел не даём («сравнить нельзя»).
const formulaChanged = (id, slot) => (snapDiff.get(`champion:${id}`) || []).some((d) => d.fields.some((x) => String(x).startsWith(`${slot}.formula`)));
const sameReading = (old, cur) => {
  if (!old || !cur) return old;
  return { ...old, spells: old.spells.map((s) => {
    const n = cur.spells.find((x) => x.slot === s.slot);
    if (!n) return s;
    if (!formulaChanged(cur.id, s.slot)) return { ...s, formulas: n.formulas };
    const texts = new Set(n.formulas.flat().map((x) => x.text));
    const now = new Map(n.formulas.flat().map((x) => [`${x.variant}|${x.text}`, x]));
    return { ...s, formulas: s.formulas.map((r, k) => {
      const known = r.filter((x) => !x.unknown || texts.has(x.text)); // не разобранные обрывки сдвигают строки
      return known.length === n.formulas[k]?.length ? known.map((x) => now.get(`${x.variant}|${x.text}`) || x) : [];
    }) };
  }) };
};
const CHAMPS0 = before('champions').map((s) => ({ ...s, all: s.all && Object.fromEntries(Object.entries(s.all).map(([id, c]) => [id, sameReading(c, CHAMPS[id])])) }));
// только НАЗВАНИЯ умений (en/ru) — чисел отсюда не берём
const NAMES = read(join(PIPE, 'champion-abilities.json')).champions;
const namesById = new Map(Object.values(NAMES).map((c) => [String(c.id), Object.fromEntries(c.abilities.map((a) => [String(a.key).toLowerCase().replace(/^p.*$/, 'passive'), a]))]));
const calcPart = (c) => ({ nameEN: c.nameEN, stats: c.stats, spells: c.spells.map((s) => ({ slot: s.slot, cd: s.cd, vars: s.vars.filter((v) => v.type === 'cd'), formulas: s.formulas.map((r) => r.map(({ shown, ...x }) => x)) })) });
let champs = 0;
for (const ch of Object.values(CHAMPS)) {
  const key = `champion:${ch.id}`;
  const doc = loadDoc(key, 'champion', ch.nameEN, ch.names.ru);
  doc.ru = ch.names.ru || doc.ru; doc.en = ch.nameEN;
  const nm = namesById.get(String(ch.id)) || {};
  doc.now = {
    patch: V, asOf: asOf('heroes'), source: SOURCE,
    roles: ch.roles, stats: ch.stats,
    abilities: ch.spells.map((s) => ({ slot: s.slot, ru: nm[s.slot]?.nameRu, en: nm[s.slot]?.nameEn, cooldown: cdOf(s).length ? `${ranks(cdOf(s))} сек` : undefined, numbers: formulaLines(s), textCN: s.textCN?.at(-1) })),
  };
  doc.calc = calcPart(ch);
  const old = prevOf(CHAMPS0, ch.id, calcPart, ch);
  if (old) doc.prev = { patch: old.patch, same: old.same, calc: old.same ? undefined : calcPart(old.was) };
  doc.snapChanges = snapDiff.get(`champion:${ch.id}`)?.map(({ fields, ...d }) => d);
  const slotOf = (h) => { const p = normEn(h.part); return p && ch.spells.find((s) => { const e = normEn(nm[s.slot]?.nameEn); return e && (e.includes(p) || p.includes(e)); }); };
  const spellNums = (s) => nums(JSON.stringify([s.textCN, s.vars, s.cd, s.formulas]));
  check(doc, ch.riot, (h) => {
    if (/^base/i.test(h.part || '')) return Object.values(ch.stats);
    const s = slotOf(h); return s ? spellNums(s) : null; // умение не опознали → не сверяем, а не гадаем
  }, (h) => { const s = slotOf(h); return s && cdOf(s).length ? cdOf(s) : null; });
  saveDoc(doc, [doc.ru, doc.en]);
  champs++;
}

// ── 2. предметы ─────────────────────────────────────────────────────────────────
const ITEMS = snap(V, 'items');
const ITEMS0 = before('items');
const itemPart = (o) => ({ price: o.price, stats: o.stats, textCN: o.textCN });
const SITE = new Map(read(join(HERE, '..', 'src', 'items.json')).map((i) => [normEn(i.en), i])); // русские описания сайта
const itName = (id) => ITEMS[id]?.names?.ru || ITEMS[id]?.names?.en || ITEMS[id]?.nameCN;
let items = 0, siteStale = 0;
const used = new Set();
for (const it of Object.values(ITEMS)) {
  if (isCN(it.names.ru)) continue; // зелья других режимов без перевода
  let key = `item:${TM.items[it.id]?.slug || it.id}`;
  if (used.has(key)) key = `item:${it.id}`;
  used.add(key);
  const doc = loadDoc(key, 'item', it.names.en, it.names.ru);
  doc.ru = it.names.ru; doc.en = it.names.en;
  const site = SITE.get(normEn(it.names.en));
  const hay = nums(JSON.stringify([it.textCN, it.stats, it.price]));
  // описание сайта берём, только если ВСЕ его числа есть в слепке — иначе оно отстало
  const siteOk = site?.effect && nums(site.effect).every((x) => hay.includes(x));
  if (site?.effect && !siteOk) siteStale++;
  doc.now = { patch: V, asOf: asOf('items'), source: SOURCE, price: it.price, tier: it.tier, category: it.category, stats: it.stats, buildsFrom: it.from?.map(itName), buildsInto: it.into?.map(itName), textCN: it.textCN, textRu: siteOk ? site.effect : undefined };
  doc.calc = { names: it.names, stats: it.stats, textCN: it.textCN };
  const old = prevOf(ITEMS0, it.id, itemPart, it);
  if (old) doc.prev = old.same ? { patch: old.patch, same: true } : { patch: old.patch, ...itemPart(old.was), calc: { names: it.names, stats: old.was.stats, textCN: old.was.textCN } };
  doc.snapChanges = snapDiff.get(`item:${it.id}`)?.map(({ fields, ...d }) => d);
  check(doc, it.riot, () => hay);
  saveDoc(doc, [doc.ru, doc.en, site?.ru]);
  items++;
}

// ── 3. руны ─────────────────────────────────────────────────────────────────────
const RUNES = snap(V, 'runes');
let runes = 0;
for (const r of Object.values(RUNES)) {
  const key = `rune:${TM.runes[r.id]?.slug || r.id}`;
  const doc = loadDoc(key, 'rune', r.names.en, r.names.ru);
  doc.ru = r.names.ru; doc.en = r.names.en;
  doc.now = { patch: V, asOf: asOf('runes'), source: SOURCE, kind: r.kind === 'keystone' ? 'кейстоун (главная руна)' : 'дополнительная', path: r.path, row: r.row, selectable: r.selectable, oldOrPcNames: r.aka, note: r.note, textCN: r.textCN };
  doc.runePage = META.runePage;
  doc.snapChanges = snapDiff.get(`rune:${r.id}`)?.map(({ fields, ...d }) => d);
  // история, записанная под старым именем (Glacial Augment → Ледяной властелин)
  for (const a of r.aka || []) for (const e of index.entities) {
    if (e.key === key || !normEn(e.en).endsWith(normEn(a))) continue;
    const old = read(join(BOX, e.file));
    doc.history.push(...old.history); doc.patches.push(...old.patches); e.names = []; // старая карточка больше не ищется отдельно
  }
  const hay = nums(JSON.stringify([r.textCN, r.shortCN]));
  check(doc, r.riot, () => hay);
  saveDoc(doc, [doc.ru, doc.en, ...(r.aka || [])]);
  runes++;
}
// заклинания: имена для поиска; слепка по ним нет — только патч-ноты
// заголовки групп («Items and Runes», «REMOVED») — не названия, по ним не ищем
const GROUP = /CHAMPION|RUNE|\bITEMS?\b|REMOVED|RETURNING|ADJUST|SPELL|SYSTEM|CHANGE|UPDATE|FEATURE|^(MAGIC|PHYSICAL|DEFENSE|ATTACK|SUPPORT|BOOTS|ENCHANTS?|DOMINATION|PRECISION|RESOLVE|INSPIRATION|SORCERY)$/i;
for (const e of index.entities) if (!e.names) e.names = [e.ru, e.en].filter((n) => n && !/>|→/.test(n) && (e.ru || !GROUP.test(n)));

// ── 3б. патч целиком ───────────────────────────────────────────────────────────
mkdirSync(join(BOX, 'p'), { recursive: true });
// «Краги: здоровье 1300–3050»: без подписи-родителя строка теряет смысл
const withParent = (c) => { const p = c.parentRu || c.parent, t = c.textRu || c.text; return p && p.length <= 60 && !/^(Нов|Измен|Коррект|New|Adjust|Change|Update)\S*$/i.test(p) ? `${p.replace(/[:.]\s*$/, '')} › ${t}` : t; };
const byPatch = new Map();
for (const c of CH) { if (!byPatch.has(c.patch)) byPatch.set(c.patch, []); byPatch.get(c.patch).push(c); }
const ORDER = ['champion', 'item', 'rune', 'spell', 'map', 'ranked', 'other']; // баланс вперёд, магазин и события в конец
for (const [patch, list] of byPatch) {
  if (!/^\d+\.\d+[a-z]?$/.test(patch)) continue;
  const g = {};
  for (const c of list) {
    if (c.mode !== 'rift') continue;
    const what = c.entityRu || c.entity || '—';
    const x = (g[`${c.section}|${what}`] ||= { section: c.section, what, why: (c.whyRu || c.why || '').slice(0, 160) || undefined, lines: [] });
    x.lines.push(`${c.partRu || c.part ? `${c.partRu || c.part}: ` : ''}${withParent(c)}`);
  }
  const info = current.patches.find((p) => p.patch === patch) || {};
  writeFileSync(join(BOX, 'p', `${patch}.json`), JSON.stringify({ patch, date: list[0].date?.slice(0, 10), url: info.url || list[0].url, groups: Object.values(g).sort((x, y) => ORDER.indexOf(x.section) - ORDER.indexOf(y.section)) }));
}
writeFileSync(join(HERE, 'out', 'review-now.json'), JSON.stringify(reviewNow));

// ── 4. темы механик ─────────────────────────────────────────────────────────────
const TOPICS = {
  turrets: { ru: 'Башни, пластины, ингибиторы, нексус', re: /TURRET|TOWER|PLATING|PLATE|INHIBITOR|NEXUS|OUTER|INNER/i, tags: ['turrets'], je: ['turrets'] },
  dragons: { ru: 'Драконы, души, Старший дракон', re: /DRAGON|DRAKE|SOUL|ELDER|INFERNAL|OCEAN|MOUNTAIN|CLOUD|CHEMTECH|HEXTECH/i, tags: ['dragon', 'elder'], je: ['epicMonsters.elementalDragons', 'epicMonsters.elderDragon'] },
  baron: { ru: 'Барон Нашор', re: /BARON NASHOR|\bBARON\b(?! LANE)|NASHOR/i, tags: ['baron'], je: ['epicMonsters.baronNashor'] },
  herald: { ru: 'Герольд', re: /HERALD/i, tags: ['herald'], je: ['epicMonsters.riftHerald'] },
  jungle: { ru: 'Лес: лагеря, баффы, крабы, кара', re: /JUNGLE|CAMP|BUFF|BRAMBLEBACK|SENTINEL|SCUTTLE|GROMP|RAPTOR|WOLVES|SMITE|MONSTER/i, tags: ['jungle', 'scuttle'], je: ['jungleCamps'] },
  minions: { ru: 'Миньоны и волны', re: /MINION|WAVE|CANNON|SIEGE|CASTER|MELEE/i, tags: ['minions'], je: ['minions'] },
  respawn: { ru: 'Возрождение и таймер смерти', re: /RESPAWN|DEATH TIMER|DEATH/i, tags: ['respawn'], je: ['scaling.deathTimer'] },
  bounty: { ru: 'Награды за убийства, шатдауны', re: /BOUNT|SHUTDOWN|KILL GOLD|ASSIST/i, je: [] },
  economy: { ru: 'Золото, опыт, уровни, темп игры', re: /GOLD|EXPERIENCE|\bEXP\b|\bXP\b|LEVEL|TEMPO|PACING/i, tags: ['gold', 'xp'], je: ['scaling.goldOverTime'] },
  ranked: { ru: 'Рейтинговые игры', re: /RANK|LEAGUE POINT|\bLP\b|MMR|LEGENDARY QUEUE/i, je: [] },
  vision: { ru: 'Обзор и тотемы', re: /WARD|VISION|TRINKET|SWEEP/i, je: [] },
};
const JE = read(join(PIPE, 'jungle-economy.json'));
const JE_PATCH = JE._meta?.patch || '7.2c';
const get = (o, path) => path.split('.').reduce((a, k) => a?.[k], o);
// подписи полей по-русски: и ИИ понятнее, и поиск по словам вопроса их находит
const FIELD = { spawn: 'первое появление', respawn: 'возрождение', gold: 'золото', xp: 'опыт', hp: 'здоровье', buff: 'бафф', effect: 'что даёт', duration: 'длительность', durationFirst: 'длительность за первого', individual: 'каждому за убийство', team: 'команде', units: 'монстры лагеря', total: 'всего', location: 'где', perLevel: 'прибавка за уровень', evolved: 'эволюционировавший', empowered: 'усиление с', types: 'виды', wave: 'волна', firstSpawn: 'первая волна', interval: 'раз в', intervalMidgame: 'в середине игры', baseComposition: 'состав', melee: 'ближний миньон', caster: 'дальний миньон', siege: 'пушка (осадный миньон)', siegeMinion: 'пушка (осадный миньон)', super: 'супер-миньон', countPerWave: 'в волне', siegeCadence: 'как часто пушка', table: 'время возрождения чемпиона по минуте игры', maxLevel: 'максимальный уровень', buffCamps: 'золото за лагеря с баффом', base: 'базово', add: 'плюс за уровень', passiveGoldPerSec: 'пассивное золото в секунду', outer: 'внешняя башня', inner: 'внутренняя башня', inhibitor: 'башня ингибитора', goldPerPlate: 'золото за пластину', goldTotal: 'золото за все пластины башни', teamGoldEach: 'золото каждому в команде', firstTurretBonus: 'бонус золота за первую башню', plateThresholdsPct: 'пластины падают на % здоровья', armorMr: 'броня и сопр. магии', outerDecay: 'ослабление внешней башни', from: 'с', to: 'до', every: 'каждые', steps: 'раз', goldMin: 'минимум золота за пластину', armorMrMin: 'минимум брони', chargeGold: 'золото за таран', dragonSlayer: 'Убийца драконов (аналог души)', rift: 'что меняется на карте', buffPermanent: 'бафф навсегда', demoNote: 'заметка' };
const field = (k) => FIELD[k] || k;
// дерево jungle-economy → строки «путь: значение [пометка]»
function flatten(node, label, out) {
  if (node == null) return;
  if (typeof node !== 'object') { out.push(`${label}: ${node}`); return; }
  if (Array.isArray(node)) {
    if (node.every((x) => typeof x !== 'object')) out.push(`${label}: ${node.join(', ')}`);
    else if (node.every((x) => x && 'from_s' in x && 'min_s' in x)) out.push(`${label}: ${node.map((x) => `минуты ${x.from_s / 60}${x.to_s ? `–${x.to_s / 60}` : '+'}: ${x.min_s === x.max_s ? x.min_s : `${x.min_s}–${x.max_s}`} сек`).join('; ')}`);
    else if (node.every((x) => x && 'atMinute' in x)) out.push(`${label}: ${node.map((x) => `${Object.entries(x).filter(([k]) => k !== 'atMinute').map(([, v]) => v).join('/')} (мин ${x.atMinute})`).join(', ')}`);
    else node.forEach((x, i) => flatten(x, `${label}[${i + 1}]`, out));
    return;
  }
  const flag = node.demo && !node.tableSourced ? ' [DEMO — не проверено, называть только как «примерно»]' : node.sourced || node.tableSourced ? ` [проверено источником, патч ${JE_PATCH}]` : '';
  const name = node.ru ? `${label ? label + ' › ' : ''}${node.ru}` : label;
  if ('value' in node) { out.push(`${name}: ${node.value ?? 'нет данных'}${node.note ? ' (' + node.note + ')' : ''}${flag}`); return; }
  if (node.note && !node.value) out.push(`${name} — заметка: ${node.note.replace(/\s*approxTableDemo[^.]*\.?/, '').replace(/^table — /, '')}${flag}`);
  for (const [k, v] of Object.entries(node)) {
    if (['ru', 'demo', 'sourced', 'tableSourced', 'note', '_notes', 'approxTableDemo', 'spawn_verified', 'respawn_s_byPatch', 'spawnNote'].includes(k)) continue;
    if (k === 'hp' && Array.isArray(v) && v.length === 2) { out.push(`${name} › здоровье: ${v[0]} на 1 уровне монстра → ${v[1]} на максимальном${flag}`); continue; }
    if (k.endsWith('_s') && typeof v === 'number') { out.push(`${name} › ${field(k.replace(/_s$/, ''))}: ${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}${flag}`); continue; }
    flatten(v, v?.ru ? name : `${name} › ${field(k)}`, out);
  }
  if (node._notes) out.push(`${name} — общее: ${node._notes}`);
}
mkdirSync(join(BOX, 't'), { recursive: true });
// до какого патча действовала запись: пока тот же стат той же сущности не изменили снова
const untilOf = new Map(), lastSeen = new Map();
for (const c of CH.filter((x) => x.stat && x.mode === 'rift').sort((a, b) => a.patchKey - b.patchKey)) {
  const k = [c.section, c.entityKey || c.entity, c.part, c.parent, c.stat].join('|');
  const p = lastSeen.get(k);
  if (p && p.patch !== c.patch) untilOf.set(p.id, c.patch);
  lastSeen.set(k, c);
}
// старше года — не выдаём за «сейчас»
const OLD = new Date(new Date(current.official.date) - 365 * 864e5).toISOString();
const isOld = (c) => String(c.date) < OLD;
const topicList = [];
for (const [id, t] of Object.entries(TOPICS)) {
  const facts = [];
  for (const p of t.je) flatten(get(JE, p), '', facts);
  const lines = CH.filter((c) => c.mode === 'rift' && ['map', 'ranked', 'spell', 'other'].includes(c.section) && (c.tags?.some((x) => t.tags?.includes(x)) || t.re.test(`${c.entity || ''} ${c.part || ''} ${c.text}`)))
    .sort((a, b) => b.patchKey - a.patchKey)
    .map((c) => ({ from: c.patch, until: untilOf.get(c.id) || (isOld(c) ? `СТАРАЯ ЗАПИСЬ (${c.patch}, ${c.date?.slice(0, 4)} год), новее не нашли — говорить «примерно», сейчас не подтверждено` : c.stat ? 'новее записей не нашли' : undefined), patch: c.patch, date: c.date?.slice(0, 10), what: [c.entityRu || c.entity, c.partRu || c.part].filter(Boolean).join(' › '), text: withParent(c), why: c.whyRu || c.why || undefined, url: c.url }));
  writeFileSync(join(BOX, 't', `${id}.json`), JSON.stringify({ id, ru: t.ru, nowPatch: NOW_PATCH, facts: { source: `факты карты на патч ${JE_PATCH}. Если patchChanges новее ${JE_PATCH} говорит другое — верен patchChanges`, lines: facts }, patchChanges: lines }));
  topicList.push({ id, ru: t.ru, facts: facts.length, changes: lines.length, lastPatch: lines[0]?.patch || null });
}

index.topics = topicList;
writeFileSync(join(BOX, 'index.json'), JSON.stringify(index));
console.log(`Слепок ${V}: чемпионов ${champs}, предметов ${items}, рун ${runes}; хотфикс ${current.official.patch}`);
console.log(`Сверка патч-нотов со слепком: совпало ${st.same}, верен текст Riot (в числах нет) ${st.official}, хотфикс свежее ${st.newer}, старая запись (в игре уже другое) ${st.old}, не сверить ${st.skip}; описаний сайта отстало ${siteStale}; на проверку ${reviewNow.length}`);
console.log(`В слепок ещё не попали хотфиксы: ${PENDING.join(', ') || 'нет'}`);
console.log('Темы механик:', topicList.map((t) => `${t.id} ${t.facts}ф/${t.changes}и`).join(', '));
