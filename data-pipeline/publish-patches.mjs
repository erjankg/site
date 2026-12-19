// ───────────────────────────────────────────────────────────────────────────
// ПУБЛИКАЦИЯ СЛЕПКОВ ПАТЧЕЙ → папка ветки data-patches (история НЕ стирается:
// обычные коммиты, без force-push; каждый прошлый день остаётся в git).
//
// Раскладка ветки:
//   patches.json                       — { current, list:[{patch, firstSeen, lastSeen, groups, ...}] }
//   patches/<версия>/meta.json         — откуда и когда
//   patches/<версия>/champions.json    — статы + умения (если были в источнике)
//   patches/<версия>/stats.json        — только базовые статы чемпионов (лёгкий файл для таблицы «Статы»)
//   patches/<версия>/items.json        — предметы
//   patches/<версия>/runes.json        — руны
//   patches/<версия>/changes.json      — что изменилось относительно ПРЕДЫДУЩЕГО патча
//   patches/<версия>/hotfixes.json     — правки внутри патча (с датой), если Tencent менял цифры
//   patches/<версия>/official.json     — официальные патч-ноты Riot с буквами (7.3a…h), ru + en
//   patches/<версия>/notes.json        — все строки официальных патч-нотов этого патча (patch-notes-archive.mjs)
//   patches/<текущая>/mechanics.json   — вся история механики карты: таймеры, золото, монстры, башни
//   patches/<версия>/ratings.json      — винрейты Tencent на последний день патча
//
// ХОТФИКСЫ С БУКВОЙ. Справочник Tencent отстаёт от игры, поэтому на него накладываются
// патч-ноты Riot (hotfix-overlay.mjs), и результат публикуется ОТДЕЛЬНОЙ версией: 7.3 → 7.3h.
// Как только появилась версия с буквой, прежняя папка замораживается («каким он был до»).
// Патч-ноты не открылись → цифры этой ночью не трогаем вообще: лучше вчерашние, чем откат.
//
// Запуск:  node data-pipeline/publish-patches.mjs <папка_ветки> [--snapshot <dir>] [--ratings <file>] [--backfill]
//   --backfill — восстановленный из архива патч: не становится «текущим».
// ───────────────────────────────────────────────────────────────────────────
import { readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { diffSnapshots, loadSnapshot } from './diff-patch-snapshots.mjs';
import { fetchHotfixNotes, fetchAbilityNames, applyHotfixes } from './hotfix-overlay.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const REPO = args[0];
const opt = (k) => { const i = args.indexOf(k); return i > 0 ? args[i + 1] : null; };
const SNAP = opt('--snapshot') || join(HERE, 'patch-snapshot');
const RATINGS = opt('--ratings');
const BACKFILL = args.includes('--backfill');
if (!REPO) { console.error('node publish-patches.mjs <папка_ветки> [--snapshot dir] [--ratings file] [--backfill]'); process.exit(1); }

const today = new Date().toISOString().slice(0, 10);
const readJ = (p, d = null) => (existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : d);
const writeJ = (p, d) => { mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, JSON.stringify(d)); };
// Пишем, только если поменялось СОДЕРЖИМОЕ (отметки времени built/updated не в счёт) —
// иначе каждую ночь был бы пустой коммит «изменилось только время».
const STAMPS = new Set(['built', 'updated']);
const strip = (d) => JSON.stringify(d, (k, v) => (STAMPS.has(k) ? undefined : v));
function writeIfChanged(p, d) {
  if (existsSync(p) && strip(readJ(p)) === strip(d)) return false;
  writeJ(p, d);
  return true;
}

// 7.0 < 7.1 < 7.2 < 7.2a < 7.2c < 7.3 < 8.0
function cmpPatch(a, b) {
  const p = (v) => { const m = String(v).match(/^(\d+)\.(\d+)([a-z]*)/i) || [0, 0, 0, '']; return [+m[1], +m[2], m[3].toLowerCase()]; };
  const [a1, a2, a3] = p(a), [b1, b2, b3] = p(b);
  return a1 - b1 || a2 - b2 || (a3 < b3 ? -1 : a3 > b3 ? 1 : 0);
}

const raw = loadSnapshot(SNAP);
if (!raw.meta?.patch) { console.error(`✗ нет слепка в ${SNAP}`); process.exit(1); }
const BASE = raw.meta.patch;
const GROUPS = raw.meta.groups || ['champions', 'items', 'runes'];
const index = readJ(join(REPO, 'patches.json'), { current: null, list: [] });
const dirOfPatch = (v) => join(REPO, 'patches', v);
const baseOf = (v) => String(v).match(/^\d+\.\d+/)?.[0];

