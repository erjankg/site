// ───────────────────────────────────────────────────────────────────────────
// СРАВНИТЕЛЬ двух слепков патча (build-patch-snapshot.mjs) → список изменений
// «было → стало» с типом: buff / nerf / adjust / new / removed.
//
// Тип числа определяется автоматически: больше урона/статов = buff, больше
// перезарядки/стоимости/цены = nerf. Изменился только текст (без чисел) →
// adjust + needsReview (робот не понял сам — смотрит человек).
//
// Использование как модуль:  import { diffSnapshots } from './diff-patch-snapshots.mjs'
// Из консоли:  node data-pipeline/diff-patch-snapshots.mjs <старый_слепок_dir> <новый_dir>
// ───────────────────────────────────────────────────────────────────────────
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

// Меньше = лучше для игрока, который этим владеет.
const LOWER_BETTER = /(^|_)(cd|cost|price)$|冷却|消耗|cd$/i;
const CHAMP_STAT_LABEL = {
  AD_Base: 'атака', AD_Growth: 'атака за уровень', HP_Base: 'здоровье', HP_Growth: 'здоровье за уровень',
  Mana_Base: 'мана', Mana_Growth: 'мана за уровень', Armor_Base: 'броня', Armor_Growth: 'броня за уровень',
  MR_Base: 'сопр. магии', MR_Growth: 'сопр. магии за уровень', Range_Base: 'дальность атаки',
  AS_Base: 'скорость атаки', AS_Growth: 'скорость атаки за уровень', MS_Base: 'скорость передвижения',
  HPRegen_Base: 'реген здоровья', HPRegen_Growth: 'реген здоровья за уровень',
  MPRegen_Base: 'реген маны', MPRegen_Growth: 'реген маны за уровень',
};
const SLOT = { passive: 'Пассивка', q: 'Q', w: 'W', e: 'E', r: 'R' };

