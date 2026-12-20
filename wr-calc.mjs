// ───────────────────────────────────────────────────────────────────────────
// СЧЁТЧИК Wild Rift — один файл, без зависимостей: работает в браузере (сайт),
// в Cloudflare Worker (ИИ-помощник) и в Node. Данные — слепки патчей
// /data/patches/<версия>/{champions,items}.json (build-patch-snapshot.mjs).
//
// Что умеет:
//   statsAt(champ, level, items)           — статы на уровне 1–15 + предметы
//   spellTable(champ, {level, items, target}) — цифры каждого умения по рангам
//   compare(a, b)                          — «он же до/после»: строки с разницей
//     a, b = { champ, level, items:[объекты предметов], target? }
//     Чемп vs он же:     a.champ = Гарен 7.2, b.champ = Гарен 7.3, items одинаковые.
//     Предмет vs он же:  champ одинаковый, items[i] = предмет из 7.2 / из 7.3.
//
// Честность: компонент с непонятной частью формулы (unknown) или зависящий от
// цели без заданной цели → value:null («не посчитано»), а не выдуманное число.
// Пассивки предметов и руны: числа берутся из effects (history.json, effects.mjs) и считаются
// на выбранном чемпионе → result.passives. Без effects пассивка остаётся в notModeled.
//   rewind(entity, undo, patch) — какой была сущность на старом патче (history.json).
// ───────────────────────────────────────────────────────────────────────────

// Кривая роста Wild Rift (Tencent growthfix, одна на всех): уровень L добавляет GF[L-1] × прирост.
export const GROWTH_FACTORS = [0, 0.74, 0.78, 0.82, 0.86, 0.90, 0.94, 0.98, 1.02, 1.06, 1.10, 1.14, 1.18, 1.22, 1.26];
export const MAX_LEVEL = 15;
const growthAt = (level) => GROWTH_FACTORS.slice(1, Math.max(1, Math.min(MAX_LEVEL, level))).reduce((a, b) => a + b, 0);

const ITEM_KEYS = ['hp', 'ad', 'ap', 'armor', 'mr', 'mana', 'haste', 'critPct', 'armorPen', 'armorPenPct',
  'magicPen', 'magicPenPct', 'attackSpeedPct', 'moveSpeed', 'moveSpeedPct', 'lifestealPct', 'spellVampPct', 'tenacityPct'];

export const STAT_LABEL = {
  maxHp: 'Здоровье', ad: 'Сила атаки', bonusAd: 'Доп. сила атаки', ap: 'Сила умений', armor: 'Броня', mr: 'Сопр. магии',
  maxMana: 'Мана', haste: 'Ускорение умений', critPct: 'Шанс крита, %', armorPen: 'Пробивание брони', armorPenPct: 'Пробивание брони, %',
  magicPen: 'Магическое пробивание', magicPenPct: 'Магическое пробивание, %', ms: 'Скорость передвижения',
  attackSpeed: 'Скорость атаки', range: 'Дальность атаки', critDmg: 'Крит. урон, %', hpRegen: 'Восст. здоровья', mpRegen: 'Восст. маны',
  attackSpeedPct: 'Доп. скорость атаки, %', lifestealPct: 'Вампиризм, %', spellVampPct: 'Вампиризм умений, %', tenacityPct: 'Стойкость, %',
};
// у этих статов меньше — лучше (для подсветки зелёным/красным)
const LOWER_BETTER = new Set(['cd', 'cost']);

// «Rabadon»: «法术强度增加30%» — единственная пассивка, которая прямо меняет цифры умений.
function apAmpPct(item) {
  const m = String(item?.textCN || '').match(/法术强度增加(\d+(?:\.\d+)?)%/);
  return m ? +m[1] : 0;
}
const hasPassive = (item) => String(item?.textCN || '').split(/\n\s*\n/).slice(1).join('').trim().length > 0;

