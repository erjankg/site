// ───────────────────────────────────────────────────────────────────────────
// АРХИВ ПАТЧ-НОТОВ Riot → «что изменилось» по КАЖДОМУ патчу: чемпионы, предметы, руны,
// заклинания и механика карты (таймеры, золото, монстры, башни, миньоны).
// Каждая строка лежит в том патче, где Riot её написал; ничего не выдумываем.
//
//   node data-pipeline/patch-notes-archive.mjs <папка ветки data-patches> [--pages <кэш страниц>] [--all]
//
// Пишет:  patches/<патч>/notes.json   — все строки патча
//         patches/<текущий>/mechanics.json — вся история механики карты одним файлом
//         patches.json → notes: [{ patch, date, url, counts }]
// Хранилище = сама ветка: старые патчи второй раз не качаются, свежие (45 дней) перечитываются —
// Riot правит страницы после выхода. Сменился PARSER → перекачать и разобрать всё.
// ───────────────────────────────────────────────────────────────────────────
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const PARSER = 5;
const BASE = 'https://wildrift.leagueoflegends.com';
const FRESH_DAYS = 45;
const up = (s) => String(s || '').toUpperCase();
const key = (s) => String(s || '').replace(/\[[^\]]*\]|\([^)]*\)/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

// ── страницы ────────────────────────────────────────────────────────────────
export function patchOf(slug, title = '') {
  if (/closed-beta/.test(slug)) return '0.1';
  const m = `${title} ${slug}`.match(/\b(\d)\.(\d)([a-z]?)\b/i) || slug.match(/patch-(?:notes-)?(\d)-?(\d)([a-z]?)(?:-|$)/i);
  return m ? `${m[1]}.${m[2]}${m[3].toLowerCase()}` : null;
}
export const patchKey = (p) => { const m = String(p).match(/^(\d+)\.(\d+)([a-z]?)$/); return m ? +m[1] * 1e4 + +m[2] * 100 + (m[3] ? m[3].charCodeAt(0) - 96 : 0) : -1; };
const isNotes = (slug) => /patch-notes|patch-5-1d|gameplay-updates|rift-updates|whats-new/.test(slug);

async function get(url) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(25000) });
      if (r.status === 404) return null;
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.text();
    } catch (e) { if (i >= 3) throw new Error(`${url}: ${e.message}`); await new Promise((s) => setTimeout(s, 1500 * i)); }
  }
}
async function fetchPage(slug, locale) {
  const url = `${BASE}/${locale}/news/game-updates/${slug}/`;
  const m = (await get(url))?.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) return null;
  const page = JSON.parse(m[1]).props.pageProps.page;
  return { slug, url, title: page.title, date: page.displayedPublishDate || page.blades?.find((b) => b.publishDate)?.publishDate || null, blades: page.blades || [] };
}

// ── HTML → поток: заголовок / абзац / пункт списка с глубиной ─────────────────
const ENT = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', rsquo: '’', lsquo: '‘', ldquo: '“', rdquo: '”', ndash: '–', mdash: '—', rarr: '→', hellip: '…' };
const clean = (s) => String(s || '').replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '')
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&([a-z]+);/gi, (m, e) => ENT[e] ?? ' ').replace(/[\u200b\ufeff]/g, '').replace(/\s*(?:>>>|->|⇒|➔|➜)\s*/g, ' → ').replace(/\s+::\s+/g, ': ').replace(/\s+/g, ' ').trim();
export function htmlBlocks(html) {
  const out = [], re = /<(\/?)(h[1-6]|p|li|ul|ol)\b[^>]*>/gi;
  let depth = 0, buf = null, last = 0, m;
  const flush = () => { if (buf) { const text = clean(buf.raw); if (text) out.push({ kind: buf.kind, level: buf.level, depth: buf.depth, text }); buf = null; } };
  const src = String(html || '');
  while ((m = re.exec(src))) {
    if (buf) buf.raw += src.slice(last, m.index);
    last = re.lastIndex;
    const close = m[1] === '/', tag = m[2].toLowerCase();
    if (tag === 'ul' || tag === 'ol') { flush(); depth = Math.max(0, depth + (close ? -1 : 1)); continue; }
    if (tag === 'p' && depth > 0) { // <li><p>текст</p></li> — вёрстка с 5.x: абзац внутри пункта и есть пункт
      if (close) flush(); else if (!buf || clean(buf.raw)) { flush(); buf = { kind: 'li', level: 0, depth, raw: '' }; }
      continue;
    }
    if (close) { flush(); continue; }
    flush();
    buf = { kind: tag[0] === 'h' ? 'h' : tag, level: tag[0] === 'h' ? +tag[1] : 0, depth, raw: '' };
  }
  if (buf) buf.raw += src.slice(last);
  flush();
  return out;
}

