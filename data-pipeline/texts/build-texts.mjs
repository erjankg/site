// Описания предметов, рун и умений на ru/en из живых данных Tencent + словаря переводов.
//   node data-pipeline/texts/build-texts.mjs <папка патча: items.json, runes.json, champions.json> [выход texts.json]
// Пишет texts.json (то, что читает сайт) и texts-todo.json рядом (китайские абзацы без перевода — их надо добавить в dict.json).
// Абзац без перевода не теряется: в texts.json он лежит китайским текстом с пометкой, чтобы сайт мог его скрыть.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const [dirArg, outArg] = process.argv.slice(2);
if (!dirArg) { console.error('нужна папка патча'); process.exit(1); }
const DIR = resolve(dirArg), OUT = resolve(outArg || join(DIR, 'texts.json'));
const read = (f) => JSON.parse(readFileSync(join(DIR, f), 'utf8'));
const dict = JSON.parse(readFileSync(join(HERE, 'dict.json'), 'utf8')).dict;
const spellDict = existsSync(join(HERE, 'spells.json')) ? JSON.parse(readFileSync(join(HERE, 'spells.json'), 'utf8')).dict : {};

const todo = new Map(); // cn → где встретился
const STAT_LINE = /^\S+ \+[\d.]+%? .+$/; // «法术强度 +20 法术强度» — статы сайт рисует сам из stats
const fill = (s) => s.replace(/\{\d\}/g, '?'); // у Tencent не заполнены числа в {0} — честно «?»
function tr(cn, where, d = dict) {
  const t = d[cn];
  if (t) return { ru: fill(t.ru), en: fill(t.en) };
  todo.set(cn, where);
  return null;
}
const paras = (text) => (text || '').split(/\n+/).map((s) => s.trim()).filter(Boolean);

// Правки Riot к пассивкам, которых ещё нет в тексте Tencent (status textOnly): «было» → «стало» прямо в описании.
// Меняем, только если старое число стоит в ru и en ровно один раз — иначе не трогаем.
const numRe = (t) => new RegExp(`(?<![\\d.,–-])${t.replace(/[.]/g, '[.,]')}(?![\\d–%-]|[.,]\\d)`, 'g');
const numsOf = (t) => [...String(t).replace(/\s*[-–~]\s*/g, '–').matchAll(/\d+(?:\.\d+)?%?(?:–\d+(?:\.\d+)?%?)?/g)].map((m) => m[0]);
function patchText(x, ru, en) {
  for (const r of x.riot || []) {
    if (r.status !== 'textOnly' || r.before == null || r.after == null) continue;
    const b = numsOf(r.before), a = numsOf(r.after);
    if (!b.length || b.length !== a.length) continue;
    const pairs = b.map((v, i) => [v, a[i]]).filter(([v, w]) => v !== w);
    const one = (l, v) => l.join('\n').match(numRe(v))?.length === 1;
    if (!pairs.every(([v]) => one(ru, v) && one(en, v))) continue;
    for (const [v, w] of pairs) {
      ru.forEach((s, i) => { ru[i] = s.replace(numRe(v), () => w.replace(/\./g, ',')); });
      en.forEach((s, i) => { en[i] = s.replace(numRe(v), () => w); });
    }
  }
}

// Предметы: только абзацы эффектов (строки статов пропускаем)
const items = {};
for (const x of Object.values(read('items.json'))) {
  const ru = [], en = []; let missing = 0;
  for (const p of paras(x.textCN)) {
    if (STAT_LINE.test(p) && p.length < 30) continue;
    const t = tr(p, `item ${x.id} ${x.names?.ru || ''}`);
    if (t) { ru.push(t.ru); en.push(t.en); } else missing++;
  }
  patchText(x, ru, en);
  items[x.id] = { ru, en, ...(missing ? { missing } : {}) };
}

// Руны: короткое описание + полное
const runes = {};
for (const x of Object.values(read('runes.json'))) {
  const s = x.shortCN ? tr(x.shortCN.trim(), `rune ${x.id} ${x.names?.ru || ''}`) : null;
  const ru = [], en = []; let missing = 0;
  for (const p of paras(x.textCN)) {
    const t = tr(p, `rune ${x.id} ${x.names?.ru || ''}`);
    if (t) { ru.push(t.ru); en.push(t.en); } else missing++;
  }
  patchText(x, ru, en);
  runes[x.id] = { short: s, ru, en, ...(missing || (x.shortCN && !s) ? { missing: missing + (x.shortCN && !s ? 1 : 0) } : {}) };
}

// Умения: тексты по рангам сводим в один шаблон «40/80/120/160» — его и переводим
export function spellTemplate(texts) {
  const t = (texts || []).filter(Boolean);
  if (!t.length) return '';
  const toks = t.map((x) => x.split(/(\d+(?:\.\d+)?)/));
  const base = toks[0];
  if (!toks.every((k) => k.length === base.length)) return t[t.length - 1];
  return base.map((p, i) => (i % 2 && new Set(toks.map((k) => k[i])).size > 1 ? toks.map((k) => k[i]).join('/') : p)).join('').trim();
}
const champions = existsSync(join(DIR, 'champions.json')) ? Object.values(read('champions.json')) : [];
const spells = {};
let spellTotal = 0, spellDone = 0;
for (const c of champions) {
  const bySlot = {};
  for (const s of c.spells || []) {
    const cn = spellTemplate(s.textCN);
    if (!cn) continue;
    spellTotal++;
    const t = tr(cn, `spell ${c.id} ${c.nameEN} ${s.slot}`, spellDict);
    if (t) spellDone++;
    bySlot[s.slot] = t ? { ru: t.ru, en: t.en } : { missing: true };
  }
  spells[c.id] = bySlot;
}

const out = { built: new Date().toISOString(), note: 'Описания на ru/en. Статы предметов — в items.json (stats). missing — сколько абзацев ещё без перевода (показываются после следующего обновления словаря).', items, runes, spells };
writeFileSync(OUT, JSON.stringify(out));
const todoOut = [...todo].map(([cn, where]) => ({ where, cn }));
writeFileSync(join(dirname(OUT), 'texts-todo.json'), JSON.stringify({ count: todoOut.length, todo: todoOut }, null, 1));
const n = (o) => Object.values(o).filter((v) => !v.missing).length;
console.log(`texts.json: предметы ${n(items)}/${Object.keys(items).length} · руны ${n(runes)}/${Object.keys(runes).length} · умения ${spellDone}/${spellTotal} · без перевода абзацев: ${todoOut.length}`);
