// Копия счётчика для сервера ИИ (удалённый import в Worker нельзя).
//   node kb/sync-calc.mjs          — обновить src/wr-calc.mjs с сайта
//   node kb/sync-calc.mjs --check  — только сверить; отличается → код 1
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const FILE = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'wr-calc.mjs');
const r = await fetch('https://pro-wildrift.com/data/wr-calc.mjs', { cache: 'no-store' });
const live = (await r.text()).replace(/\r\n/g, '\n');
if (!r.ok || !live.includes('export function compare')) { console.error(`счётчик на сайте недоступен (HTTP ${r.status})`); process.exit(2); }
const mine = existsSync(FILE) ? readFileSync(FILE, 'utf8').replace(/\r\n/g, '\n') : '';
if (mine === live) console.log('счётчик: копия совпадает с сайтом');
else if (process.argv.includes('--check')) { console.error('счётчик на сайте обновился — запусти node kb/sync-calc.mjs и выложи сервер ИИ'); process.exit(1); } else { writeFileSync(FILE, live); console.log('счётчик: копия обновлена'); }
