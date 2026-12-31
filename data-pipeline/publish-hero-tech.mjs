// ───────────────────────────────────────────────────────────────────────────
// Готовит папку для ветки-«ящика» data-hero-tech (её затирает бот каждый день).
// hero-tech весит ~13 МБ — в main/ветки кода его НЕ коммитим (иначе история репо
// пухнет на ~13 МБ в день). В ящике всегда ОДИН снимок: новое затирает старое.
//
//   Запуск:  node data-pipeline/publish-hero-tech.mjs <папка-выхода>
//   Выход:   <папка>/index.json            — оглавление: чемпионы, линии, даты источников
//            <папка>/hero-tech/hero_<id>_stats.json
//            <папка>/ratings.json          — СВОДКА для таблиц/тир-листов: все чемпы × линии × ранги (только цифры)
//            <папка>/builds.json           — лёгкая сводка: рекомендуемая сборка каждой пары чемп × линия × ранг
//            <папка>/tencent-map.json      — имена по id (предметы/руны/заклинания/чемпионы)
//            <папка>/i18n-names.json       — названия на 5 языках + slug чемпионов (страницы для Google)
//            <папка>/DATA-BRIEF.md         — описание данных для фронтенда (копия из корня репо)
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

// Без словаря сайт не откроет ни одного чемпиона → лучше оставить вчерашний ящик целиком.
for (const f of ['tencent-map.json', 'i18n-names.json']) if (!existsSync(`${__dirname}/${f}`)) { console.error(`✗ Нет ${f} — публиковать не буду, в ящике останется вчерашнее`); process.exit(1); }
const map = JSON.parse(readFileSync(`${__dirname}/tencent-map.json`, 'utf8'));
mkdirSync(`${out}/hero-tech`, { recursive: true });

