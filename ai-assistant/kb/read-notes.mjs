// Готовая история патчей (ветка data-patches, делает робот update-data) → записи для базы ИИ.
//   node kb/read-notes.mjs  →  kb/out/changes.json, kb/out/patches.json, kb/out/review.json
// Патч-ноты сами НЕ разбираем: берём patches/<патч>/notes.json, скачанные fetch-snapshots.mjs.
// С сайта Riot смотрим только одно: нет ли страницы о патче новее последнего в базе (анонс 8.0 и т.п.).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const SNAP = join(HERE, '.cache', 'snap');
const OUT = join(HERE, 'out');
const RIOT = 'https://wildrift.leagueoflegends.com';
const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
mkdirSync(OUT, { recursive: true });

const patchKey = (p) => {
  const m = String(p || '').match(/^(\d+)\.(\d+)([a-z]?)$/);
  return m ? +m[1] * 10000 + +m[2] * 100 + (m[3] ? m[3].charCodeAt(0) - 96 : 0) : -1;
};

// ── имена: у строк с id ключ берём по id, у остальных — по названию ──────────────
const TM = read(join(HERE, '.cache', 'tencent-map.json'));
const norm = (s) => String(s || '').toUpperCase().replace(/[’'`´]/g, '').replace(/[^A-Z0-9А-ЯЁ]+/g, '');
const BY_ID = new Map(), BY_NAME = new Map();
const add = (kind, id, key, en, ru) => {
  const x = { kind, key, en, ru: ru || null };
  if (id) BY_ID.set(`${kind}:${id}`, x);
  if (en && !BY_NAME.has(norm(en))) BY_NAME.set(norm(en), x);
};
for (const [id, h] of Object.entries(TM.heroes)) add('champion', id, `champion:${id}`, h.en, h.ru);
for (const [id, i] of Object.entries(TM.items)) add('item', id, `item:${i.slug || id}`, i.en, i.ru);
for (const [id, r] of Object.entries(TM.runes)) add('rune', id, `rune:${r.slug || id}`, r.en, r.ru);
for (const [id, s] of Object.entries(TM.spells)) add('spell', s.slug || id, `spell:${s.slug || id}`, s.en, s.ru);
for (const i of read(join(HERE, '..', 'src', 'items.json'))) add('item', null, `item:${norm(i.en).toLowerCase()}`, i.en, i.ru);
// «[NEW] Malignance», «Garen (Buff)», «INSPIRATION: PATHFINDER» → чистое имя
const bareName = (s) => String(s || '').replace(/\[[^\]]*\]|\([^)]*\)/g, '').replace(/^[^:]{2,25}:\s*(?=\S)/, '').trim();
const find = (r) => (r.id && (BY_ID.get(`${r.kind}:${r.id}`) || BY_ID.get(`champion:${r.id}`)))
  || (['champion', 'item', 'rune', 'spell'].includes(r.kind) && BY_NAME.get(norm(bareName(r.name)))) || null;

// бета писала «Cooldown :: 12s >>> 10s» — приводим к общему виду
const tidy = (s) => (s == null ? null : String(s).replace(/\s*::\s*/g, ': ').replace(/\s*>>>\s*/g, ' → '));
function splitChange(text) {
  const m = text.match(/^([^→:]+):\s*([^→]+?)\s*→\s*([^→]+)$/);
  return m ? { label: m[1].trim(), before: m[2], after: m[3].trim() } : null;
}

const P = read(join(SNAP, 'patches.json'));
const changes = [], review = [], patches = [];
for (const n of P.notes) {
  patches.push({ patch: n.patch, key: patchKey(n.patch), date: n.date, title: `Wild Rift Patch Notes ${n.patch}`, titleRu: `Описание обновления ${n.patch}`, url: n.url, type: 'notes' });
  const doc = read(join(SNAP, `${n.patch}-notes.json`));
  doc.rows.forEach((r, i) => {
    const hit = find(r);
    const text = tidy(r.line), ch = r.before != null ? r : splitChange(text);
    const why = r.why != null ? doc.why[r.why] : null;
    const rec = {
      id: `${n.patch}#${i}`, patch: n.patch, patchKey: patchKey(n.patch), date: n.date, url: n.url,
      mode: r.mode || 'rift', section: hit?.kind || r.kind, tags: r.tags,
      entity: hit ? hit.en : bareName(r.name) || null, entityKey: hit?.key || null, entityRu: hit?.ru || r.nameRu || null,
      part: r.part || null, partRu: r.partRu || null, stat: ch?.label || null, from: ch?.before ?? null, to: ch?.after ?? null,
      text, textRu: tidy(r.lineRu), parent: tidy(r.parent), parentRu: tidy(r.parentRu), why: why?.en || null, whyRu: why?.ru || null,
    };
    changes.push(rec);
    if (!hit && rec.mode === 'rift' && ['champion', 'item', 'rune', 'spell'].includes(r.kind)) review.push({ id: rec.id, patch: n.patch, why: 'имени нет в нашей базе (удалено, переименовано или это заголовок группы)', entity: rec.entity, text: rec.text, url: n.url });
  });
}

// ── страницы Riot о патчах новее последнего в базе ───────────────────────────────
const lastKey = Math.max(...patches.map((p) => p.key));
try {
  const ua = { headers: { 'user-agent': 'Mozilla/5.0 (compatible; pro-wildrift-kb/1.0)' } };
  const xml = await (await fetch(`${RIOT}/en-us/sitemap_loc.xml`, ua)).text();
  const slugs = [...new Set([...xml.matchAll(/\/en-us\/news\/game-updates\/([a-z0-9-]*patch[a-z0-9-]*)\/?</g)].map((m) => m[1]))];
  for (const slug of slugs) {
    const m = slug.match(/patch(?:-notes)?-(\d+)-(\d+)([a-z]?)(?:-|$)/);
    const patch = m && `${m[1]}.${m[2]}${m[3]}`;
    if (!patch || patchKey(patch) <= lastKey) continue;
    const url = `${RIOT}/en-us/news/game-updates/${slug}/`;
    const html = await (await fetch(url, ua)).text();
    const data = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
    const page = data && JSON.parse(data[1]).props.pageProps.page;
    if (page) patches.push({ patch, key: patchKey(patch), date: page.displayedPublishDate, title: page.title, titleRu: null, url, type: /patch-notes/.test(slug) ? 'notes-new' : 'article' });
  }
} catch (e) { console.log(`::warning::сайт Riot не ответил, анонсы не обновлены: ${e.message}`); }

patches.sort((a, b) => a.key - b.key);
changes.sort((a, b) => a.patchKey - b.patchKey);
const built = new Date().toISOString();
writeFileSync(join(OUT, 'changes.json'), JSON.stringify({ built, count: changes.length, changes }));
writeFileSync(join(OUT, 'patches.json'), JSON.stringify({ built, patches }, null, 1));
writeFileSync(join(OUT, 'review.json'), JSON.stringify({ built, count: review.length, review }, null, 1));
const by = (k) => changes.reduce((a, c) => ((a[c[k]] = (a[c[k]] || 0) + 1), a), {});
console.log(`Патчей: ${P.notes.length}, изменений: ${changes.length}, «было → стало»: ${changes.filter((c) => c.from).length}, по-русски: ${changes.filter((c) => c.textRu).length}`);
console.log('по разделам:', by('section'), 'по режимам:', by('mode'));
console.log(`без имени в базе (обычная карта): ${review.length}; новее базы на сайте Riot: ${patches.filter((p) => p.type !== 'notes').map((p) => p.patch).join(', ') || 'нет'}`);
