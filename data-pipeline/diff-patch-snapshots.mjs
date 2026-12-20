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
export const VAR_LABEL = {
  cd: 'перезарядка', MP: 'стоимость', Resource: 'стоимость', HP: 'здоровье', 基础伤害: 'базовый урон', 二段基础伤害: 'базовый урон второй части',
  首次基础伤害: 'базовый урон первого удара', 最低伤害: 'минимальный урон', 最大基础伤害: 'максимальный базовый урон', 最大伤害: 'максимальный урон',
  额外伤害: 'доп. урон', 强化伤害: 'усиленный урон', 真实伤害: 'чистый урон', 每秒伤害: 'урон в секунду', 伤害比例: 'доля урона', 小兵伤害: 'урон миньонам',
  对野怪最大伤害: 'максимальный урон монстрам', 引爆伤害: 'урон от взрыва', 暴击伤害率: 'крит. урон', 攻击系数: 'доля силы атаки', 额外攻击系数: 'доля доп. силы атаки',
  法强系数: 'доля силы умений', 额外法强系数: 'доля доп. силы умений', 最大生命值系数: 'доля макс. здоровья', 移速降低: 'замедление', 移速降低时间: 'время замедления',
  移速加成: 'ускорение', 护盾: 'щит', 强化护盾: 'усиленный щит', 回复: 'лечение', 法力恢复: 'восстановление маны', 攻速加成: 'скорость атаки', 攻速降低: 'снижение скорости атаки',
  持续时间: 'длительность', 充能时间: 'время накопления заряда', 冷却时间: 'перезарядка', 禁锢时长: 'время обездвиживания', 眩晕时间: 'время оглушения', 魅惑时长: 'время очарования',
  恐惧时长: 'время страха', 沉默时长: 'время безмолвия', 击飞时间: 'время подбрасывания', 生命值: 'здоровье', 额外生命值: 'доп. здоровье', 最大生命值: 'макс. здоровье',
  目标最大生命值: 'доля макс. здоровья цели', 双抗提升: 'броня и сопр. магии', 护甲提升: 'броня', 魔法抗性提升: 'сопр. магии', 护甲降低: 'снижение брони', 魔抗降低: 'снижение сопр. магии',
  护甲穿透: 'пробивание брони', 伤害减免: 'снижение получаемого урона', 减伤比例: 'снижение получаемого урона', 额外攻击力: 'доп. сила атаки', 攻击提升: 'сила атаки',
  攻击距离: 'дальность атаки', 攻击距离提升: 'дальность атаки',
};
// Незнакомая китайская подпись на экран не попадает
const varLabel = (t) => VAR_LABEL[t] || (/[\u4e00-\u9fff]/.test(t) ? 'значение' : t);
const STAT_RU = { ad: 'силы атаки', bonusAd: 'доп. силы атаки', ap: 'силы умений', maxHp: 'макс. здоровья', bonusHp: 'доп. здоровья', armor: 'брони', bonusArmor: 'доп. брони', mr: 'сопр. магии', bonusMr: 'доп. сопр. магии', maxMana: 'макс. маны', targetMaxHp: 'макс. здоровья цели', targetMissingHp: 'недостающего здоровья цели', targetCurrentHp: 'текущего здоровья цели' };
const KIND_RU = { damage: 'урон', heal: 'лечение', shield: 'щит', value: 'значение' };
const ranks = (l) => (l.every((x) => x === l[0]) ? `${l[0]}` : l.join('/'));
// j-й компонент формулы по всем рангам → «50/85/120/155 + 30% силы умений»; null — разобран не полностью
function formulaAt(sp, j) {
  const col = (sp.formulas || []).map((f) => f[j]);
  if (!col.length || col.some((c) => !c || c.unknown || c.basePct != null || c.ratios.length !== col[0].ratios.length || c.kind !== col[0].kind)) return null;
  const sum = (f) => col.reduce((a, c) => a + f(c), 0);
  const bits = [];
  if (col.some((c) => c.base)) bits.push(ranks(col.map((c) => c.base || 0)));
  col[0].ratios.forEach((r, k) => bits.push(`${ranks(col.map((c) => c.ratios[k].pct))}% ${STAT_RU[r.stat] || r.stat}`));
  return { kind: col[0].kind, shape: col[0].ratios.map((r) => r.stat).join(), text: bits.join(' + '), parts: [sum((c) => c.base || 0), ...col[0].ratios.map((_, k) => sum((c) => c.ratios[k].pct))] };
}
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
    const has = (t) => [s1, s2].every((s) => (s.vars || []).some((v) => v.type === t));
    // перезарядка и стоимость по рангам есть в vars — второй раз одним числом не повторяем
    if (s1.cd !== s2.cd && !has('cd')) out.push({ field: `${slot}.cd`, label: `${label}: перезарядка`, before: s1.cd, after: s2.cd, dir: dirOf('cd', s1.cd, s2.cd) });
    if (s1.cost !== s2.cost && !has('MP')) out.push({ field: `${slot}.cost`, label: `${label}: стоимость`, before: s1.cost, after: s2.cost, dir: dirOf('cost', s1.cost, s2.cost) });
    const V1 = Object.fromEntries((s1.vars || []).map((v) => [v.type, v.ranks]));
    const V2 = Object.fromEntries((s2.vars || []).map((v) => [v.type, v.ranks]));
    const own = Object.fromEntries([...(s1.vars || []), ...(s2.vars || [])].filter((v) => v.label).map((v) => [v.type, v.label])); // подписи чисел из нот Riot
    let numeric = false;
    for (const t of new Set([...Object.keys(V1), ...Object.keys(V2)])) {
      if (same(V1[t], V2[t])) continue;
      numeric = true;
      const r1 = V1[t] || [], r2 = V2[t] || [];
      const dirs = r2.map((v, i) => dirOf(t, r1[i], v)).filter((d) => d !== 'adjust');
      const dir = dirs.length && dirs.every((d) => d === dirs[0]) ? dirs[0] : 'adjust';
      out.push({ field: `${slot}.${t}`, label: `${label}: ${own[t] || varLabel(t)}`, before: r1.length ? ranks(r1) : '', after: r2.length ? ranks(r2) : '', dir });
    }
    // Формулы: числа вместе с коэффициентами (у vars коэффициентов нет)
    const width = Math.min(...[s1, s2].map((s) => Math.max(0, ...(s.formulas || []).map((f) => f.length))));
    for (let j = 0; j < width; j++) {
      const f1 = formulaAt(s1, j), f2 = formulaAt(s2, j);
      if (!f1 || !f2 || f1.kind !== f2.kind || f1.text === f2.text) continue;
      numeric = true;
      const dirs = f1.shape === f2.shape ? [...new Set(f1.parts.map((x, i) => Math.sign(f2.parts[i] - x)).filter(Boolean))] : [];
      out.push({ field: `${slot}.formula${j}`, label: `${label}: ${KIND_RU[f1.kind] || f1.kind}`, before: f1.text, after: f2.text, base: f1.parts.length > 0 ? f1.text.split(' + ')[0] : null, dir: dirs.length === 1 ? (dirs[0] > 0 ? 'buff' : 'nerf') : 'adjust' });
    }
    // «базовый урон» из vars уже виден внутри строки формулы — не повторяем
    for (let i = out.length - 1; i >= 0; i--) if (out[i].field.startsWith(`${slot}.`) && !/formula\d/.test(out[i].field) && out.some((x) => x.base && x.field.startsWith(`${slot}.formula`) && x.base === out[i].before)) out.splice(i, 1);
    for (const x of out) delete x.base;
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