// Одна версия → папка + строка в списке.
function publish(snap, extra = {}) {
  const V = snap.meta.patch, dest = dirOfPatch(V);
  // Та же версия, но цифры другие (Tencent дополнил справочник) → записать, что и когда поменялось.
  if (existsSync(join(dest, 'meta.json'))) {
    const d = diffSnapshots(loadSnapshot(dest), snap);
    const sameSrc = JSON.stringify(readJ(join(dest, 'meta.json')).tencentFileTime) === JSON.stringify(snap.meta.tencentFileTime); // иначе это доработка нашего разбора, а не правка игры
    if (d.entries.length && !sameSrc) {
      const hf = readJ(join(dest, 'hotfixes.json'), []);
      hf.push({ date: today, summary: d.summary, entries: d.entries });
      writeJ(join(dest, 'hotfixes.json'), hf);
      console.log(`• правка внутри патча ${V}: ${d.entries.length} изменений → hotfixes.json`);
    }
  }
  writeIfChanged(join(dest, 'meta.json'), snap.meta);
  for (const g of GROUPS) writeIfChanged(join(dest, `${g}.json`), snap[g]);
  if (snap.champions) writeIfChanged(join(dest, 'stats.json'), {
    patch: V,
    fromPcLol: ['AS_Base', 'AS_Growth', 'Range_Base'], // взяты из ПК-версии: для Wild Rift ориентировочные
    champions: Object.fromEntries(Object.entries(snap.champions).map(([id, c]) => [id, { nameEN: c.nameEN, resource: c.resource, ...c.stats }])),
  });
  let entry = index.list.find((e) => e.patch === V);
  if (!entry) { entry = { patch: V, firstSeen: BACKFILL ? null : today }; index.list.push(entry); }
  Object.assign(entry, {
    lastSeen: BACKFILL ? entry.lastSeen ?? null : today,
    groups: [...new Set([...(entry.groups || []), ...GROUPS])].filter((g) => existsSync(join(dest, `${g}.json`))),
    tencentFileTime: snap.meta.tencentFileTime,
    source: snap.meta.source,
    ...(BACKFILL ? { backfill: snap.meta.note || 'восстановлено из архива' } : {}),
    ...extra,
  });
}

let published = null;
if (BACKFILL) { publish(raw); published = BASE; } else {
  const known = index.list.filter((e) => baseOf(e.patch) === BASE).map((e) => e.patch).sort(cmpPatch).at(-1) || null;
  let hot = null, failed = null;
  try {
    const [notes, names] = await Promise.all([fetchHotfixNotes(BASE), fetchAbilityNames()]);
    if (notes.length) hot = applyHotfixes(raw, notes, names);
    // у Riot «пропала» буква, которую мы уже публиковали, — это сбой страницы, а не откат игры
    if (known && cmpPatch(hot?.latest || BASE, known) < 0) failed = `на сайте Riot нет ${known}, который у нас уже есть`;
    else if (known && index.list.find((e) => e.patch === known)?.includesUpTo && cmpPatch(hot?.baseline || BASE, index.list.find((e) => e.patch === known).includesUpTo) < 0) {
      failed = `исходные файлы старее прежних (${hot?.baseline || BASE} вместо ${index.list.find((e) => e.patch === known).includesUpTo})`; // устаревшие статы/умения дали бы лишние поправки
    } else if (hot) {
      // Список букв взят из карты сайта; строк не нашли вообще ни в одной → Riot сменил вёрстку.
      if (!hot.official.rows.length) failed = 'страницы патч-нотов открылись, но строк не нашлось (сменилась вёрстка?)';
    }
  } catch (e) { failed = e.message; }

  if (failed && known) {
    console.log(`::warning::патч-ноты Riot: ${failed} → оставляю вчерашний слепок ${known}`);
    published = known;
  } else if (failed || !hot) {
    if (failed) console.log(`::warning::патч-ноты Riot: ${failed}`);
    publish(raw); published = BASE;
  } else {
    const V = hot.latest, s = hot.snapshot;
    // «До хотфиксов»: пишем, только если это действительно тот же файл Tencent (или версии ещё не было
    // и хотфиксы в справочник ещё не вошли). Иначе папка уже заморожена.
    const prevBase = readJ(join(dirOfPatch(BASE), 'meta.json'));
    const sameFile = prevBase && JSON.stringify(prevBase.tencentFileTime) === JSON.stringify(raw.meta.tencentFileTime);
    const behind = hot.baseline !== V;
    if (behind && (sameFile || !prevBase)) publish({ ...hot.before, meta: { ...raw.meta, includesUpTo: hot.baseline } }, { includesUpTo: hot.baseline });
    const last = hot.official.patches.at(-1);
    s.meta = { ...raw.meta, patch: V, base: BASE, includesUpTo: hot.baseline, source: `${raw.meta.source} + официальные патч-ноты Riot`, riot: hot.report.summary };
    publish(s, { base: BASE, date: last.date, url: last.url, includesUpTo: hot.baseline });
    writeIfChanged(join(dirOfPatch(V), 'official.json'), hot.official);
    const n = (k) => hot.report.rows.filter((r) => r.status === k).length;
    console.log(`• Riot: справочник Tencent = ${hot.baseline || BASE}, игра = ${V}; наложено ${n('applied')}, уже было ${n('already')}, только текстом ${n('textOnly') + n('conflict') + n('unknownEntity')}`);
    published = V;
  }
  index.current = published;
}
if (RATINGS && existsSync(RATINGS)) copyFileSync(RATINGS, join(dirOfPatch(published), 'ratings.json'));
index.list.sort((x, y) => cmpPatch(x.patch, y.patch));
index.updated = new Date().toISOString();