export function statsAt(champ, level = 1, items = []) {
  const s = champ?.stats || {};
  const g = growthAt(level);
  const lin = (b, gr) => (s[b] || 0) + (s[gr] || 0) * g;
  const bonus = Object.fromEntries(ITEM_KEYS.map((k) => [k, 0]));
  for (const it of items) for (const k of ITEM_KEYS) bonus[k] += it?.stats?.[k] || 0;
  const gains = items.flatMap((it) => it?.effects?.gains || []);
  const flat = (to) => gains.filter((g) => g.to === to && g.flat).reduce((a, g) => a + g.flat, 0);
  const amp = items.reduce((a, it) => a + (it?.effects ? 0 : apAmpPct(it)), 0) + flat('apAmp');
  const regen = (k) => items.reduce((a, it) => a + (it?.stats?.[k] || 0), 0);
  const baseHp = lin('HP_Base', 'HP_Growth'), baseAd = lin('AD_Base', 'AD_Growth');
  const baseArmor = lin('Armor_Base', 'Armor_Growth'), baseMr = lin('MR_Base', 'MR_Growth');
  const baseMs = s.MS_Base || 0;
  // постоянные прибавки пассивок: «2% макс. маны → сила атаки», «50% базовой атаки → доп. атака»
  const maxMana = lin('Mana_Base', 'Mana_Growth') + bonus.mana;
  const share = (to, src) => gains.filter((g) => g.to === to && g.stat && g.stat in src).reduce((a, g) => a + (src[g.stat] * g.pct) / 100, 0);
  bonus.hp += share('hp', { maxMana });
  bonus.ad += share('ad', { maxMana, baseAd, bonusHp: bonus.hp });
  bonus.ap += share('ap', { maxMana, baseAd, bonusHp: bonus.hp });
  bonus.armorPen += flat('armorPen');
  // официальная формула 7.3: база + коэффициент × (стартовый бонус + прирост × кривая + предметы); s.AS = [коэфф., база, бонус, прирост]
  const asPct = (s.AS ? (s.AS[2] + s.AS[3] * g) * 100 : 0) + bonus.attackSpeedPct;
  return {
    level,
    attackSpeed: s.AS ? s.AS[1] + (s.AS[0] * asPct) / 100 : null,
    range: s.Range ?? s.Range_Base ?? null,
    maxHp: baseHp + bonus.hp, bonusHp: bonus.hp, baseHp, baseAd,
    ad: baseAd + bonus.ad, bonusAd: bonus.ad,
    ap: bonus.ap * (1 + amp / 100),
    armor: baseArmor + bonus.armor, bonusArmor: bonus.armor,
    mr: baseMr + bonus.mr, bonusMr: bonus.mr,
    maxMana,
    critDmg: (s.CritDmg || 200) + flat('critDmg'),
    hpRegen: lin('HPRegen_Base', 'HPRegen_Growth') * (1 + regen('hpRegenPct') / 100),
    mpRegen: lin('MPRegen_Base', 'MPRegen_Growth') * (1 + regen('manaRegenPct') / 100),
    bonusAsPct: asPct, asPct,
    haste: bonus.haste, critPct: Math.min(100, bonus.critPct),
    armorPen: bonus.armorPen, armorPenPct: bonus.armorPenPct, magicPen: bonus.magicPen, magicPenPct: bonus.magicPenPct,
    ms: (baseMs + bonus.moveSpeed) * (1 + bonus.moveSpeedPct / 100), bonusMs: bonus.moveSpeed,
    attackSpeedPct: bonus.attackSpeedPct, lifestealPct: bonus.lifestealPct, spellVampPct: bonus.spellVampPct, tenacityPct: bonus.tenacityPct,
  };
}