const toNum = (v) => {
  const n = parseFloat(String(v).replace('%', ''));
  return Number.isFinite(n) ? n : null;
};
function dirOf(field, before, after) {
  const a = toNum(before), b = toNum(after);
  if (a == null || b == null || a === b) return 'adjust';
  const up = b > a;
  return LOWER_BETTER.test(field) ? (up ? 'nerf' : 'buff') : (up ? 'buff' : 'nerf');
}
function rollup(changes) {
  const set = new Set(changes.map((c) => c.dir));
  if (set.size === 1) return [...set][0];
  return 'adjust';
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function diffChampion(a, b) {
  const out = [];
  for (const k of new Set([...Object.keys(a.stats || {}), ...Object.keys(b.stats || {})])) {
    const x = a.stats?.[k], y = b.stats?.[k];
    if (x !== y) out.push({ field: k, label: CHAMP_STAT_LABEL[k] || k, before: x ?? null, after: y ?? null, dir: dirOf(k, x, y) });
  }
  const bySlot = (c) => Object.fromEntries((c.spells || []).map((s) => [s.slot, s]));
  const A = bySlot(a), B = bySlot(b);
  for (const slot of new Set([...Object.keys(A), ...Object.keys(B)])) {
    const s1 = A[slot], s2 = B[slot];
    if (!s1 || !s2) continue;
    const label = SLOT[slot] || slot;
    if (s1.cd !== s2.cd) out.push({ field: `${slot}.cd`, label: `${label}: перезарядка`, before: s1.cd, after: s2.cd, dir: dirOf('cd', s1.cd, s2.cd) });
    if (s1.cost !== s2.cost) out.push({ field: `${slot}.cost`, label: `${label}: стоимость`, before: s1.cost, after: s2.cost, dir: dirOf('cost', s1.cost, s2.cost) });
    const V1 = Object.fromEntries((s1.vars || []).map((v) => [v.type, v.ranks]));
    const V2 = Object.fromEntries((s2.vars || []).map((v) => [v.type, v.ranks]));
    let numeric = false;
    for (const t of new Set([...Object.keys(V1), ...Object.keys(V2)])) {
      if (same(V1[t], V2[t])) continue;
      numeric = true;
      const r1 = V1[t] || [], r2 = V2[t] || [];
      const dirs = r2.map((v, i) => dirOf(t, r1[i], v)).filter((d) => d !== 'adjust');
      const dir = dirs.length && dirs.every((d) => d === dirs[0]) ? dirs[0] : 'adjust';
      out.push({ field: `${slot}.${t}`, label: `${label}: ${t}`, before: r1.join('/'), after: r2.join('/'), dir });
    }
    if (!numeric && !same(s1.textCN, s2.textCN)) {
      out.push({ field: `${slot}.text`, label: `${label}: описание`, before: s1.textCN.at(-1), after: s2.textCN.at(-1), dir: 'adjust', needsReview: true });
    }
  }
  return out;
}

function diffItem(a, b) {
  const out = [];
  if (a.price !== b.price) out.push({ field: 'price', label: 'цена', before: a.price, after: b.price, dir: dirOf('price', a.price, b.price) });
  for (const k of new Set([...Object.keys(a.stats || {}), ...Object.keys(b.stats || {})])) {
    const x = a.stats?.[k] ?? 0, y = b.stats?.[k] ?? 0;
    if (x !== y) out.push({ field: `stats.${k}`, label: k, before: x, after: y, dir: dirOf(k, x, y) });
  }
  if (!same(a.from, b.from)) out.push({ field: 'from', label: 'сборка', before: a.from, after: b.from, dir: 'adjust' });
  const passive = (t) => String(t || '').split(/\n\s*\n/).slice(1).join('\n').trim();
  if (passive(a.textCN) !== passive(b.textCN)) {
    out.push({ field: 'text', label: 'пассивка/описание', before: passive(a.textCN), after: passive(b.textCN), dir: 'adjust', needsReview: true });
  }
  return out;
}

function diffRune(a, b) {
  const out = [];
  if (a.path !== b.path || a.kind !== b.kind) out.push({ field: 'path', label: 'ветка', before: `${a.path}/${a.kind}`, after: `${b.path}/${b.kind}`, dir: 'adjust' });
  if (a.textCN !== b.textCN) out.push({ field: 'text', label: 'описание', before: a.textCN, after: b.textCN, dir: 'adjust', needsReview: true });
  return out;
}

function diffGroup(kind, A, B, fn) {
  const res = [];
  for (const id of new Set([...Object.keys(A), ...Object.keys(B)])) {
    const a = A[id], b = B[id];
    const ref = b || a;
    const base = { kind, id, names: ref.names || null, nameEN: ref.nameEN || ref.names?.en || null, nameCN: ref.nameCN || null };
    if (!a) { res.push({ ...base, type: 'new', changes: [] }); continue; }
    if (!b) { res.push({ ...base, type: 'removed', changes: [] }); continue; }
    const changes = fn(a, b);
    if (!changes.length) continue;
    res.push({ ...base, type: rollup(changes), needsReview: changes.some((c) => c.needsReview) || undefined, changes });
  }
  return res;
}

export function diffSnapshots(old, cur) {
  // Раздел сравниваем, только если он есть в ОБОИХ слепках (архив бывает неполным).
  const both = (g) => old[g] && cur[g];
  const entries = [
    ...(both('champions') ? diffGroup('champion', old.champions, cur.champions, diffChampion) : []),
    ...(both('items') ? diffGroup('item', old.items, cur.items, diffItem) : []),
    ...(both('runes') ? diffGroup('rune', old.runes, cur.runes, diffRune) : []),
  ];
  const compared = ['champions', 'items', 'runes'].filter(both);
  const count = (t) => entries.filter((e) => e.type === t).length;
  return {
    from: old.meta?.patch ?? null,
    to: cur.meta?.patch ?? null,
    built: new Date().toISOString(),
    compared,
    summary: { buff: count('buff'), nerf: count('nerf'), adjust: count('adjust'), new: count('new'), removed: count('removed'), needsReview: entries.filter((e) => e.needsReview).length },
    entries,
  };
}

export function loadSnapshot(dir) {
  const r = (f) => (existsSync(join(dir, f)) ? JSON.parse(readFileSync(join(dir, f), 'utf8')) : null);
  return { meta: r('meta.json'), champions: r('champions.json'), items: r('items.json'), runes: r('runes.json') };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const [a, b] = process.argv.slice(2);
  if (!a || !b) { console.error('node diff-patch-snapshots.mjs <старый_dir> <новый_dir>'); process.exit(1); }
  const d = diffSnapshots(loadSnapshot(a), loadSnapshot(b));
  console.log(JSON.stringify(d.summary));
  for (const e of d.entries.slice(0, 40)) console.log(e.kind, e.nameEN || e.nameCN, e.type, e.changes.map((c) => `${c.label}: ${JSON.stringify(c.before)}→${JSON.stringify(c.after)}`).join('; ').slice(0, 200));
}