// К изменениям добавляем официальные строки Riot (ru/en). inCalc:false = в числа счётчика не вошло,
// показываем текстом. Сущность без изменённых чисел тоже попадает в список: changes: [], type: 'adjust'.
function addOfficial(d, official, since, snap) {
  for (const r of official?.rows || []) {
    if (cmpPatch(r.patch, since) <= 0) continue;
    const { kind, id, name, ...row } = r;
    let e = d.entries.find((x) => x.kind === kind && (id ? x.id === id : x.nameEN === name));
    const ref = snap[kind + 's']?.[id];
    if (!e) d.entries.push((e = { kind, id, names: ref?.names || null, nameEN: ref?.nameEN || ref?.names?.en || name, nameCN: ref?.nameCN || null, type: 'adjust', changes: [] }));
    (e.official ||= []).push(row);
  }
  d.summary.adjust = d.entries.filter((e) => e.type === 'adjust').length;
}

// 4) «Что изменилось» — для КАЖДОГО патча относительно предыдущего (архивный патч
// мог встать в середину списка, поэтому пересчитываем все; их единицы — это дёшево).
for (let i = 1; i < index.list.length; i++) {
  const a = index.list[i - 1].patch, b = index.list[i].patch;
  const d = diffSnapshots(loadSnapshot(join(REPO, 'patches', a)), loadSnapshot(join(REPO, 'patches', b)));
  addOfficial(d, readJ(join(dirOfPatch(b), 'official.json')), index.list[i - 1].includesUpTo || a, loadSnapshot(dirOfPatch(b)));
  writeIfChanged(join(REPO, 'patches', b, 'changes.json'), d);
  index.list[i].changes = { from: a, compared: d.compared, ...d.summary };
}
writeIfChanged(join(REPO, 'patches.json'), index);

// Счётчик — рядом с данными, чтобы формат данных и формулы всегда совпадали (/data/wr-calc.mjs).
copyFileSync(join(HERE, 'wr-calc.mjs'), join(REPO, 'wr-calc.mjs'));

writeFileSync(join(REPO, 'README.md'), `# Wild Rift — слепки патчей (pro-wildrift.com)

Ветка обновляется роботом каждый день. История не стирается: каждый патч — своя папка.
Источник — официальная библиотека Tencent (CN-версия Wild Rift).

- \`patches.json\` — список патчей, текущий патч, сводка изменений.
- \`patches/<версия>/\` — champions / stats / items / runes / changes / hotfixes / official / ratings.
- \`wr-calc.mjs\` — счётчик: статы по уровням, цифры умений, сравнение «до/после».

Патчи: ${index.list.map((e) => e.patch + (e.backfill ? ' (архив, ' + e.groups.join('+') + ')' : '')).join(', ')}.
`);

const dirs = readdirSync(join(REPO, 'patches'));
console.log(`✓ патч ${published}${BACKFILL ? ' (архив)' : ' — текущий'}; всего патчей: ${dirs.length} (${index.list.map((e) => e.patch).join(', ')})`);