// Вчерашний тир → prevTier («поднялся/упал»). Ящик хранит один снимок, поэтому спрашиваем его до перезаписи.
// Нет ответа → prevTier: null, значок просто не рисуется. Повторный прогон за ту же дату не стирает вчерашний тир.
const PREV_URL = 'https://raw.githubusercontent.com/erjankg/site/data-hero-tech/ratings.json';
const rowKey = (r) => `${r.heroId}|${r.role}|${r.rank}`;
let prev = null;
try {
  const r = await fetch(PREV_URL, { signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  prev = await r.json();
} catch (e) { console.log(`::warning::вчерашний ratings.json не прочитан (${e.message}) → prevTier пустой`); }
const prevRow = new Map((prev?.rows || []).map((r) => [rowKey(r), r]));

const champions = [];
const ratings = [];
const builds = {};
const dates = {};
// Драфтер: все матчапы линии и напарники одним файлом на ранг (вместо 144 файлов по ~80 КБ).
// draft/<rank>.json: m[role] = [[heroId, соперник, wr этого чемпа против соперника, pr], …]
// draft/partners.json: p = [[heroId, напарник, wr вместе, pr], …] — общие на все ранги; pr < 1% = шум (как на странице чемпа), не берём
const draftM = {};
const draftP = [];
const r2 = (x) => (x == null ? null : Math.round(x * 100) / 100);
for (const f of files) {
  copyFileSync(`${SRC}/${f}`, `${out}/hero-tech/${f}`);
  const h = JSON.parse(readFileSync(`${SRC}/${f}`, 'utf8'));
  for (const [k, v] of Object.entries(h.sources || {})) if (v && (!dates[k] || v > dates[k])) dates[k] = v;
  for (const r of h.roles || []) for (const [rank, st] of Object.entries(r.ranks || {})) {
    if (st.wr == null && st.pr == null) continue;
    ratings.push({ heroId: h.heroId, role: r.role, rank, wr: st.wr ?? null, pr: st.pr ?? null, br: st.br ?? null,
      tier: st.tier ?? null, wrRank: st.wrRank ?? null, prRank: st.prRank ?? null, wrTrend: st.wrTrend ?? null });
    const rec = st.recommended;
    if (rec) builds[`${h.heroId}|${r.role}|${rank}`] = {
      items: rec.core?.items ?? null, boots: rec.boots?.item ?? null, keystone: rec.runes?.runes?.[0] ?? null, spells: rec.spells?.spells ?? null,
      wr: rec.core?.wr ?? null, pr: rec.core?.pr ?? null,
    };
    for (const m of st.matchups || []) {
      if (m.wr == null) continue;
      ((draftM[rank] ??= {})[r.role] ??= []).push([h.heroId, m.heroId, r2(m.wr), r2(m.pr)]);
    }
  }
  for (const p of h.partners || []) if (p.wr != null && (p.pr ?? 0) >= 1) draftP.push([h.heroId, p.heroId, r2(p.wr), r2(p.pr)]);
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
if (existsSync(`${__dirname}/i18n-names.json`)) copyFileSync(`${__dirname}/i18n-names.json`, `${out}/i18n-names.json`);

writeFileSync(`${out}/index.json`, JSON.stringify({
  updated: new Date().toISOString(),
  sourceDates: dates,
  count: champions.length,
  map: map ? 'tencent-map.json' : null,
  champions,
}, null, 2), 'utf8');

const date = dates.rankList ?? null;
const sameDay = prev && prev.date === date;
for (const r of ratings) { const p = prevRow.get(rowKey(r)); r.prevTier = (sameDay ? p?.prevTier : p?.tier) ?? null; }
const prevDate = (sameDay ? prev.prevDate : prev?.date) ?? null;
writeFileSync(`${out}/ratings.json`, JSON.stringify({ updated: new Date().toISOString(), date, prevDate, count: ratings.length, rows: ratings }), 'utf8');
writeFileSync(`${out}/builds.json`, JSON.stringify({ updated: new Date().toISOString(), date: dates.core ?? null, count: Object.keys(builds).length, key: 'heroId|role|rank', builds }), 'utf8');
mkdirSync(`${out}/draft`, { recursive: true });
for (const [rank, m] of Object.entries(draftM))
  writeFileSync(`${out}/draft/${rank}.json`, JSON.stringify({ updated: new Date().toISOString(), date: dates.matchups ?? null, rank, m }), 'utf8');
writeFileSync(`${out}/draft/partners.json`, JSON.stringify({ updated: new Date().toISOString(), date: dates.partners ?? null, p: draftP }), 'utf8');
const brief = `${__dirname}/../DATA-BRIEF.md`;
if (existsSync(brief)) copyFileSync(brief, `${out}/DATA-BRIEF.md`);

writeFileSync(`${out}/README.md`, [
  '# data-hero-tech',
  '',
  'Автоматическая ветка-«ящик»: полная стата Wild Rift (Tencent) по чемпионам.',
  'Её **затирает бот каждый день** (один коммит, история не копится). Руками не править —',
  'источник: `data-pipeline/fetch-hero-tech.mjs` и `build-tencent-map.mjs` в ветке кода.',
  '',
  '- **`DATA-BRIEF.md` — описание данных для фронтенда (читать первым)**',
  '- `index.json` — оглавление (чемпионы, линии, даты источников)',
  '- `ratings.json` — сводка WR/PR/BR/тир всех чемпионов по линиям и рангам',
  '- `builds.json` — рекомендуемая сборка каждого чемпиона по линиям и рангам (для списков)',
  '- `hero-tech/hero_<id>_stats.json` — стата чемпиона',
  '- `tencent-map.json` — названия по id',
  '- `draft/<ранг>.json` — для драфтера: все матчапы по линиям одним файлом; `draft/partners.json` — напарники',
  '- `i18n-names.json` — названия на en/ru/es/tr/pt и адреса (slug) чемпионов',
  '',
].join('\n'), 'utf8');

console.log(`✓ Подготовлено: ${champions.length} чемпионов → ${out}`);