const TARGET_STATS = new Set(['targetMaxHp', 'targetMissingHp', 'targetCurrentHp']);
const SELF_HIDDEN = new Set(['missingHp']); // недостающее здоровье: зависит от боя
export const OF_RU = {
  targetMaxHp: 'макс. здоровья цели', targetMissingHp: 'недостающего здоровья цели', targetCurrentHp: 'текущего здоровья цели', missingHp: 'недостающего здоровья',
  maxTarget: 'макс. здоровья цели', missingTarget: 'недостающего здоровья цели', currentTarget: 'текущего здоровья цели',
  maxSelf: 'своего макс. здоровья', missingSelf: 'своего недостающего здоровья', currentSelf: 'своего текущего здоровья', dealt: 'нанесённого урона',
};
// число, которое растёт с уровнем: [на 1 ур., на 15 ур.]
const byLevel = (range, level) => range[0] + ((range[1] - range[0]) * (Math.max(1, Math.min(MAX_LEVEL, level)) - 1)) / (MAX_LEVEL - 1);

// Один компонент формулы → число (или null, если честно посчитать нельзя).
// shares — доли здоровья цели, которые без самой цели в одно число не складываются: [{ of, pct }].
export function evalComponent(c, stats, target = null) {
  if (c.hide) return { value: null, why: 'скрыто' };
  if (c.unknown || c.basePct != null) return { value: null, why: c.unknown ? 'непонятная часть формулы' : 'процент от величины из текста' };
  const level = stats.level || 1;
  if (c.lvl1 && level > 1) return { value: null, why: 'растёт с уровнем, в данных есть только 1 уровень' };
  let v = c.steps ? c.steps.filter(([l]) => l <= level).at(-1)[1] : c.range ? byLevel(c.range, level) : c.base || 0;
  if (c.perLevel) v += c.perLevel.v * (level - c.perLevel.from);
  const shares = [];
  for (const r of c.ratios || []) {
    if (TARGET_STATS.has(r.stat) || SELF_HIDDEN.has(r.stat)) {
      if (!target || SELF_HIDDEN.has(r.stat)) { shares.push({ of: r.stat, pct: r.pct }); continue; }
      const t = { targetMaxHp: target.maxHp, targetCurrentHp: target.currentHp ?? target.maxHp, targetMissingHp: (target.maxHp || 0) - (target.currentHp ?? target.maxHp) }[r.stat];
      v += (r.pct / 100) * (t || 0);
      continue;
    }
    const sv = stats[r.stat];
    if (sv == null) return { value: null, why: `нет стата ${r.stat}` };
    v += (r.pct / 100) * sv;
  }
  // урон растёт от крита (Тристана E, Шая E, Сивир Q…): эффективность c.crit %
  if (c.crit && v) v *= 1 + (c.crit / 100) * Math.min(1, (stats.critPct || 0) / 100) * (c.critNoDmg ? 1 : (stats.critDmg || 200) / 100 - 1);
  const onlyShares = shares.length > 0 && !v;
  return { value: onlyShares ? null : v, ...(shares.length ? { shares } : {}), ...(onlyShares ? { why: 'зависит от цели' } : {}) };
}

// Урон после брони/сопротивления цели (с пробиванием: сначала %, потом число).
export function mitigate(raw, dtype, stats, target) {
  if (raw == null || !target || dtype === 'true' || !dtype) return raw;
  const [res, pct, flat] = dtype === 'physical' ? [target.armor || 0, stats.armorPenPct, stats.armorPen] : [target.mr || 0, stats.magicPenPct, stats.magicPen];
  const eff = Math.max(0, res * (1 - (pct || 0) / 100) - (flat || 0));
  return raw * (100 / (100 + eff));
}

const KIND_RU = { damage: 'урон', heal: 'лечение', shield: 'щит', value: 'значение' };
const DTYPE_RU = { physical: 'физ.', magic: 'маг.', true: 'чистый' };
const SLOT_RU = { passive: 'Пассивка', q: 'Q', w: 'W', e: 'E', r: 'R' };

