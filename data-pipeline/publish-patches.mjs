// ───────────────────────────────────────────────────────────────────────────
// ПУБЛИКАЦИЯ СЛЕПКОВ ПАТЧЕЙ → папка ветки data-patches (история НЕ стирается:
// обычные коммиты, без force-push; каждый прошлый день остаётся в git).
//
// Раскладка ветки:
//   patches.json                       — { current, list:[{patch, firstSeen, lastSeen, groups, ...}] }
//   patches/<версия>/meta.json         — откуда и когда
//   patches/<версия>/champions.json    — статы + умения (если были в источнике)
//   patches/<версия>/items.json        — предметы
//   patches/<версия>/runes.json        — руны
//   patches/<версия>/changes.json      — что изменилось относительно ПРЕДЫДУЩЕГО патча
//   patches/<версия>/hotfixes.json     — правки внутри патча (с датой), если Tencent менял цифры
//   patches/<версия>/ratings.json      — винрейты Tencent на последний день патча
//
// Запуск:  node data-pipeline/publish-patches.mjs <папка_ветки> [--snapshot <dir>] [--ratings <file>] [--backfill]
//   --backfill — восстановленный из архива патч: не становится «текущим».
// ───────────────────────────────────────────────────────────────────────────
import { readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { diffSnapshots, loadSnapshot } from './diff-patch-snapshots.mjs';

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

const snap = loadSnapshot(SNAP);
if (!snap.meta?.patch) { console.error(`✗ нет слепка в ${SNAP}`); process.exit(1); }
const V = snap.meta.patch;
const GROUPS = snap.meta.groups || ['champions', 'items', 'runes'];
const dest = join(REPO, 'patches', V);

// 1) Хотфикс: та же версия, но цифры другие → записать, что поменялось и когда.
if (existsSync(join(dest, 'meta.json'))) {
  const prev = loadSnapshot(dest);
  const d = diffSnapshots(prev, snap);
  if (d.entries.length) {
    const hf = readJ(join(dest, 'hotfixes.json'), []);
    hf.push({ date: today, summary: d.summary, entries: d.entries });
    writeJ(join(dest, 'hotfixes.json'), hf);
    console.log(`• правка внутри патча ${V}: ${d.entries.length} изменений → hotfixes.json`);
  }
}

// 2) Сам слепок.
mkdirSync(dest, { recursive: true });
writeIfChanged(join(dest, 'meta.json'), snap.meta);
for (const g of GROUPS) copyFileSync(join(SNAP, `${g}.json`), join(dest, `${g}.json`));
if (RATINGS && existsSync(RATINGS)) copyFileSync(RATINGS, join(dest, 'ratings.json'));

// 3) Список патчей.
const index = readJ(join(REPO, 'patches.json'), { current: null, list: [] });
let entry = index.list.find((e) => e.patch === V);
if (!entry) { entry = { patch: V, firstSeen: BACKFILL ? null : today }; index.list.push(entry); }
Object.assign(entry, {
  lastSeen: BACKFILL ? entry.lastSeen ?? null : today,
  groups: [...new Set([...(entry.groups || []), ...GROUPS])].filter((g) => existsSync(join(dest, `${g}.json`))),
  tencentFileTime: snap.meta.tencentFileTime,
  source: snap.meta.source,
  ...(BACKFILL ? { backfill: snap.meta.note || 'восстановлено из архива' } : {}),
});
index.list.sort((a, b) => cmpPatch(a.patch, b.patch));
if (!BACKFILL) index.current = V;
index.updated = new Date().toISOString();

// 4) «Что изменилось» — для КАЖДОГО патча относительно предыдущего (архивный патч
// мог встать в середину списка, поэтому пересчитываем все; их единицы — это дёшево).
for (let i = 1; i < index.list.length; i++) {
  const a = index.list[i - 1].patch, b = index.list[i].patch;
  const d = diffSnapshots(loadSnapshot(join(REPO, 'patches', a)), loadSnapshot(join(REPO, 'patches', b)));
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
- \`patches/<версия>/\` — champions / items / runes / changes / hotfixes / ratings.
- \`wr-calc.mjs\` — счётчик: статы по уровням, цифры умений, сравнение «до/после».

Патчи: ${index.list.map((e) => e.patch + (e.backfill ? ' (архив, ' + e.groups.join('+') + ')' : '')).join(', ')}.
`);

const dirs = readdirSync(join(REPO, 'patches'));
console.log(`✓ патч ${V}${BACKFILL ? ' (архив)' : ' — текущий'}; всего патчей: ${dirs.length} (${index.list.map((e) => e.patch).join(', ')})`);