// ── разделы ─────────────────────────────────────────────────────────────────
const MODES = [[/\bARAM\b/, 'aram'], [/\bARENA\b|(?<!GLACIAL )\bAUGMENT/, 'arena'], [/BANDLE/, 'bandle'], [/UNBOUND FRENZY|\bURF\b/, 'urf'], [/GUILD VS|\bGVG\b|GAME ?MODE|NEW MODE|ADVENTURE MODE/, 'mode']];
const SKIP = /BUG ?FIX|SKIN|ACCESSOR|WILD PASS|FREE.?TO.?PLAY|BUNDLE|EMOTE|BAUBLE|PROMOTION|LANGUAGE|\bGUILDS?\b/;
const MAP = /JUNGLE|TURRET|TOWER|NEXUS|PLATING|DRAGON|DRAKE|BARON|HERALD|MINION|MONSTER|OBJECTIVE|BATTLEFIELD|PACING|TEMPO|RESPAWN|BOUNT|DURABILITY|SYSTEM|GAMEPLAY|\bMAP\b|\bRIFT\b|EXPERIENCE|GOLD|CAMP|BRAMBLEBACK|SENTINEL|SCUTTLE|LANE|TERRAIN|MECHANIC/;
const SECTION = [[/\bRUNES?\b|^(RESOLVE|DOMINATION|PRECISION|INSPIRATION|SORCERY)\b/, 'rune'], [/SUMMONER SPELL|^SPELLS?\b|SMITE/, 'spell'], [/\bITEMS?\b|BOOTS|ENCHANTS?$|^(MAGIC|PHYSICAL|DEFENSE|ATTACK|SUPPORT)$/, 'item'], [/RANKED/, 'ranked'], [/CHAMPION/, 'champion'], [MAP, 'map']];
const TAGS = [['dragon', /\bDRAGONS?\b|DRAKE/], ['elder', /ELDER/], ['baron', /BARON(?! LANE)/], ['herald', /HERALD/], ['scuttle', /SCUTTLE/], ['jungle', /JUNGLE|MONSTER|CAMP\b|BRAMBLEBACK|SENTINEL|GROMP|RAPTOR|WOLF|WOLVES|KRUG|SMITE/], ['minions', /MINION|\bWAVE/], ['turrets', /TURRET|TOWER|PLATING|NEXUS|INHIBITOR/], ['gold', /\bGOLD\b|\d\s?G\b|BOUNT/], ['xp', /EXPERIENCE|\bE?XP\b|LEVEL/], ['respawn', /RESPAWN|DEATH TIMER/], ['spawn', /\bSPAWN/]];
const first = (list, s) => list.find(([re]) => re.test(s))?.[1] || null;
const split = (t) => {
  if (!t.includes('→')) return { label: null, before: null, after: null };
  const m = t.match(/^(.*?[^\d\s]\S*?)\s*[:：]\s*(.+?)\s*→\s*(.+)$/) || t.match(/^()(.+?)\s*→\s*(.+)$/);
  return m ? { label: m[1] || null, before: m[2], after: m[3] } : { label: null, before: null, after: null };
};

