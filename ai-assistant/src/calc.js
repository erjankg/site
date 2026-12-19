// Мост «вопрос → счётчик». Числа считает wr-calc.mjs (копия /data/wr-calc.mjs), ИИ получает готовую таблицу.
import { compare, spellTable, statsAt, MAX_LEVEL } from './wr-calc.mjs';

const LABEL = { passive: 'Пассивка', q: 'Q', w: 'W', e: 'E', r: 'R' };
const NONE = 'не посчитано';
const r1 = (v) => (v == null ? NONE : String(Math.round(v * 10) / 10));

export function levelIn(q) {
  const m = q.match(/(\d{1,2})\s?(?:й|м|ом|ый|ой|го)?\s(?:уров|лвл|лв|lvl|level)/) || q.match(/(?:уров\S*|лвл|lvl|level)\s(\d{1,2})/);
  return m ? Math.max(1, Math.min(MAX_LEVEL, +m[1])) : null;
}

// умения «a → b» по рангам; onlyDiff — только то, что изменилось
function spellLines(cmp, names, onlyDiff) {
  const out = [];
  for (const sp of cmp.spells) {
    const rows = new Map();
    for (const rk of sp.ranks) for (const row of rk.rows) { if (!rows.has(row.key)) rows.set(row.key, { label: row.label, a: [], b: [], why: row.why }); const x = rows.get(row.key); x.a.push(r1(row.a)); x.b.push(r1(row.b)); }
    for (const x of rows.values()) {
      const a = x.a.join('/'), b = x.b.join('/');
      if (onlyDiff && a === b) continue;
      // одной стороны нет — это пробел в данных, а не изменение
      if (onlyDiff && x.a.some((v, i) => (v === NONE) !== (x.b[i] === NONE))) { out.push(`${LABEL[sp.slot] || sp.slot}${names[sp.slot] ? ` «${names[sp.slot]}»` : ''} · ${x.label}: сравнить нельзя, есть числа только одного слепка (это НЕ изменение)`); continue; }
      out.push(`${LABEL[sp.slot] || sp.slot}${names[sp.slot] ? ` «${names[sp.slot]}»` : ''} · ${x.label}: ${onlyDiff ? `${a} → ${b}` : b}${x.why ? ` (${x.why})` : ''}`);
    }
  }
  return out;
}
const statLines = (cmp, onlyDiff) => cmp.stats.filter((s) => !onlyDiff || s.diff).map((s) => `${s.label}: ${onlyDiff ? `${s.a} → ${s.b} (${s.diff > 0 ? '+' : ''}${s.diff})` : s.b}`);

export function calcBlock(q, docs, it) {
  const champs = docs.filter((d) => d.section === 'champion' && d.calc);
  const items = docs.filter((d) => d.section === 'item' && d.calc);
  const me = champs[0];
  if (!me || !(it.calc || (items.length && (it.history || it.kit)))) return null;
  const level = levelIn(q) || MAX_LEVEL;
  const names = Object.fromEntries((me.now?.abilities || []).map((a) => [a.slot, a.ru || a.en]));
  const foe = champs[1];
  let target = null;
  if (foe) { const s = statsAt(foe.calc, level, []); target = { maxHp: s.maxHp, armor: s.armor, mr: s.mr }; }
  const gear = items.map((d) => d.calc);
  const out = {
    by: 'счётчик wr-calc, данные слепка ' + (me.now?.patch || ''),
    champion: me.ru, level: `${level}${levelIn(q) ? '' : ' (уровень не назван — взят максимальный)'}`,
    damageNote: target ? `урон ПОСЛЕ защиты цели: ${foe.ru} ${level} уровня без предметов (здоровье ${r1(target.maxHp)}, броня ${r1(target.armor)}, сопр. магии ${r1(target.mr)})` : 'урон ДО брони и сопротивления цели',
    ranksNote: 'числа через / — ранги умения 1/2/3/4',
  };
  const base = { champ: me.calc, level, target };
  if (gear.length) {
    const c = compare({ ...base, items: [] }, { ...base, items: gear });
    out.withItems = { items: items.map((d) => d.ru), meaning: 'без предметов → с предметами', stats: statLines(c, true), abilities: spellLines(c, names, true), notModeled: c.notModeled.length ? `пассивки не посчитаны: ${c.notModeled.join(', ')}` : undefined };
    const old = items.filter((d) => d.prev?.calc);
    const same = items.filter((d) => d.prev?.same);
    if (same.length && (it.history || it.patch)) out.itemsUnchanged = `числа предмета не менялись со слепка ${same[0].prev.patch}: ${same.map((d) => d.ru).join(', ')}`;
    if (old.length && (it.history || it.patch)) {
      const c2 = compare({ ...base, items: items.map((d) => d.prev?.calc || d.calc) }, { ...base, items: gear });
      out.itemBeforeAfter = { meaning: `те же предметы: слепок ${old[0].prev.patch} → ${old[0].now.patch}`, stats: statLines(c2, true), abilities: spellLines(c2, names, true) };
    }
  } else {
    const c = compare(base, base);
    out.stats = statLines(c, false); out.abilities = spellLines(c, names, false);
  }
  if (it.history || it.patch) {
    if (me.prev?.calc) {
      const c = compare({ ...base, champ: me.prev.calc, items: gear }, { ...base, items: gear });
      const stats = statLines(c, true), abilities = spellLines(c, names, true);
      out.championBeforeAfter = stats.length || abilities.length ? { meaning: `слепок ${me.prev.patch} → ${me.now.patch}`, stats, abilities }
        : `в посчитанных числах разницы нет (слепки ${me.prev.patch} и ${me.now.patch}); изменения текста — в statHistory`;
    } else if (me.prev?.same) out.championBeforeAfter = `в посчитанных числах изменений нет: слепки ${me.prev.patch} и ${me.now.patch} совпадают${me.hotfixes ? '; правки, которых в числах нет, — в warnings' : ''}`;
    else out.championBeforeAfter = 'прошлых чисел этого чемпиона в базе нет; отдельные изменения «было → стало» — в statHistory';
  }
  const hot = [me, ...items, foe].filter((d) => d?.hotfixes).map((d) => `${d.ru}: ${d.hotfixes.map((h) => `${h.part ? h.part + ': ' : ''}${h.text || `${h.stat} ${h.from} → ${h.to}`} (${h.patch})`).join('; ')}`);
  if (hot.length) out.warnings = `эти официальные правки в расчёт НЕ вошли: ${hot.join(' | ')}`;
  return out;
}