export function spellTable(champ, { level = MAX_LEVEL, items = [], target = null } = {}) {
  const stats = statsAt(champ, level, items);
  return (champ?.spells || []).map((sp) => ({
    slot: sp.slot,
    slotLabel: SLOT_RU[sp.slot] || sp.slot,
    icon: sp.icon,
    ranks: (sp.formulas || []).map((comps, i) => {
      const cdRaw = sp.vars?.find((v) => v.type === 'cd')?.ranks?.[i];
      const cdBase = cdRaw != null ? parseFloat(cdRaw) : sp.cd;
      const at = (v) => (v.ranks.length === 1 ? v.ranks[0] : v.ranks[i]);
      const mp = sp.vars?.find((v) => v.type === 'MP');
      return {
        rank: i + 1,
        cd: cdBase ? cdBase * 100 / (100 + (stats.haste || 0)) : null,
        cost: mp && at(mp) != null ? parseFloat(at(mp)) : sp.cost || null,
        vars: Object.fromEntries((sp.vars || []).filter((v) => v.type !== 'cd' && v.type !== 'MP').map((v) => [v.type, at(v) ?? null])),
        rows: comps.flatMap((c, j) => {
          if (c.hide) return [];
          const { value, why, shares } = evalComponent(c, stats, target);
          // подпись из ability-labels.txt: для «значения» заменяет вид целиком, для урона/лечения/щита уточняет его
          const own = c.label && (c.kind === 'value' ? c.label : null);
          const name = own || [c.of === 'slow' ? 'замедление' : c.of === 'ms' ? 'ускорение' : c.of === 'as' ? 'скорость атаки' : c.of === 'dr' ? 'снижение урона' : KIND_RU[c.kind], DTYPE_RU[c.dtype], c.variant === 'min' ? '(мин.)' : c.variant === 'max' && !c.range ? '(макс.)' : ''].filter(Boolean).join(' ') + (c.label ? `: ${c.label}` : '');
          const extra = [
            ...(shares || []).map((x, k) => ({ key: `${j}s${k}`, label: /%/.test(name) ? name : `${name}, % ${OF_RU[x.of]}`, kind: c.kind, value: x.pct, unit: '%', why: null, afterResist: null, formula: c.text })),
            ...(c.crit ? [{ key: `${j}c`, label: `${name}: рост от крита, %`, kind: 'value', value: c.crit, unit: '%', why: null, afterResist: null, formula: c.text }] : []),
            ...(c.perStack || []).map((x, k) => ({ key: `${j}z${k}`, label: `${name}: за 1 заряд${x.pct ? ', %' : ''}`, kind: c.kind, value: x.v, unit: x.pct ? '%' : undefined, why: null, afterResist: null, formula: c.text })),
          ];
          // всё, что есть у компонента, — доля здоровья цели или прибавка за заряд: пустую строку «0» не показываем
          if (extra.length && (value == null ? why === 'зависит от цели' : !value)) return extra;
          return [{
            key: `${j}`,
            label: name + (c.unit === '%' && !/%/.test(name) ? `, %${OF_RU[c.of] ? ` ${OF_RU[c.of]}` : ''}` : '') + (c.perStack ? ' (без зарядов)' : ''),
            unit: c.unit,
            kind: c.kind, dtype: c.dtype,
            value, why: why || null,
            afterResist: c.kind === 'damage' && c.unit !== '%' ? mitigate(value, c.dtype, stats, target) : null,
            formula: c.text,
          }, ...extra];
        }),
      };
    }),
  }));
}

const better = (key, a, b) => {
  if (a == null || b == null || Math.abs(a - b) < 1e-9) return 'same';
  const up = b > a;
  return (LOWER_BETTER.has(key) ? !up : up) ? 'better' : 'worse';
};
const round1 = (v) => (v == null ? null : Math.round(v * 10) / 10);
const roundStat = (k, v) => (k === 'attackSpeed' && v != null ? Math.round(v * 100) / 100 : round1(v));