// names: Map(key → { kind, id, en, ru })
export function parsePage(page, ruPage, names) {
  const find = (n) => names.get(key(n)) || names.get(key(String(n).replace(/^[^:]{2,25}:\s*/, ''))) || null; // «RESOLVE: SECOND WIND»
  const items = (p) => {
    const out = [];
    (p?.blades || []).forEach((b, bi) => {
      if (b.type === 'characterChanges') {
        (b.characters || []).forEach((c, ci) => {
          const name = clean(c.character?.name), why = clean(c.summary?.body);
          (c.changes || []).forEach((h, hi) => htmlBlocks(h.description?.body).forEach((x) => out.push({ ...x, g: `${bi}.${ci}.${hi}`, heads: [clean(b.title)].filter(Boolean), champ: name, part: clean(h.title), why })));
        });
        return;
      }
      const bodies = b.richText?.body ? [[null, b.richText.body]] : [];
      for (const g of b.groups || []) bodies.push([clean(g.label), g.content?.body]);
      bodies.forEach(([label, body], gi) => {
        const h = {};
        let sec = 0; // русская и английская страницы сверяются внутри одного заголовка
        for (const x of htmlBlocks(body)) {
          if (x.kind === 'h') { h[x.level] = x.text; for (let k = x.level + 1; k < 7; k++) delete h[k]; sec++; continue; }
          out.push({ ...x, g: `${bi}.${gi}.${sec}`, title: clean(b.title) || clean(b.header?.title) || null, heads: [label && !/EXPAND|CLICK/i.test(label) ? label : null, ...Object.values(h)].filter(Boolean) });
        }
      });
    });
    return out;
  };
  const en = items(page), ru = items(ruPage);
  const group = (l) => l.reduce((m, x) => ((m[x.g] ||= []).push(x), m), {});
  const gr = group(ru);
  for (const [g, l] of Object.entries(group(en))) {
    const r = gr[g];
    // русский текст берём, только если список совпал по длине и стрелкам
    if (r && r.length === l.length && l.every((x, i) => x.kind === r[i].kind && x.text.includes('→') === r[i].text.includes('→'))) l.forEach((x, i) => { x.ru = r[i]; });
  }

  const rows = [];
  let g = null, sub = null, why = null, stack = [], other = null;
  for (const x of en) {
    if (x.g !== g) { g = x.g; sub = null; why = null; stack = []; other = null; }
    const heads = x.heads.map(up), arrow = x.text.includes('→');
    if (heads.some((h) => SKIP.test(h))) continue;
    const inChamp = x.champ || [...x.heads].reverse().map(find).find(Boolean)?.kind === 'champion';
    if (inChamp && x.kind === 'p' && !arrow) { // «Garen» / «Base Stats» посреди чужого блока: дальше строки про другого чемпиона
      const n = x.text.length <= 24 ? find(x.text) : null;
      if (n?.kind === 'champion') { other = { ent: n, part: null, partRu: null }; stack = []; continue; }
      if (!x.champ && /^In Patch \d/.test(x.text)) { other = { ent: null, part: 'Attack Speed', partRu: 'Скорость атаки' }; why = { en: x.text, ru: x.ru?.text || null }; stack = []; continue; } // общий рассказ после последнего чемпиона
      if (other?.ent && x.text.length <= 60) { other.part = x.text.replace(/\s*[:：]$/, ''); other.partRu = x.ru?.text || null; continue; }
    }
    if (x.kind === 'p') { // «Base Stats», «Infinity:» — подзаголовок, длинный абзац — причина
      if (!arrow) { if (x.text.length <= 60 && !/[.!?]$/.test(x.text)) { sub = { en: x.text.replace(/\s*[:：]$/, ''), ru: x.ru?.text.replace(/\s*[:：]$/, '') || null }; stack = []; } else why = { en: x.text, ru: x.ru?.text || null }; continue; }
    }
    stack = stack.filter((s) => s.depth < x.depth);
    const parent = stack.at(-1) || null;
    stack.push({ depth: x.depth, en: x.text, ru: x.ru?.text || null });
    const mode = heads.map((h) => first(MODES, h)).find(Boolean) || 'rift';
    let kind = x.champ ? 'champion' : null, ent = x.champ ? find(x.champ) : null, part = x.champ ? x.part : null, partRu = x.champ ? x.ru?.part || null : null, name = x.champ || null;
    if (!x.champ) {
      const hi = [...x.heads].reverse().find((h) => find(h));
      ent = hi ? find(hi) : null;
      if (!ent && sub && find(sub.en)) ent = find(sub.en); else if (sub) { part = sub.en; partRu = sub.ru; }
      const sec = [...heads].reverse().map((h) => first(SECTION, h)).find(Boolean) || (sub && first(SECTION, up(sub.en))) || null;
      kind = ent ? ent.kind : sec || 'other';
      name = ent?.en || x.heads.at(-1) || x.title || part || 'Gameplay';
    }
    if (other) { ent = other.ent; kind = ent ? 'champion' : 'map'; name = ent?.en || 'Gameplay'; part = other.part; partRu = other.partRu; }
    if (kind === 'champion' && !ent) kind = 'other'; // «Champion Score», аугменты — не чемпионы
    const row = { kind, id: ent?.id ?? null, key: ent?.icon || null, name: ent?.en || name, nameRu: ent?.ru || null, part: part || null, partRu, ...split(x.text), line: x.text, lineRu: x.ru?.text || null };
    if (mode !== 'rift') row.mode = mode;
    if (parent) { row.parent = parent.en; row.parentRu = parent.ru; }
    const w = x.why ? { en: x.why, ru: x.ru?.why || null } : why;
    if (w) { row.why = w.en; row.whyRu = w.ru; }
    if (kind === 'map' || kind === 'spell' || kind === 'other') {
      const t = up([name, part, parent?.en, x.text].join(' '));
      const tags = TAGS.filter(([, re]) => re.test(t)).map(([k]) => k);
      if (tags.length) { row.tags = tags; if (kind === 'other') row.kind = 'map'; }
    }
    rows.push(row);
  }
  return rows;
}

