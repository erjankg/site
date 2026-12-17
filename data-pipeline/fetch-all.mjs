// ───────────────────────────────────────────────────────────────────────────
// Пакетная загрузка ГАЙДОВ по всем чемпионам с wildriftallstats.ru.
// Берёт список чемпионов из их sitemap.xml, тянет каждый гайд, пишет guides/<slug>.json
// + сводный guides/_index.json. Вежливо: по 4 за раз, с паузами.
//
//   Запуск:  node data-pipeline/fetch-all.mjs
//   Проверка: node data-pipeline/fetch-all.mjs 5 — только первые 5, и всё пишется во ВРЕМЕННУЮ папку
//             (раньше тест перезаписывал guides/_index.json пятью чемпионами вместо ~150).
// ───────────────────────────────────────────────────────────────────────────

import { writeFileSync, mkdirSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchGuide, writeGuide } from './fetch-guide.mjs';
import { getAllHeroes, runHeroTech } from './fetch-hero-tech.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const CONCURRENCY = 4;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const LIMIT = +process.argv[2] || Infinity;
const TEST_DIR = LIMIT !== Infinity ? mkdtempSync(`${tmpdir()}/fetch-all-test-`) : null;
const GUIDES_DIR = TEST_DIR ? `${TEST_DIR}/guides` : `${__dirname}/guides`;
const HERO_TECH_DIR = TEST_DIR ? `${TEST_DIR}/hero-tech` : undefined;

async function getSlugs() {
  const res = await fetch('https://wildriftallstats.ru/sitemap.xml', { headers: { 'User-Agent': 'Mozilla/5.0' } });
  const xml = await res.text();
  const slugs = [...xml.matchAll(/guides\/([a-z0-9-]+)/g)].map((m) => m[1]);
  return [...new Set(slugs)];
}

async function fetchGuides() {
  let slugs = await getSlugs();
  if (LIMIT !== Infinity) slugs = slugs.slice(0, LIMIT);
  console.log(`→ Чемпионов к загрузке: ${slugs.length}`);
  mkdirSync(GUIDES_DIR, { recursive: true });
  if (TEST_DIR) console.log(`⚠ Тестовый запуск: пишу в ${TEST_DIR}, файлы проекта не трогаю`);

  const index = [];
  const failed = [];
  let done = 0;

  // простой пул на CONCURRENCY параллельных задач
  const queue = [...slugs];
  async function worker() {
    while (queue.length) {
      const slug = queue.shift();
      try {
        const out = await fetchGuide(slug);
        writeGuide(out, GUIDES_DIR);
        index.push({ slug: out.slug, name: out.name, role: out.role, tier: out.tier });
      } catch (e) {
        failed.push(slug);
        process.stdout.write(`\n✗ ${slug}: ${e.message}`);
      }
      done++;
      if (done % 10 === 0) process.stdout.write(`\r  …${done}/${slugs.length}`);
      await sleep(150); // вежливая пауза
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  // защита: если развалилось больше 30% — источник, видимо, сломан/блокирует; не трогаем оглавление
  if (failed.length > slugs.length * 0.3) {
    throw new Error(`Слишком много сбоев (${failed.length}/${slugs.length}) — источник недоступен/изменился. Оглавление НЕ обновлял. Сбои: ${failed.slice(0, 10).join(', ')}…`);
  }

  index.sort((a, b) => a.name.localeCompare(b.name, 'ru'));
  writeFileSync(`${GUIDES_DIR}/_index.json`, JSON.stringify({ updated: new Date().toISOString(), count: index.length, champions: index }, null, 2), 'utf8');

  console.log(`\n✓ Готово: ${index.length} гайдов записано в ${GUIDES_DIR}`);
  if (failed.length) console.log(`⚠ Не удалось (${failed.length}): ${failed.join(', ')}`);
}

async function fetchHeroTechAll() {
  let ids = (await getAllHeroes()).map((h) => h.heroId);
  if (LIMIT !== Infinity) ids = ids.slice(0, LIMIT);
  console.log(`\n→ hero-tech (Tencent): чемпионов ${ids.length}`);
  const { ok, failed } = await runHeroTech(ids, { quiet: true, outDir: HERO_TECH_DIR });
  if (failed.length > ids.length * 0.3) throw new Error(`hero-tech: слишком много сбоев (${failed.length}/${ids.length})`);
  console.log(`\n✓ hero-tech: ${ok.length}/${ids.length} записано в ${HERO_TECH_DIR ?? 'data-pipeline/hero-tech/'}`);
}

async function main() {
  let fail = false;
  try { await fetchGuides(); } catch (e) { console.error('✗ Гайды:', e.message); fail = true; }
  try { await fetchHeroTechAll(); } catch (e) { console.error('✗ hero-tech:', e.message); fail = true; }
  if (fail) process.exit(1);
}

main();
