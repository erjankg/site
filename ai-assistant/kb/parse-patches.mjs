// Разбирает скачанные патч-ноты (kb/.cache/patches) в записи изменений «было → стало».
//   node kb/parse-patches.mjs  →  kb/out/changes.json, kb/out/patches.json, kb/out/review.json
// Запись = одно изменение одного стата одной сущности в одном патче. Ничего не выдумываем:
// всё, что не удалось уверенно разобрать, уходит в review.json («нужно проверить»).
import { readFileSync, readdirSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = join(HERE, '.cache', 'patches');
const OUT = join(HERE, 'out');
mkdirSync(OUT, { recursive: true });

// ── справочники имён (Tencent-карта ящика + описания предметов сайта) ─────────────
const norm = (s) => String(s || '').toUpperCase().replace(/[’'`´]/g, '').replace(/[^A-Z0-9А-ЯЁ]+/g, '');
const tmFile = join(HERE, '.cache', 'tencent-map.json');
if (!existsSync(tmFile)) throw new Error('нет kb/.cache/tencent-map.json — запусти node kb/build-kb.mjs');
const TM = JSON.parse(readFileSync(tmFile, 'utf8'));
const ITEMS_SITE = JSON.parse(readFileSync(join(HERE, '..', 'src', 'items.json'), 'utf8'));

const NAMES = new Map(); // norm(en) → {kind, key, en, ru}
const addName = (kind, key, en, ru) => { if (en && !NAMES.has(norm(en))) NAMES.set(norm(en), { kind, key, en, ru: ru || null }); };
for (const [id, h] of Object.entries(TM.heroes)) addName('champion', `champion:${id}`, h.en, h.ru);
for (const [id, i] of Object.entries(TM.items)) addName('item', `item:${i.slug || id}`, i.en, i.ru);
for (const [id, r] of Object.entries(TM.runes)) addName('rune', `rune:${r.slug || id}`, r.en, r.ru);
for (const [id, s] of Object.entries(TM.spells)) addName('spell', `spell:${s.slug || id}`, s.en, s.ru);
for (const i of ITEMS_SITE) addName('item', `item:${norm(i.en).toLowerCase()}`, i.en, i.ru);
// имена в патч-нотах, которые пишутся иначе, чем в Tencent
const ALIAS = { NUNUWILLUMP: 'Nunu', WUKONG: 'MonkeyKing' };
// «Garen [Buff]», «[NEW] Malignance», «Garen (Buff)» → чистое имя
export const bareName = (s) => String(s || '').replace(/\[[^\]]*\]|\([^)]*\)/g, '').replace(/^[^:]{2,25}:\s*(?=\S)/, '').trim();
const lookup = (name) => {
  const n = norm(bareName(name));
  return NAMES.get(n) || (ALIAS[n] && NAMES.get(norm(ALIAS[n]))) || null;
};

// ── версия патча и порядок ───────────────────────────────────────────────────────
export function patchOf(slug, title) {
  const t = `${title} ${slug}`;
  let m = t.match(/(\d+)\.(\d+)([a-z]?)\b/i);
  if (m) return `${m[1]}.${m[2]}${m[3].toLowerCase()}`;
  m = slug.match(/patch-notes-(\d)(\d)([a-z]?)$/) || slug.match(/patch-(\d)-(\d)([a-z]?)(?:-|$)/) || slug.match(/patch-(\d)(\d)(?:-|$)/);
  if (m) return `${m[1]}.${m[2]}${(m[3] || '').toLowerCase()}`;
  if (/closed-beta/.test(slug)) return '0.1';
  return null;
}
export const patchKey = (p) => {
  const m = String(p || '').match(/^(\d+)\.(\d+)([a-z]?)$/);
  return m ? +m[1] * 10000 + +m[2] * 100 + (m[3] ? m[3].charCodeAt(0) - 96 : 0) : -1;
};

// ── разделы: куда относится заголовок ──────────────────────────────────────────
const SKIP = /PROMOTION|PRACTICE MODE|TAG DUEL|SKIN|ACCESSOR|EVENT|WILD PASS|FREE.?TO.?PLAY|ROTATION|COLLECTED LEGENDS|LANGUAGE|BUNDLE|STORE|SHOP|RECALL|EMOTE|ICON|BORDER|BAUBLE|WARD SKIN|MISSION|REWARD|SOCIAL|CLIENT|AUDIO|VOICE|LOOK AHEAD|LOOKING AHEAD/;
const MODES = [
  [/AAA ARAM|\bARAM\b/, 'aram'], [/ARENA|(?<!GLACIAL )AUGMENT/, 'arena'], [/BANDLE/, 'bandle'],
  [/UNBOUND FRENZY|URF/, 'urf'], [/GAME ?MODE|NEW MODE/, 'mode'],
];
const SECTION = [
  [/RUNE|^(RESOLVE|DOMINATION|PRECISION|INSPIRATION|SORCERY)\b/, 'rune'], [/SUMMONER SPELL|^SPELLS?$|SMITE/, 'spell'], [/ITEM|BOOT|ENCHANT|^(MAGIC|PHYSICAL|DEFENSE|ATTACK|SUPPORT)$/, 'item'],
  [/RANKED/, 'ranked'],
  [/CHAMPION/, 'champion'],
  [/JUNGLE|TURRET|TOWER|NEXUS|PLATING|DRAGON|BARON|HERALD|MINION|OBJECTIVE|BATTLEFIELD|PACING|TEMPO|RESPAWN|BOUNTY|DURABILITY|DISPLACEMENT|SYSTEM|GAMEPLAY|MAP|EXPERIENCE|GOLD|CONTROL|FEATURE|SETTING/, 'map'],
  [/BUG ?FIX/, 'bugfix'],
];
const sectionOf = (h) => { for (const [re, s] of SECTION) if (re.test(h)) return s; return null; };
const modeOf = (h) => { for (const [re, m] of MODES) if (re.test(h)) return m; return null; };

// ── HTML → поток блоков (заголовки, абзацы, пункты списков с уровнем вложенности) ──
const ENT = { '&nbsp;': ' ', '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&rsquo;': '’', '&lsquo;': '‘', '&ndash;': '–', '&mdash;': '—', '&rarr;': '→', '&hellip;': '…' };
const clean = (s) => s.replace(/<[^>]+>/g, '').replace(/&[a-z#0-9]+;/gi, (e) => ENT[e] ?? ' ').replace(/\s+/g, ' ').trim();

function htmlBlocks(html) {
  const out = [];
  const re = /<(\/?)(h[1-6]|p|li|ul|ol)\b[^>]*>/gi;
  let depth = 0, buf = null, last = 0, m;
  const flush = () => { if (buf) { const text = clean(buf.raw); if (text) out.push({ ...buf, text }); buf = null; } };
  while ((m = re.exec(html))) {
    if (buf) buf.raw += html.slice(last, m.index);
    last = re.lastIndex;
    const close = m[1] === '/', tag = m[2].toLowerCase();
    if (tag === 'ul' || tag === 'ol') { flush(); depth += close ? -1 : 1; continue; }
    if (close) { flush(); continue; }
    flush();
    buf = { kind: tag.startsWith('h') ? 'h' : tag, level: tag.startsWith('h') ? +tag[1] : 0, depth, raw: '' };
  }
  if (buf) buf.raw += html.slice(last);
  flush();
  return out;
}

// ── одна страница → плоский список «пунктов» с контекстом ────────────────────────
function pageItems(page) {
  const items = [];
  const push = (ctx, b) => items.push({ ...ctx, kind: b.kind, depth: b.depth, text: b.text });
  page.blades.forEach((blade, bi) => {
    if (blade.type === 'characterChanges') {
      const head = clean(blade.title || '') || 'CHAMPION CHANGES';
      (blade.characters || []).forEach((c, ci) => {
        const name = clean(c.character?.name || '');
        const why = clean(c.summary?.body || '');
        if (why) items.push({ grp: `b${bi}c${ci}w`, heads: [head], entity: name, part: null, kind: 'why', depth: 0, text: why, forceSection: 'champion' });
        (c.changes || []).forEach((ch, hi) => {
          const part = clean(ch.title || '');
          for (const b of htmlBlocks(ch.description?.body || '')) push({ grp: `b${bi}c${ci}h${hi}`, heads: [head], entity: name, part, forceSection: 'champion' }, b);
        });
      });
      return;
    }
    const bodies = [];
    if (blade.richText?.body) bodies.push({ label: null, body: blade.richText.body });
    for (const g of blade.groups || []) bodies.push({ label: clean(g.label || ''), body: g.content?.body || '' });
    bodies.forEach(({ label, body }, gi) => {
      const heads = label && !/EXPAND|CLICK/i.test(label) ? [label] : [];
      let h = { 2: null, 3: null, 4: null, 5: null };
      for (const b of htmlBlocks(body)) {
        if (b.kind === 'h') {
          const lv = Math.max(2, Math.min(5, b.level));
          h[lv] = b.text; for (let k = lv + 1; k <= 5; k++) h[k] = null;
          continue;
        }
        const hs = [...heads, h[2], h[3], h[4], h[5]].filter(Boolean);
        push({ grp: `b${bi}g${gi}`, heads: hs, entity: null, part: null }, b);
      }
    });
  });
  return items;
}

// ── из заголовков: раздел, режим, сущность, часть ────────────────────────────────
function classify(it) {
  const up = it.heads.map((x) => x.toUpperCase());
  if (up.some((x) => SKIP.test(x))) return null;
  const mode = up.map(modeOf).find(Boolean) || 'rift';
  let section = it.forceSection || null;
  let entity = it.entity, part = it.part;
  if (!entity) {
    // самый нижний заголовок, который не является названием раздела, — сущность
    const ents = it.heads.filter((x) => lookup(x) || !sectionOf(x.toUpperCase()) && !modeOf(x.toUpperCase()) && !/^(NEW|CHANGES?|ADJUSTMENTS?|UPDATES?|OTHER NOTES|EXTRA BITS|GAMEPLAY CHANGES)$/i.test(x));
    for (const x of up) section = section || sectionOf(x);
    const known = [...ents].reverse().find((x) => lookup(x));
    if (known) { entity = bareName(known); const at = ents.indexOf(known); part = ents[at + 1] || null; }
    else if (ents.length) { entity = bareName(section === 'map' || section === 'ranked' ? ents[ents.length - 1] : ents[0]); part = section === 'map' || section === 'ranked' ? null : ents[1] || null; }
    else if (section === 'map' || section === 'ranked') entity = it.heads[it.heads.length - 1] || null;
  }
  if (section === 'bugfix') return null;
  const hit = entity ? lookup(entity) : null;
  if (hit && (!section || section === 'map' || section === hit.kind || section === 'champion')) section = hit.kind;
  return { mode, section: section || (hit ? hit.kind : 'other'), topic: it.heads.join(' > ') || null, entity, entityKey: hit?.key || null, entityRu: hit?.ru || null, part };
}

// «Стат: было → стало»
function splitChange(text) {
  if (!text.includes('→')) return null;
  const m = text.match(/^(.*?)[:：]\s*(.+?)\s*→\s*(.+)$/);
  if (m) return { stat: m[1].trim(), from: m[2].trim(), to: m[3].trim() };
  const k = text.match(/^(.+?)\s*→\s*(.+)$/);
  return k ? { stat: null, from: k[1].trim(), to: k[2].trim() } : null;
}

// ── основной проход ──────────────────────────────────────────────────────────────
const files = readdirSync(SRC).filter((f) => f.endsWith('.en-us.json'));
const changes = [], review = [], patches = [];
const NOW = new Date().toISOString();

for (const f of files) {
  const en = JSON.parse(readFileSync(join(SRC, f), 'utf8'));
  const ruFile = join(SRC, f.replace('.en-us.', '.ru-ru.'));
  const ru = existsSync(ruFile) ? JSON.parse(readFileSync(ruFile, 'utf8')) : null;
  const patch = patchOf(en.slug, en.title);
  const isNotes = /patch-notes|patch-5-1d|gameplay-updates|whats-new/.test(en.slug);
  patches.push({ slug: en.slug, patch, key: patchKey(patch), date: en.date, title: en.title, titleRu: ru?.title || null, url: en.url, urlRu: ru?.url || null, type: isNotes ? 'notes' : 'article' });

  const enItems = pageItems(en);
  const ruItems = ru ? pageItems(ru) : [];
  // русский текст берём по позиции, только если структура страниц совпала один в один
  // русскую пару ищем внутри одной и той же группы (блок / чемпион / умение): совпало число и вид пунктов — берём по порядку
  const ruPair = new Array(enItems.length).fill(null);
  const groups = (arr) => arr.reduce((m, it, i) => ((m[it.grp] ||= []).push(i), m), {});
  const gEn = groups(enItems), gRu = groups(ruItems);
  for (const [g, ei] of Object.entries(gEn)) {
    const ri = gRu[g];
    if (!ri) continue;
    const same = (a, b) => a.length === b.length && a.every((x, k) => enItems[x].kind === ruItems[b[k]].kind);
    if (same(ei, ri)) { ei.forEach((x, k) => (ruPair[x] = ruItems[ri[k]])); continue; }
    const el = ei.filter((x) => enItems[x].kind === 'li'), rl = ri.filter((x) => ruItems[x].kind === 'li');
    if (el.length === rl.length) el.forEach((x, k) => (ruPair[x] = ruItems[rl[k]]));
  }

  let lastWhy = null, lastParent = null, lastParentRu = null, lastEntity = null, sub = null, lastGrp = null, n = 0;
  // короткий абзац без точки («Base Stats», «Infinity:», «SMITE») — это подзаголовок, а не причина
  const isSubHead = (t) => t.length <= 45 && !/[.!?]$/.test(t) && !t.includes('→');
  enItems.forEach((it, i) => {
    if (it.grp !== lastGrp) { sub = null; lastGrp = it.grp; }
    const c = classify(it);
    if (!c) return;
    if (c.entity !== lastEntity) { lastWhy = null; lastParent = null; lastEntity = c.entity; sub = null; }
    const ruIt = ruPair[i];
    const ruText = ruIt ? ruIt.text : null;
    if (it.kind === 'p' && isSubHead(it.text)) { sub = { en: it.text.replace(/:$/, ''), ru: ruText?.replace(/:$/, '') || null }; return; }
    if (it.kind === 'why' || (it.kind === 'p' && !it.text.includes('→'))) { lastWhy = { en: it.text, ru: ruText }; return; }
    if (sub && !c.entity) {
      const hit = lookup(sub.en);
      c.entity = bareName(sub.en); c.entityKey = hit?.key || null; c.entityRu = hit?.ru || sub.ru;
      if (hit) c.section = hit.kind;
    } else if (sub && !c.part) c.part = sub.en;
    if (it.kind !== 'li') return;
    const ch = splitChange(it.text);
    if (it.depth <= 1) { lastParent = it.text; lastParentRu = ruText; }
    const rec = {
      id: `${en.slug}#${n++}`,
      patch, patchKey: patchKey(patch), date: en.date, source: 'official', sourceType: isNotes ? 'patch-notes' : 'dev-article',
      url: en.url, mode: c.mode, section: c.section, topic: c.topic, entity: c.entity, entityKey: c.entityKey, entityRu: c.entityRu,
      part: c.part, partRu: ruIt && c.part === it.part ? ruIt.part || null : sub && c.part === sub.en ? sub.ru : null, stat: ch?.stat ?? null, from: ch?.from ?? null, to: ch?.to ?? null,
      text: it.text, textRu: ruText, parent: it.depth > 1 ? lastParent : null, parentRu: it.depth > 1 ? lastParentRu : null,
      why: lastWhy?.en || null, whyRu: lastWhy?.ru || null,
      confidence: ch ? 'official' : 'official-text',
    };
    // общие правки «для всех стрелков/всех чемпионов» — это механика, а не конкретный чемпион
    if (rec.section === 'champion' && !rec.entityKey && /SYSTEM|ALL CHAMPIONS|CLASS|DURABILITY|BASE STATS/i.test(rec.topic || '')) {
      rec.section = 'map'; rec.entity = (rec.topic || '').split(' > ').pop(); rec.entityRu = null;
    }
    changes.push(rec);
    // что робот сам не понял — Эржану на проверку
    const reasons = [];
    if (['champion', 'item', 'rune', 'spell'].includes(rec.section) && !rec.entityKey) reasons.push(rec.entity ? 'имени нет в нашей базе (удалённый предмет/старое название?)' : 'не понял, к чему относится');
    if (reasons.length && rec.mode === 'rift') review.push({ id: rec.id, patch, why: reasons.join('; '), heads: it.heads, entity: rec.entity, text: rec.text, url: en.url });
  });
}

patches.sort((a, b) => a.key - b.key || String(a.date).localeCompare(String(b.date)));
changes.sort((a, b) => a.patchKey - b.patchKey || a.id.localeCompare(b.id, undefined, { numeric: true }));
writeFileSync(join(OUT, 'changes.json'), JSON.stringify({ built: NOW, count: changes.length, changes }));
writeFileSync(join(OUT, 'patches.json'), JSON.stringify({ built: NOW, patches }, null, 1));
writeFileSync(join(OUT, 'review.json'), JSON.stringify({ built: NOW, count: review.length, review }, null, 1));

const by = (k) => changes.reduce((a, c) => ((a[c[k]] = (a[c[k]] || 0) + 1), a), {});
console.log(`Патчей/статей: ${patches.length}, изменений: ${changes.length}, с «было→стало»: ${changes.filter((c) => c.from).length}`);
console.log('по разделам:', by('section'));
console.log('по режимам:', by('mode'));
console.log(`с русским текстом: ${changes.filter((c) => c.textRu).length}`);
console.log(`нужно проверить (обычная карта): ${review.length}`);