// Причина («why») одна на весь блок — выносим в словарь, чтобы файл не раздувался.
function pack(patch, pages, rows) {
  const why = [], at = new Map();
  for (const r of rows) if (r.why) { const k = r.why; if (!at.has(k)) { at.set(k, why.length); why.push({ en: r.why, ru: r.whyRu }); } r.why = at.get(k); delete r.whyRu; }
  for (const r of rows) for (const k of Object.keys(r)) if (r[k] == null) delete r[k];
  const main = pages.find((p) => /patch-notes/.test(p.slug)) || pages[0];
  return { patch, parser: PARSER, date: (main.date || '').slice(0, 10) || null, url: main.url, urls: pages.map((p) => p.url), count: rows.length, why, rows };
}

// Имена: все слепки ветки (удалённые предметы старых патчей тоже).
function loadNames(repo) {
  const names = new Map();
  const add = (kind, id, en, ru, icon) => { if (en && !names.has(key(en))) names.set(key(en), { kind, id, en, ru: ru || null, icon: icon || null }); };
  const index = JSON.parse(readFileSync(join(repo, 'patches.json'), 'utf8'));
  for (const { patch } of [...index.list].reverse()) for (const [file, kind] of [['champions', 'champion'], ['items', 'item'], ['runes', 'rune']]) {
    const f = join(repo, 'patches', patch, `${file}.json`);
    if (!existsSync(f)) continue;
    for (const [id, x] of Object.entries(JSON.parse(readFileSync(f, 'utf8')))) for (const n of [x.names?.en, x.nameEN, ...(x.aka || [])]) add(kind, id, n, x.names?.ru, kind === 'champion' ? x.nameEN : null);
  }
  for (const [a, b] of [['Nunu & Willump', 'Nunu'], ['Wukong', 'MonkeyKing'], ['Dr. Mundo', 'DrMundo']]) if (names.has(key(b)) && !names.has(key(a))) names.set(key(a), names.get(key(b)));
  for (const s of ['Flash', 'Ignite', 'Smite', 'Ghost', 'Heal', 'Barrier', 'Exhaust', 'Teleport', 'Cleanse']) add('spell', s.toLowerCase(), s, null);
  return { names, index };
}

