// Скачивает готовые слепки патчей (делает робот данных, ветка data-patches) в kb/.cache/snap/.
// Мы их только ЧИТАЕМ: своей базы «что сейчас» не строим.
//   node kb/fetch-snapshots.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const DIR = join(HERE, '.cache', 'snap');
const SITE = process.env.SNAP_BASE || 'https://pro-wildrift.com/data';
mkdirSync(DIR, { recursive: true });

async function grab(url, file, must) {
  const r = await fetch(url, { cache: 'no-store' });
  const t = await r.text();
  if (!r.ok) { if (must) throw new Error(`${url} → HTTP ${r.status}`); return null; }
  let j;
  try { j = JSON.parse(t); } catch { if (must) throw new Error(`${url}: не JSON`); return null; }
  writeFileSync(join(DIR, file), t);
  return j;
}

const P = await grab(`${SITE}/patches.json`, 'patches.json', true);
for (const p of P.list) {
  const got = [];
  for (const f of ['meta', 'champions', 'items', 'runes', 'changes', 'official']) {
    const must = p.groups.includes(f) || (f === 'changes' && Boolean(p.changes));
    // чего ещё нет на сайте (official, старые группы) — просто пропускаем, появится — подхватим сами
    if (await grab(`${SITE}/patches/${p.patch}/${f}.json`, `${p.patch}-${f}.json`, must)) got.push(f);
    else writeFileSync(join(DIR, `${p.patch}-${f}.json`), 'null');
  }
  console.log(`слепок ${p.patch}: ${got.join(', ')}`);
}
await grab('https://cdn.jsdelivr.net/gh/erjankg/site@data-hero-tech/tencent-map.json', '../tencent-map.json', true);
console.log(`текущий слепок: ${P.current}`);