// ── старый патч ─────────────────────────────────────────────────────────────
export const patchOrder = (v) => { const m = String(v).match(/^(\d+)\.(\d+)([a-z]?)/); return m ? +m[1] * 1e4 + +m[2] * 100 + (m[3] ? m[3].charCodeAt(0) - 96 : 0) : -1; };
// undo = history.undo[kind][id] (от нового к старому): v — значение поля k ДО патча p
export function rewind(entity, undo, patch, effects = null) {
  const e = { ...entity, stats: { ...entity.stats }, ...(entity.spells ? { spells: entity.spells.map((s) => ({ ...s })) } : {}), ...(effects ? { effects } : {}) };
  for (const u of undo || []) {
    if (patchOrder(u.p) <= patchOrder(patch)) break;
    if (u.k === 'price') e.price = u.v;
    else if (u.k === 'stats') Object.assign(e.stats, u.v);
    else if (u.k === 'itemStats') e.stats = u.v;
    else if (u.k === 'effects') { if (u.v) e.effects = u.v; else delete e.effects; }
    else if (u.k.startsWith('spell:')) { const s = e.spells?.find((x) => x.slot === u.k.slice(6)); if (s) Object.assign(s, u.v); }
  }
  return e;
}

// Сущность на патче по history.json: kind = champion | item | rune
export function entityAt(history, kind, entity, patch) {
  if (!entity) return entity;
  const crit = kind === 'champion' ? history.crit.base * (history.crit.mult[entity.id] ?? 100) / 100 : null;
  const base = crit ? { ...entity, stats: { ...entity.stats, CritDmg: crit } } : entity;
  const e = rewind(base, history.undo[kind]?.[entity.id], patch, history.effects[kind]?.[entity.id]);
  if (kind !== 'champion') return e;
  const on = (line) => line?.find(([p]) => patchOrder(p) <= patchOrder(patch))?.[1]; // значение, действующее на этом патче
  const AS = on(history.attack?.[e.id]), Range = on(history.range?.[e.id]);
  if (AS) e.stats.AS = AS; else delete e.stats.AS;
  if (Range) e.stats.Range = Range;
  const lab = history.labels?.[e.id], lev = history.levels?.[e.id];
  if (lab || lev) e.spells = e.spells.map((s) => {
    const L = lab?.[s.slot], V = lev?.[s.slot];
    if (!L && !V) return s;
    return { ...s, formulas: s.formulas.map((row) => {
      const out = L && L.length === row.length ? row.map((c, i) => (L[i] ? { ...c, label: L[i] } : c)) : row.map((c) => ({ ...c }));
      for (const { i, was, hide, ...fix } of V || []) {
        if (was != null && out[i]?.base !== was) continue; // на старом патче число было другим — рост с уровнем неизвестен
        if (out[i] && Object.keys(fix).length) { const { lvl1, unknown, ...c } = out[i]; out[i] = { ...c, ...fix }; }
        for (const h of hide || []) if (out[h]) out[h] = { ...out[h], hide: true };
      }
      return out;
    }) };
  });
  return e;
}

