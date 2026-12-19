// Скачивает готовые слепки патчей (делает робот данных, ветка data-patches) в kb/.cache/snap/.
// Мы их только ЧИТАЕМ: своей базы «что сейчас» не строим.
//   node kb/fetch-snapshots.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const DIR = join(HERE, '.cache', 'snap');
// берём прямо из ветки: у сайта свой кэш на час, и разные его серверы отдают разные версии
const SITE = process.env.SNAP_BASE || 'https://raw.githubusercontent.com/erjankg/site/data-patches';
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
  for (const f of ['meta', 'champions', 'items', 'runes', 'changes']) {
    const must = p.groups.includes(f) || (f === 'changes' && Boolean(p.changes));
    // чего ещё нет на сайте (старые группы) — просто пропускаем, появится — подхватим сами
    if (await grab(`${SITE}/patches/${p.patch}/${f}.json`, `${p.patch}-${f}.json`, must)) got.push(f);
    else writeFileSync(join(DIR, `${p.patch}-${f}.json`), 'null');
  }
  console.log(`слепок ${p.patch}: ${got.join(', ')}`);
}
// история: каждое изменение каждого патча (`list` — слепки, `notes` — все патчи); качаем пачками
for (let i = 0; i < P.notes.length; i += 16) {
  await Promise.all(P.notes.slice(i, i + 16).map((n) => grab(`${SITE}/patches/${n.patch}/notes.json`, `${n.patch}-notes.json`, true)));
}
console.log(`история патчей: ${P.notes.length}`);
await grab('https://raw.githubusercontent.com/erjankg/site/data-hero-tech/tencent-map.json', '../tencent-map.json', true);
console.log(`текущий слепок: ${P.current}`);