async function main() {
  const args = process.argv.slice(2), repo = args[0];
  const pagesDir = args.includes('--pages') ? args[args.indexOf('--pages') + 1] : null;
  if (!repo) throw new Error('node patch-notes-archive.mjs <папка ветки> [--pages dir] [--all]');
  const { names, index } = loadNames(repo);
  const file = (p, f = 'notes') => join(repo, 'patches', p, `${f}.json`);
  const read = (f) => (existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null);

  let slugs;
  if (pagesDir) slugs = readdirSync(pagesDir).filter((f) => f.endsWith('.en-us.json')).map((f) => f.replace('.en-us.json', ''));
  else {
    // Карта сайта Riot обновляется раз в несколько дней (7.3i вышел 23.12, а карта от 17.12 его не знала) —
    // свежие патчи добавляем со страницы новостей, где они появляются сразу.
    const re = /\/en-us\/news\/game-updates\/([a-z0-9-]*patch[a-z0-9-]*)/g;
    const fresh = await get(`${BASE}/en-us/news/game-updates/`).catch(() => '');
    slugs = [...new Set([String(await get(`${BASE}/en-us/sitemap_loc.xml`)), String(fresh || '')].flatMap((s) => [...s.matchAll(re)].map((m) => m[1])))];
  }
  slugs = slugs.filter(isNotes);
  if (slugs.length < 100) throw new Error(`в карте сайта Riot только ${slugs.length} страниц — похоже на сбой, архив не трогаю`);

  const byPatch = new Map();
  for (const s of slugs) { const p = patchOf(s); if (p) byPatch.set(p, [...(byPatch.get(p) || []), s]); else console.log(`[!] не понял номер патча: ${s}`); }
  const old = (p) => { const n = read(file(p)); return n && n.parser === PARSER && n.urls.length === byPatch.get(p).length && Date.now() - Date.parse(n.date) > FRESH_DAYS * 864e5; };
  const todo = [...byPatch.keys()].filter((p) => args.includes('--all') || !old(p));
  const failed = [];
  let wrote = 0;
  const one = async (p) => {
    try {
      const pages = [], rows = [], seen = new Set();
      // сначала страница «Patch Notes», статья-превью добавляет только то, чего там нет
      for (const s of byPatch.get(p).sort((a, b) => /patch-notes/.test(b) - /patch-notes/.test(a))) {
        const [en, ru] = pagesDir ? ['en-us', 'ru-ru'].map((l) => read(join(pagesDir, `${s}.${l}.json`))) : await Promise.all([fetchPage(s, 'en-us'), fetchPage(s, 'ru-ru').catch(() => null)]);
        if (!en) throw new Error(`${s} не открылся`);
        pages.push({ slug: s, url: en.url, date: en.date });
        const fresh = parsePage(en, ru, names).filter((r) => !seen.has(key(r.name) + r.line));
        fresh.forEach((r) => seen.add(key(r.name) + r.line));
        rows.push(...fresh);
      }
      const doc = pack(p, pages, rows);
      const prev = read(file(p));
      if (prev && prev.rows.length > 20 && rows.length < prev.rows.length / 2) throw new Error(`строк стало ${rows.length} вместо ${prev.rows.length} — оставляю прежние`);
      if (JSON.stringify(prev) !== JSON.stringify(doc)) { mkdirSync(join(repo, 'patches', p), { recursive: true }); writeFileSync(file(p), JSON.stringify(doc)); wrote++; }
    } catch (e) { failed.push(`${p}: ${e.message}`); }
  };
  for (let i = 0; i < todo.length; i += 4) await Promise.all(todo.slice(i, i + 4).map(one));

  const list = [], mech = [];
  for (const p of [...byPatch.keys()].sort((a, b) => patchKey(a) - patchKey(b))) {
    const n = read(file(p));
    if (!n) continue;
    const counts = {};
    for (const r of n.rows) { const k = r.mode ? 'modes' : r.kind; counts[k] = (counts[k] || 0) + 1; }
    list.push({ patch: p, date: n.date, url: n.url, count: n.count, counts });
    for (const r of n.rows) if (!r.mode && r.tags && (r.kind === 'map' || r.kind === 'spell')) { const { why, ...x } = r; mech.push({ patch: p, date: n.date, ...x }); }
  }
  index.notes = list;
  writeFileSync(join(repo, 'patches.json'), JSON.stringify(index));
  const mf = file(index.current, 'mechanics'), md = { patch: index.current, tags: TAGS.map(([t]) => t), count: mech.length, rows: mech };
  if (JSON.stringify(read(mf)) !== JSON.stringify(md)) writeFileSync(mf, JSON.stringify(md));
  console.log(`✓ патч-ноты: ${list.length} патчей, ${list.reduce((a, x) => a + x.count, 0)} строк, механика карты ${mech.length}; прочитано ${todo.length}, изменилось ${wrote}`);
  if (failed.length) console.log(`::warning::патч-ноты не прочитаны: ${failed.join(' | ')}`);
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) await main();
