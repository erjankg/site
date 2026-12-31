// ───────────────────────────────────────────────────────────────────────────
// ЗАПАСНОЙ СЛОВАРЬ. Без tencent-map.json и i18n-names.json сайт не открывает
// чемпионов и теряет русские имена (так было 30–31.12.2026: сервер Tencent не
// ответил, и робот выложил снимок без словаря).
// Чего нет в data-pipeline/ — берём вчерашнее из ящика data-hero-tech: имена
// меняются раз в патч, вчерашние годятся. Свежие файлы не трогаем.
//
//   Запуск:  node data-pipeline/restore-names.mjs     (после build-tencent-map и build-i18n-names)
//   Код 1 — словаря нет ни свежего, ни вчерашнего: публиковать нельзя.
// ───────────────────────────────────────────────────────────────────────────
import { existsSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const BOX = (process.env.BOX_URL || 'https://raw.githubusercontent.com/erjankg/site/data-hero-tech/').replace(/\/?$/, '/');
const FILES = ['tencent-map.json', 'i18n-names.json'];
const MIN_HEROES = 100;

async function grab(url, tries = 4) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(20000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.json();
    } catch (e) {
      if (i >= tries) throw new Error(`${url}: ${e.message}`);
      await new Promise((res) => setTimeout(res, i * 2000));
    }
  }
}

let bad = 0;
for (const f of FILES) {
  if (existsSync(join(HERE, f))) { console.log(`✓ ${f}: свежий`); continue; }
  try {
    const d = await grab(BOX + f);
    const n = Object.keys(d.heroes || {}).length;
    if (n < MIN_HEROES) throw new Error(`чемпионов всего ${n}`);
    writeFileSync(join(HERE, f), JSON.stringify(d));
    console.log(`::warning::${f}: свежий не собрался, взят вчерашний (от ${String(d.built || '?').slice(0, 10)})`);
  } catch (e) { bad++; console.log(`::error::${f}: нет ни свежего, ни вчерашнего — ${e.message}`); }
}
process.exit(bad ? 1 : 0);