// ── пассивки предметов и руны ───────────────────────────────────────────────
const CAT_RU = {
  damage: 'урон', amp: 'прибавка к урону, %', reduce: 'снижение урона', shield: 'щит', heal: 'лечение', healPower: 'сила лечения и щитов, %', cd: 'перезарядка, с', sumCd: 'перезарядка заклинаний, −%',
  as: 'скорость атаки, %', ms: 'скорость передвижения', slow: 'замедление, %', asDown: 'снижение скорости атаки врага, %', wounds: 'тяжёлые раны, %', haste: 'ускорение умений', ultHaste: 'ускорение ульты',
  omni: 'всестороннее вытягивание, %', tenacity: 'стойкость, %', armorPenPct: 'пробивание брони, %', magicPenPct: 'маг. пробивание, %', resists: 'броня и сопр. магии', armor: 'броня', mr: 'сопр. магии',
  ap: 'сила умений', ad: 'сила атаки', hp: 'здоровье', mana: 'мана', crit: 'шанс крита, %', critDmg: 'крит. урон, %', apAmp: 'сила умений, +%', armorDown: 'броня врага, −%', mrDown: 'сопр. магии врага, −',
  shieldDown: 'щиты врага, −%', execute: 'добивание ниже, % здоровья', manaBack: 'возврат маны, %',
};
const CAT_LOWER = new Set(['cd', 'cost']);
const isRanged = (champ) => (champ?.stats?.Range_Base || 0) >= 300;
export function effectRows(effects, champ, stats) {
  const list = (isRanged(champ) && effects?.r) || effects?.m || [];
  return list.flatMap((e, i) => {
    let v = byLevel(e.base, stats.level);
    const shares = [];
    for (const r of e.ratios) {
      if (TARGET_STATS.has(r.stat) || SELF_HIDDEN.has(r.stat)) shares.push(r);
      else v += (r.pct / 100) * (stats[r.stat] || 0);
    }
    const cut = (x) => x.replace(/, [+−]?%?( здоровья)?$/, '');
    const base = CAT_RU[e.cat] || e.cat;
    const dt = e.dtype === 'adaptive' ? 'адаптивный' : DTYPE_RU[e.dtype];
    const name = [e.unit === '%' ? base : base, dt].filter(Boolean).join(' ') + (e.max ? ' (макс.)' : '');
    const needPct = e.unit === '%' && !/%/.test(name) ? ', %' : '';
    const rows = [];
    if (v || !shares.length) rows.push({ key: `${i}`, cat: e.cat, label: name + needPct, value: v });
    shares.forEach((r, k) => rows.push({ key: `${i}s${k}`, cat: e.cat, label: `${cut(name)}, % ${OF_RU[r.stat]}`, value: r.pct }));
    return rows;
  });
}
function passiveTable(a, b, sa, sb, kind) {
  const title = (x) => x.names?.ru || x.names?.en || x.nameCN;
  return (b || []).map((x) => {
    const old = (a || []).find((y) => y.id === x.id);
    const ra = old ? effectRows(old.effects, sa.champ, sa.stats) : [], rb = effectRows(x.effects, sb.champ, sb.stats);
    const rows = rb.map((r, i) => {
      // пара: та же строка на том же месте, иначе первая такого же рода
      const o = ra[i]?.label === r.label ? ra[i] : ra.find((q) => q.label === r.label && !rb.some((z, k) => z !== r && ra[k] === q && z.label === q.label));
      const lower = CAT_LOWER.has(r.cat);
      const d = o ? round1(r.value - o.value) : null;
      return { key: r.key, label: r.label, a: round1(o?.value), b: round1(r.value), diff: d, verdict: !d ? 'same' : (lower ? d < 0 : d > 0) ? 'better' : 'worse', why: o ? null : 'раньше этого не было' };
    });
    return { id: x.id, kind, name: title(x), icon: x.icon, rows };
  });
}

