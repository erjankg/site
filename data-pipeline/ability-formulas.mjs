// ───────────────────────────────────────────────────────────────────────────
// ФОРМУЛЫ УМЕНИЙ из текста Tencent → структура для счётчика.
//
// Tencent пишет коэффициенты только текстом, по каждому рангу умения:
//   «造成66物理伤害（40+40%攻击力）»  →  { dtype:'physical', base:40, ratios:[{stat:'ad', pct:40}] }
//   «（180+90%额外攻击力到360+180%额外攻击力）» → два варианта: min и max
// Неизвестное слово после % НЕ угадываем: компонент получает unknown:[...] и
// счётчик покажет его как «не посчитано», а не выдумает цифру.
// ───────────────────────────────────────────────────────────────────────────

// Что стоит после «N%». Порядок важен: длинные/точные варианты раньше коротких.
const STAT_WORDS = [
  [/^(目标|敌人|敌方)(的)?最大(生命值)?/, 'targetMaxHp'], // Tencent иногда обрывает слово: «15%目标最大»
  [/^(目标|敌人|敌方)(的)?已损失生命值/, 'targetMissingHp'],
  [/^(目标|敌人|敌方)(的)?当前生命值/, 'targetCurrentHp'],
  [/^已损失生命值/, 'missingHp'],
  [/^(自身)?额外\s*攻击力/, 'bonusAd'],
  [/^(自身)?额外\s*(法术强度|法强)/, 'ap'],
  [/^(自身)?额外\s*生命值/, 'bonusHp'],
  [/^(自身)?额外\s*(护甲|armour_ratio)/, 'bonusArmor'],
  [/^(自身)?额外\s*魔法抗性/, 'bonusMr'],
  [/^(自身)?额外\s*移动速度/, 'bonusMs'],
  [/^(自身)?额外\s*攻击速度/, 'bonusAsPct'],
  [/^(自身)?(最大)?生命值/, 'maxHp'],
  [/^攻击力/, 'ad'],
  [/^(法术强度|法强)/, 'ap'],
  [/^(护甲|armour_ratio)/, 'armor'],
  [/^魔法抗性/, 'mr'],
  [/^暴击率/, 'critPct'],
  [/^攻击速度/, 'asPct'],
  [/^(最大)?法力值/, 'maxMana'],
];
const DTYPE = { '物理': 'physical', '魔法': 'magic', '真实': 'true' };

function parseTerm(term) {
  // «40» | «40%攻击力» | «12.5%» (процент от чего-то вне скобок) | «2+1* 随等级成长»
  const t = term.trim();
  if (!t) return null;
  const pct = t.match(/^(\d+(?:\.\d+)?)%\s*(.*)$/);
  if (pct) {
    const word = pct[2].replace(/\s+/g, '');
    if (!word) return { kind: 'pct', pct: +pct[1], stat: null };
    for (const [re, stat] of STAT_WORDS) if (re.test(word)) return { kind: 'ratio', pct: +pct[1], stat };
    return { kind: 'unknown', raw: t };
  }
  const n = t.match(/^(\d+(?:\.\d+)?)$/);
  if (n) return { kind: 'base', value: +n[1] };
  return { kind: 'unknown', raw: t };
}

function parseFormula(expr) {
  const out = { base: 0, ratios: [] };
  for (const term of expr.split('+')) {
    const p = parseTerm(term);
    if (!p) continue;
    if (p.kind === 'base') out.base += p.value;
    else if (p.kind === 'ratio') out.ratios.push({ stat: p.stat, pct: p.pct });
    else if (p.kind === 'pct') out.basePct = (out.basePct || 0) + p.pct; // «12.5%» — процент от чего-то из текста
    else (out.unknown ||= []).push(p.raw);
  }
  return out;
}

// Один ранг умения (строка текста) → список компонентов урона/лечения/щита.
export function parseRankText(text) {
  const comps = [];
  const re = /(\d+(?:\.\d+)?)?\s*(额外)?\s*(物理|魔法|真实)?(伤害|治疗|护盾|生命值)?\s*[（(]([^（()）]*?\d[^（()）]*?)[）)]/g;
  for (const m of String(text || '').matchAll(re)) {
    const inner = m[5];
    if (!/[%+]/.test(inner) && !/^\s*\d+(\.\d+)?\s*$/.test(inner)) continue;
    if (/秒|码|层/.test(inner) && !/%/.test(inner)) continue; // «(3秒)» и т.п. — не формула
    // тип урона: перед скобкой («66物理伤害（…）») или сразу после («（…）的魔法伤害»)
    const after = text.slice(m.index + m[0].length, m.index + m[0].length + 8);
    const typeWord = m[3] || (after.match(/(物理|魔法|真实)伤害/) || [])[1] || null;
    const what = m[4] || (after.match(/(伤害|治疗|护盾)/) || [])[1] || null;
    const kind = what === '治疗' || what === '生命值' ? 'heal' : what === '护盾' ? 'shield' : typeWord ? 'damage' : 'value';
    const variants = inner.split(/到|至|~/).map(parseFormula);
    const shown = m[1] != null ? +m[1] : null;
    // число перед скобкой Tencent посчитал для 1-го уровня без предметов; в диапазоне
    // «от … до …» это обычно ВЕРХНИЙ вариант (Нуну W: 175 = «…至175+150%»)
    const shownAt = Math.max(0, variants.findIndex((v) => v.base === shown));
    for (const [i, f] of variants.entries()) {
      if (!f.ratios.length && !f.base && f.basePct == null && !f.unknown) continue;
      comps.push({
        kind,
        dtype: typeWord ? DTYPE[typeWord] : null,
        ...(variants.length > 1 ? { variant: i === 0 ? 'min' : 'max' } : {}),
        ...f,
        ...(shown != null && i === shownAt ? { shown } : {}),
        text: m[0].trim(),
      });
    }
  }
  return comps;
}

// Все ранги умения → formulas[rank] = [компоненты]
export function parseSpellFormulas(textByRank) {
  return (textByRank || []).map(parseRankText);
}
