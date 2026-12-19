// Готовит ящик базы знаний ИИ к публикации в ветку data-ai-kb.
//   node ai-assistant/kb/publish-kb.mjs <папка>
// 1) Проверка: битые данные не затирают хорошие (мало сущностей/патчей → отказ, код 1).
// 2) review.json — список «нужно проверить» для Эржана: что парсер не понял, споры источников,
//    свежие изменения из патч-нотов, которых не видно в слепке.
// 3) Сравнение с прошлой публикацией: вышел новый патч / новые записи → watch.json и строка в отчёт робота.
import { readFileSync, writeFileSync, mkdirSync, cpSync, readdirSync, appendFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const BOX = join(HERE, 'out', 'box');
const OUT = process.argv[2];
if (!OUT) { console.error('укажи папку: node publish-kb.mjs <папка>'); process.exit(2); }
const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const LIVE = process.env.KB_LIVE || 'https://raw.githubusercontent.com/erjankg/site/data-ai-kb';

const index = read(join(BOX, 'index.json'));
const current = read(join(BOX, 'current.json'));
const files = readdirSync(join(BOX, 'e')).length;
const bad = [];
if (index.entities.length < 500) bad.push(`сущностей ${index.entities.length} < 500`);
if (current.patches.length < 100) bad.push(`патчей ${current.patches.length} < 100`);
if (files < 500) bad.push(`файлов сущностей ${files} < 500`);
if (!/^\d+\.\d+/.test(current.official?.patch || '')) bad.push('не определён текущий патч');
if (bad.length) { console.error(`ОТКАЗ публиковать: ${bad.join('; ')}`); process.exit(1); }

// ── список «нужно проверить» ─────────────────────────────────────────────────────
const parserReview = read(join(HERE, 'out', 'review.json')).review;
const videos = read(join(BOX, 'v', 'facts.json'));
const nowDiff = read(join(HERE, 'out', 'review-now.json'));
const review = {
  built: new Date().toISOString(),
  howTo: 'Эржан: пройди по пунктам, где знаешь ответ — скажи Клоду, он поправит правила разбора или пометит факт проверенным.',
  counts: { parser: parserReview.length, videoConflicts: videos.conflicts?.length || 0, notFoundInSnapshot: nowDiff.length },
  parser: parserReview,
  videoConflicts: videos.conflicts || [],
  notFoundInSnapshot: nowDiff,
};

// ── что нового с прошлой публикации ───────────────────────────────────────────
let prev = null;
try { const r = await fetch(`${LIVE}/current.json`); if (r.ok) prev = await r.json(); } catch {}
const watch = {
  checked: new Date().toISOString(),
  patch: current.official.patch,
  previous: prev?.official?.patch || null,
  newPatch: Boolean(prev && prev.official?.patch !== current.official.patch),
  announced: current.announced || [],
  tencentPatch: current.tencent?.patch || null,
  serversAgree: current.agree,
};
const news = [];
if (watch.newPatch) news.push(`🆕 Новый патч: ${watch.previous} → ${watch.patch} (${current.official.url})`);
if (prev && (prev.announced?.length || 0) < (current.announced?.length || 0)) news.push(`📣 Новый анонс: ${current.announced.at(-1).title}`);
if (!current.agree) news.push(`⚠ Tencent показывает патч ${current.tencent?.patch}, Riot — ${current.official.patch}`);

// ── сборка папки ─────────────────────────────────────────────────────────────────
mkdirSync(OUT, { recursive: true });
cpSync(BOX, OUT, { recursive: true });
writeFileSync(join(OUT, 'review.json'), JSON.stringify(review));
writeFileSync(join(OUT, 'watch.json'), JSON.stringify(watch, null, 1));
writeFileSync(join(OUT, 'README.md'), `# Ящик базы знаний ИИ-помощника pro-wildrift.com

Собирается роботом каждый день (\`.github/workflows/ai-kb.yml\`) из официальных патч-нотов Wild Rift (Riot),
данных Tencent и наших пересказов видео сильных игроков. Ветка перезаписывается одним снимком.

- \`current.json\` — какой патч сейчас (Riot и Tencent), список всех патчей
- \`index.json\` — все сущности (чемпионы/предметы/руны/заклинания) и темы механик
- \`e/<ключ>.json\` — история «было → стало» по патчам + что сейчас
- \`t/<тема>.json\` — механики карты (башни, драконы, лес, …)
- \`v/facts.json\` — советы сильных игроков из видео (своими словами, с датой и патчем)
- \`review.json\` — «нужно проверить» для Эржана · \`watch.json\` — новый патч?

Патч сейчас: **${current.official.patch}** · сущностей ${index.entities.length} · патчей ${current.patches.length}
`);

const summary = [
  `### База знаний ИИ: патч ${current.official.patch}`,
  `Сущностей ${index.entities.length}, патчей ${current.patches.length}, советов из видео ${videos.facts.length}.`,
  `Нужно проверить: парсер ${review.counts.parser}, споры видео ${review.counts.videoConflicts}, свежие изменения, которых не видно в слепке ${review.counts.notFoundInSnapshot}.`,
  ...news,
].join('\n\n');
console.log(summary);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary + '\n');
if (news.length) for (const n of news) console.log(`::warning::${n}`);
