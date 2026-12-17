// ───────────────────────────────────────────────────────────────────────────
// Готовит папку для ветки-«ящика» data-hero-tech (её затирает бот каждый день).
// hero-tech весит ~13 МБ — в main/ветки кода его НЕ коммитим (иначе история репо
// пухнет на ~13 МБ в день). В ящике всегда ОДИН снимок: новое затирает старое.
//
//   Запуск:  node data-pipeline/publish-hero-tech.mjs <папка-выхода>
//   Выход:   <папка>/index.json            — оглавление: чемпионы, линии, даты источников
//            <папка>/hero-tech/hero_<id>_stats.json
//            <папка>/tencent-map.json      — имена по id (предметы/руны/заклинания/чемпионы)
//            <папка>/README.md
//   Сайт читает: https://cdn.jsdelivr.net/gh/erjankg/site@data-hero-tech/<файл>
//   Сам пуш (force, один коммит) — шаг в .github/workflows/update-data.yml.
// ───────────────────────────────────────────────────────────────────────────

import { readFileSync, writeFileSync, mkdirSync, readdirSync, copyFileSync, existsSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SRC = `${__dirname}/hero-tech`;
const MIN_HEROES = 100; // меньше — прогон явно сломан, ящик не трогаем

const out = process.argv[2];
if (!out) { console.error('✗ Укажи папку выхода: node publish-hero-tech.mjs <папка>'); process.exit(1); }
if (!existsSync(SRC)) { console.error(`✗ Нет ${SRC} — сначала fetch-hero-tech.mjs`); process.exit(1); }

const files = readdirSync(SRC).filter((f) => /^hero_\d+_stats\.json$/.test(f));
if (files.length < MIN_HEROES) { console.error(`✗ Чемпионов всего ${files.length} (< ${MIN_HEROES}) — прогон неполный, публиковать не буду`); process.exit(1); }

const map = existsSync(`${__dirname}/tencent-map.json`) ? JSON.parse(readFileSync(`${__dirname}/tencent-map.json`, 'utf8')) : null;
mkdirSync(`${out}/hero-tech`, { recursive: true });

const champions = [];
const dates = {};
for (const f of files) {
  copyFileSync(`${SRC}/${f}`, `${out}/hero-tech/${f}`);
  const h = JSON.parse(readFileSync(`${SRC}/${f}`, 'utf8'));
  for (const [k, v] of Object.entries(h.sources || {})) if (v && (!dates[k] || v > dates[k])) dates[k] = v;
  champions.push({
    heroId: h.heroId,
    nameEN: h.nameEN,
    nameRU: map?.heroes?.[h.heroId]?.ru ?? null,
    roles: (h.roles || []).map((r) => r.role),
    file: `hero-tech/${f}`,
  });
}
champions.sort((a, b) => (a.nameEN || '').localeCompare(b.nameEN || ''));
if (map) copyFileSync(`${__dirname}/tencent-map.json`, `${out}/tencent-map.json`);

writeFileSync(`${out}/index.json`, JSON.stringify({
  updated: new Date().toISOString(),
  sourceDates: dates,
  count: champions.length,
  map: map ? 'tencent-map.json' : null,
  champions,
}, null, 2), 'utf8');

writeFileSync(`${out}/README.md`, [
  '# data-hero-tech',
  '',
  'Автоматическая ветка-«ящик»: полная стата Wild Rift (Tencent) по чемпионам.',
  'Её **затирает бот каждый день** (один коммит, история не копится). Руками не править —',
  'источник: `data-pipeline/fetch-hero-tech.mjs` и `build-tencent-map.mjs` в ветке кода.',
  '',
  '- `index.json` — оглавление (чемпионы, линии, даты источников)',
  '- `hero-tech/hero_<id>_stats.json` — стата чемпиона',
  '- `tencent-map.json` — названия по id',
  '',
].join('\n'), 'utf8');

console.log(`✓ Подготовлено: ${champions.length} чемпионов → ${out}`);
