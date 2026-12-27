// Официальные имена чемпионов Riot (en/es/tr/pt) → src/data/raw/champion-names.json.
// Источник — i18n-names.json робота (Riot Data Dragon, сверено с id Tencent). Русские имена — наши, здесь их нет.
// Запуск: node scripts/gen-champ-names.mjs [база данных]   (выкладка deploy-site/deploy.mjs запускает это перед сборкой)
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = (process.argv[2] || 'https://pro-wildrift.com/data/').replace(/\/?$/, '/');
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data', 'raw', 'champion-names.json');
const LANGS = ['en', 'es', 'tr', 'pt'];

const r = await fetch(BASE + 'i18n-names.json');
if (!r.ok) throw new Error(`i18n-names.json: ${r.status}`);
const j = await r.json();
const loose = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

const names = []; // [en, es, tr, pt]
const by = {}; // любое написание имени → номер в names
for (const h of Object.values(j.heroes)) {
  const n = h.names || {};
  if (!n.en) continue;
  const i = names.push(LANGS.map((l) => n[l] || n.en)) - 1;
  for (const k of [h.nameEN, h.slug, n.en]) if (loose(k)) by[loose(k)] = i;
}
// Старые короткие имена («Trynda», «Morde», «MonkeyKing») — тоже на того же чемпиона
const bySlug = Object.fromEntries(Object.values(j.heroes).map((h) => [h.slug, by[loose(h.nameEN)]]));
for (const [old, slug] of Object.entries(j.oldChampionSlugs || {})) if (bySlug[slug] != null) by[loose(old)] = bySlug[slug];

if (names.length < 100) throw new Error(`мало имён: ${names.length}`);
writeFileSync(OUT, JSON.stringify({ built: j.built, langs: LANGS, names, by }));
console.log(`champion-names.json: ${names.length} чемпионов, ${Object.keys(by).length} написаний`);