// Сравнение двух вариантов. Результат: { stats:[…], spells:[…], notModeled:[…] } — каждая
// строка: a, b, diff (b − a), verdict: better | worse | same (с точки зрения варианта B).
export function compare(a, b) {
  // a.items / b.items — предметы (с effects, если нужны пассивки); a.runes / b.runes — руны с effects
  const sa = statsAt(a.champ, a.level ?? MAX_LEVEL, a.items || []);
  const sb = statsAt(b.champ, b.level ?? MAX_LEVEL, b.items || []);
  const stats = Object.keys(STAT_LABEL).map((k) => ({ key: k, label: STAT_LABEL[k], a: roundStat(k, sa[k]), b: roundStat(k, sb[k]), diff: sa[k] == null || sb[k] == null ? null : roundStat(k, sb[k] - sa[k]), verdict: better(k, sa[k], sb[k]) }))
    .filter((r) => r.a || r.b);
  const ta = spellTable(a.champ, { level: a.level ?? MAX_LEVEL, items: a.items || [], target: a.target || null });
  const tb = spellTable(b.champ, { level: b.level ?? MAX_LEVEL, items: b.items || [], target: b.target || null });
  const spells = tb.map((sb2, si) => {
    const sa2 = ta.find((x) => x.slot === sb2.slot) || ta[si];
    return {
      slot: sb2.slot, slotLabel: sb2.slotLabel, icon: sb2.icon,
      ranks: sb2.ranks.map((rb, ri) => {
        const ra = sa2?.ranks?.[ri];
        const rows = [{ key: 'cd', label: 'перезарядка, с', a: round1(ra?.cd), b: round1(rb.cd), diff: round1((rb.cd ?? 0) - (ra?.cd ?? 0)), verdict: better('cd', ra?.cd, rb.cd) }]
          .filter((r) => r.a != null || r.b != null);
        if (ra?.cost || rb.cost) rows.push({ key: 'cost', label: 'стоимость', a: ra?.cost ?? null, b: rb.cost, diff: round1((rb.cost ?? 0) - (ra?.cost ?? 0)), verdict: better('cost', ra?.cost, rb.cost) });
        rb.rows.forEach((row, j) => {
          const ar = ra?.rows?.find((x) => x.key === row.key && x.label === row.label) || (ra?.rows?.[j]?.label === row.label ? ra.rows[j] : null);
          // строки «рост от крита» раньше не было — значит 0%, а не «не менялось»
          const va = ar ? ar.afterResist ?? ar.value : /c$/.test(row.key) ? 0 : undefined, vb = row.afterResist ?? row.value;
          rows.push({ key: row.key, label: row.label, a: round1(va), b: round1(vb), diff: va != null && vb != null ? round1(vb - va) : null,
            verdict: better(row.kind, va, vb), why: row.why || ar?.why || (ar ? null : 'раньше формула была другой'), formulaA: ar?.formula || null, formulaB: row.formula });
        });
        // прочие числа (замедление, длительность…) — только если патч их менял
        for (const t of Object.keys(rb.vars)) {
          const va = parseFloat(ra?.vars?.[t]), vb = parseFloat(rb.vars[t]);
          const other = sb2.ranks.some((x, k) => parseFloat(sa2?.ranks?.[k]?.vars?.[t]) !== parseFloat(x.vars[t]));
          if (!other || Number.isNaN(va) || Number.isNaN(vb) || /伤害|系数|护盾|回复|丨|HPPer|Resource/.test(t)) continue;
          rows.push({ key: `var:${t}`, varKey: t, label: t + (/%/.test(rb.vars[t]) ? ', %' : ''), a: va, b: vb, diff: round1(vb - va), verdict: /冷却|消耗|充能时间|cooldown|cost|channel|cast time|charge time|delay/i.test(t) ? better('cd', va, vb) : better('value', va, vb), why: null });
        }
        return { rank: rb.rank, rows };
      }),
    };
  });
  const A = { champ: a.champ, stats: sa }, B = { champ: b.champ, stats: sb };
  const passiveRows = [...passiveTable(a.items, b.items, A, B, 'item'), ...passiveTable(a.runes, b.runes, A, B, 'rune')].filter((p) => p.rows.length);
  const passives = (items) => (items || []).filter((it) => hasPassive(it) && !it.effects).map((it) => it.names?.ru || it.names?.en || it.nameCN);
  return { level: { a: sa.level, b: sb.level }, stats, spells, passives: passiveRows, notModeled: [...new Set([...passives(a.items), ...passives(b.items)])] };
}
