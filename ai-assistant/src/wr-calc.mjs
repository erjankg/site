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
// Пассивки предметов НЕ моделируются (кроме усиления силы умений вроде Rabadon) —
// они перечислены в notModeled, их текст показывается рядом «было → стало».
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
  const amp = items.reduce((a, it) => a + apAmpPct(it), 0);
  const baseHp = lin('HP_Base', 'HP_Growth'), baseAd = lin('AD_Base', 'AD_Growth');
  const baseArmor = lin('Armor_Base', 'Armor_Growth'), baseMr = lin('MR_Base', 'MR_Growth');
  const baseMs = s.MS_Base || 0;
  return {
    level,
    maxHp: baseHp + bonus.hp, bonusHp: bonus.hp,
    ad: baseAd + bonus.ad, bonusAd: bonus.ad,
    ap: bonus.ap * (1 + amp / 100),
    armor: baseArmor + bonus.armor, bonusArmor: bonus.armor,
    mr: baseMr + bonus.mr, bonusMr: bonus.mr,
    maxMana: lin('Mana_Base', 'Mana_Growth') + bonus.mana,
    haste: bonus.haste, critPct: Math.min(100, bonus.critPct),
    armorPen: bonus.armorPen, armorPenPct: bonus.armorPenPct, magicPen: bonus.magicPen, magicPenPct: bonus.magicPenPct,
    ms: (baseMs + bonus.moveSpeed) * (1 + bonus.moveSpeedPct / 100), bonusMs: bonus.moveSpeed,
    attackSpeedPct: bonus.attackSpeedPct, lifestealPct: bonus.lifestealPct, spellVampPct: bonus.spellVampPct, tenacityPct: bonus.tenacityPct,
  };
}

const TARGET_STATS = new Set(['targetMaxHp', 'targetMissingHp', 'targetCurrentHp']);

// Один компонент формулы → число (или null, если честно посчитать нельзя).
export function evalComponent(c, stats, target = null) {
  if (c.unknown || c.basePct != null) return { value: null, why: c.unknown ? 'непонятная часть формулы' : 'процент от величины из текста' };
  let v = c.base || 0;
  for (const r of c.ratios || []) {
    if (TARGET_STATS.has(r.stat)) {
      if (!target) return { value: null, why: 'зависит от цели' };
      const t = { targetMaxHp: target.maxHp, targetCurrentHp: target.currentHp ?? target.maxHp, targetMissingHp: (target.maxHp || 0) - (target.currentHp ?? target.maxHp) }[r.stat];
      v += (r.pct / 100) * (t || 0);
      continue;
    }
    const sv = stats[r.stat];
    if (sv == null) return { value: null, why: `нет стата ${r.stat}` };
    v += (r.pct / 100) * sv;
  }
  return { value: v };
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
      return {
        rank: i + 1,
        cd: cdBase ? cdBase * 100 / (100 + (stats.haste || 0)) : null,
        rows: comps.map((c, j) => {
          const { value, why } = evalComponent(c, stats, target);
          return {
            key: `${j}`,
            label: [KIND_RU[c.kind], DTYPE_RU[c.dtype], c.variant === 'min' ? '(мин.)' : c.variant === 'max' ? '(макс.)' : ''].filter(Boolean).join(' '),
            kind: c.kind, dtype: c.dtype,
            value, why: why || null,
            afterResist: c.kind === 'damage' ? mitigate(value, c.dtype, stats, target) : null,
            formula: c.text,
          };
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

// Сравнение двух вариантов. Результат: { stats:[…], spells:[…], notModeled:[…] } — каждая
// строка: a, b, diff (b − a), verdict: better | worse | same (с точки зрения варианта B).
export function compare(a, b) {
  const sa = statsAt(a.champ, a.level ?? MAX_LEVEL, a.items || []);
  const sb = statsAt(b.champ, b.level ?? MAX_LEVEL, b.items || []);
  const stats = Object.keys(STAT_LABEL).map((k) => ({ key: k, label: STAT_LABEL[k], a: round1(sa[k]), b: round1(sb[k]), diff: round1((sb[k] ?? 0) - (sa[k] ?? 0)), verdict: better(k, sa[k], sb[k]) }))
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
        rb.rows.forEach((row, j) => {
          const ar = ra?.rows?.[j];
          const va = ar?.afterResist ?? ar?.value, vb = row.afterResist ?? row.value;
          rows.push({ key: row.key, label: row.label, a: round1(va), b: round1(vb), diff: va != null && vb != null ? round1(vb - va) : null,
            verdict: better(row.kind, va, vb), why: row.why || ar?.why || null, formulaA: ar?.formula || null, formulaB: row.formula });
        });
        return { rank: rb.rank, rows };
      }),
    };
  });
  const passives = (items) => (items || []).filter(hasPassive).map((it) => it.names?.ru || it.names?.en || it.nameCN);
  return { level: { a: sa.level, b: sb.level }, stats, spells, notModeled: [...new Set([...passives(a.items), ...passives(b.items)])] };
}
