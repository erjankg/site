// ───────────────────────────────────────────────────────────────────────────
// ХОТФИКСЫ: справочник Tencent отстаёт от игры (7.3h вышел 09.12.2026, а файлы
// справочника — от 03.12). Берём официальные патч-ноты Riot с буквой (7.3a…7.3h)
// и накладываем изменения на слепок. Ручной проверки нет — исход решает сам робот:
//   applied  — у нас стояло «было» → поставили «стало»
//   already  — у нас уже «стало» (Tencent обновился сам)
//   textOnly — число сопоставить нельзя (формула от уровня, пассивка, механика):
//              счётчик его НЕ считает, игроку показываем официальный текст Riot
//   conflict — поле нашли, но там ни «было», ни «стало» → не трогаем, тоже текст
// Каждую ночь всё считается заново от свежего справочника — списки закрываются сами.
// Гадать запрещено: не нашлось ОДНОЗНАЧНОГО места — значит textOnly.
// ───────────────────────────────────────────────────────────────────────────
const BASE = 'https://wildrift.leagueoflegends.com';
const UA = { 'user-agent': 'Mozilla/5.0' };
export const noteUrl = (patch, loc = 'en-us') => `${BASE}/${loc}/news/game-updates/wild-rift-patch-notes-${patch.replace('.', '-')}/`;

const clean = (s) => String(s || '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&gt;/g, '>').replace(/&lt;/g, '<')
  .replace(/&#x27;|&#39;|’/g, "'").replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/：/g, ':').replace(/[\u200b\u00a0]/g, ' ').replace(/\s+/g, ' ').trim();
const key = (s) => clean(s).toLowerCase().replace(/\([^)]*\)/g, '').replace(/[^a-z0-9]/g, '');
const listItems = (html) => [...String(html || '').matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map((m) => clean(m[1])).filter(Boolean);

// ── загрузка: какие буквы вышли у патча ──────────────────────────────────────
async function getText(url) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(25000) });
      if (r.status === 404) return null;
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.text();
    } catch (e) {
      if (i >= 3) throw new Error(`${url}: ${e.message}`);
      await new Promise((res) => setTimeout(res, 1500 * i));
    }
  }
}
export async function fetchHotfixNotes(basePatch) {
  const xml = await getText(`${BASE}/en-us/sitemap_loc.xml`);
  const re = new RegExp(`wild-rift-patch-notes-${basePatch.replace('.', '-')}([a-z])(?=[/<])`, 'g');
  const letters = [...new Set([...String(xml).matchAll(re)].map((m) => m[1]))].sort();
  if (!letters.length) return [];
  return Promise.all(letters.map(async (l) => {
    const patch = basePatch + l;
    const [en, ru] = await Promise.all([getText(noteUrl(patch)), getText(noteUrl(patch, 'ru-ru')).catch(() => null)]);
    if (!en) throw new Error(`патч-нот ${patch} есть в карте сайта, но не открылся`);
    return parseNotes(patch, en, ru);
  }));
}

// Английские названия умений по слотам: Data Dragon (всегда свежий) — в ability-names-ru.json
// нет новых чемпионов. → Map(ключ чемпиона → { passive:[…], q:[…], … })
export async function fetchAbilityNames() {
  const dd = 'https://ddragon.leagueoflegends.com';
  const ver = JSON.parse(await getText(`${dd}/api/versions.json`))[0];
  const data = JSON.parse(await getText(`${dd}/cdn/${ver}/data/en_US/championFull.json`)).data;
  const out = new Map();
  for (const c of Object.values(data)) {
    const names = { passive: [c.passive.name] };
    c.spells.forEach((sp, i) => { names['qwer'[i]] = sp.name.split('/').map((x) => x.trim()); });
    for (const n of [c.id, c.name]) out.set(key(n), names);
  }
  return out;
}

// ── разбор страницы ─────────────────────────────────────────────────────────
function blades(html) {
  const m = String(html || '').match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  return m ? JSON.parse(m[1]).props?.pageProps?.page?.blades || [] : [];
}
function champRows(bl) {
  return bl.filter((b) => b.type === 'characterChanges').flatMap((b) => b.characters || []).map((c) => ({
    name: clean(c.character?.name), parts: (c.changes || []).map((h) => ({ title: clean(h.title), lines: listItems(h.description?.body) })),
  }));
}
const SECTIONS = [[/^items?$|^предмет/i, 'item'], [/^runes?$|^рун/i, 'rune'], [/^(summoner )?spells?$|^заклинани/i, 'spell'], [/^battlefield|^поле бо|^поле битв/i, 'battlefield']];
// Предметы и руны идут сплошным текстом: h2 раздел → h4 название → p подраздел → li.
function itemRows(bl) {
  const out = [];
  let section = null, cur = null, sub = null;
  for (const b of bl.filter((x) => x.type === 'articleRichText')) {
    for (const m of String(b.richText?.body || '').matchAll(/<(h[1-6]|p|li)[^>]*>([\s\S]*?)<\/\1>/g)) {
      const tag = m[1], t = clean(m[2]);
      if (!t) continue;
      if (tag === 'h1' || tag === 'h2' || tag === 'h3') {
        section = SECTIONS.find(([re]) => re.test(t))?.[1] || null; // прочее (AAA ARAM и другие режимы) — не берём
        cur = null;
      } else if (tag === 'h4' || tag === 'h5' || tag === 'h6') {
        if (section) { cur = { kind: section, name: t, parts: [] }; sub = null; out.push(cur); }
      } else if (cur && tag === 'p') sub = t.length < 60 ? t.replace(/:$/, '') : sub;
      else if (cur && tag === 'li') {
        let p = cur.parts.find((x) => x.title === (sub || ''));
        if (!p) cur.parts.push((p = { title: sub || '', lines: [] }));
        p.lines.push(t);
      }
    }
  }
  return out.filter((x) => x.parts.length);
}
const splitLine = (line) => {
  const m = line.match(/^(.*?)\s*(?:→|->)\s*(.*)$/);
  if (!m) return { label: line, before: null, after: null };
  const left = m[1].match(/^([^:]*?):\s*(.*)$/);
  return left ? { label: left[1].trim(), before: left[2].trim(), after: m[2].trim() } : { label: '', before: m[1].trim(), after: m[2].trim() };
};
export function parseNotes(patch, enHtml, ruHtml) {
  const en = blades(enHtml), ru = blades(ruHtml);
  const date = en.find((b) => b.type === 'articleMasthead')?.publishDate?.slice(0, 10) || null;
  const rows = [];
  const push = (kind, list, listRu) => list.forEach((e, i) => {
    // русский текст берём, только если страницы совпали по строению (тот же чемп, умения, строки)
    const r = listRu.length === list.length ? listRu[i] : null;
    const shape = (x) => x.parts.map((p) => p.lines.length).join();
    const okRu = r && shape(r) === shape(e);
    e.parts.forEach((p, pi) => p.lines.forEach((line, li) => {
      rows.push({ patch, date, kind, name: e.name, part: p.title, ...splitLine(line), line, lineRu: okRu ? r.parts[pi].lines[li] : null, partRu: okRu ? r.parts[pi].title : null });
    }));
  });
  push('champion', champRows(en), champRows(ru));
  const ie = itemRows(en), ir = itemRows(ru);
  for (const k of ['item', 'rune', 'spell', 'battlefield']) push(k, ie.filter((x) => x.kind === k), ir.filter((x) => x.kind === k));
  return { patch, date, url: noteUrl(patch), rows };
}

// ── числа ───────────────────────────────────────────────────────────────────
const STAT_OF = [
  [/target'?s? max(imum)? health|max(imum)? health of the target/i, 'targetMaxHp'], [/target'?s? missing health|missing health of the target/i, 'targetMissingHp'],
  [/bonus attack damage|bonus ad\b/i, 'bonusAd'], [/attack damage|\bad\b/i, 'ad'], [/ability power|\bap\b/i, 'ap'],
  [/bonus health/i, 'bonusHp'], [/max(imum)? health/i, 'maxHp'], [/bonus armor/i, 'bonusArmor'],
  [/bonus magic resist/i, 'bonusMr'], [/armor/i, 'armor'], [/magic resist/i, 'mr'],
];
const statOf = (t) => STAT_OF.find(([re]) => re.test(t || ''))?.[1] || null;
// «50/90/130%» | «10 / 9.5 / 9 / 8.5s» → числа; null — если это не простой список
function nums(t) {
  const m = String(t).trim().match(/^([\d.]+%?(?:\s*\/\s*[\d.]+%?)*)\s*(%|s|sec|seconds)?$/i);
  return m ? m[1].split('/').map((x) => parseFloat(x)) : null;
}
// «55/95/135 + 30% bonus Attack Damage» → { base:[…], ratios:[{stat, pct:[…]}] }; null — непонятно
function side(t) {
  let s = clean(t).replace(/\s*[×*]\s*(?=(target|bonus|base|max|attack|ability|armor|magic)\b)/gi, ' ').replace(/[。.]$/, '').replace(/\s+at all levels$/i, '');
  if (!s || /based on|~|–|×|reach|\d\s*-\s*\d/i.test(s)) return null;
  const out = { base: null, ratios: [], pct: /^[\d.\s/%]+$/.test(s) && /%/.test(s) };
  for (const term of s.split('+')) {
    const m = term.trim().match(/^([\d.]+%?(?:\s*\/\s*[\d.]+%?)*\s*%?s?)\s*(?:of\s+)?(.*)$/i);
    if (!m) return null;
    const list = nums(m[1].replace(/s$/i, ''));
    if (!list || list.some(Number.isNaN)) return null;
    const word = m[2].trim();
    if (!word) { if (out.base) return null; out.base = list; continue; }
    const stat = statOf(word);
    if (!stat || !/%/.test(m[1])) return null;
    out.ratios.push({ stat, pct: list });
  }
  return out;
}
const at = (list, i) => (list.length === 1 ? list[0] : list[i]);
const fits = (list, n) => list && (list.length === 1 || list.length === n);
const eq = (a, b) => Math.abs(a - b) < 1e-6;
// Tencent обрезает дробную часть: 9.5 → «9»
const eqTrunc = (cur, riot) => eq(cur, riot) || eq(cur, Math.trunc(riot));

// Список текущих значений против «было/стало» → что делать.
function verdict(cur, before, after) {
  const all = (l, f) => fits(l, cur.length) && cur.every((v, i) => f(v, at(l, i)));
  if (all(after, eq)) return 'already';
  if (all(before, eq)) return 'applied';
  const b = all(before, eqTrunc), a = all(after, eqTrunc);
  if (b && !a) return 'applied';
  if (a) return 'already';
  return 'conflict';
}

// ── чемпион: базовые статы ──────────────────────────────────────────────────
const CHAMP_STATS = [
  // [метка Riot, поле, множитель Riot→наше]
  [/^(base )?attack damage$/i, 'AD_Base'], [/^attack damage per level$/i, 'AD_Growth'],
  [/^(base )?(max(imum)? )?health$/i, 'HP_Base'], [/^health per level$/i, 'HP_Growth'],
  [/^(base )?mana$/i, 'Mana_Base'], [/^mana per level$/i, 'Mana_Growth'],
  [/^(base )?armor$/i, 'Armor_Base'], [/^armor per level$/i, 'Armor_Growth'],
  [/^(base )?magic resist(ance)?$/i, 'MR_Base'], [/^magic resist(ance)? per level$/i, 'MR_Growth'],
  [/^(base )?mana regen(eration)?$/i, 'MPRegen_Base'], [/^mana regen(eration)? per level$/i, 'MPRegen_Growth'],
  [/^(base )?health regen(eration)?$/i, 'HPRegen_Base'], [/^health regen(eration)? per level$/i, 'HPRegen_Growth'],
  [/^(base )?movement speed$/i, 'MS_Base', 100],
];
function applyChampStat(ch, r) {
  const def = CHAMP_STATS.find(([re]) => re.test(r.label));
  const b = nums(r.before), a = nums(r.after);
  if (!def || !b || !a || b.length !== 1 || a.length !== 1 || ch.stats?.[def[1]] == null) return 'textOnly';
  const k = def[2] && b[0] < 20 ? def[2] : 1; // скорость Riot пишет и «355», и «3.55»
  const v = verdict([ch.stats[def[1]]], [+(b[0] * k).toFixed(4)], [+(a[0] * k).toFixed(4)]);
  if (v === 'applied') ch.stats[def[1]] = +(a[0] * k).toFixed(4);
  return v;
}

// ── чемпион: умение ─────────────────────────────────────────────────────────
const asRanks = (list, n) => Array.from({ length: n }, (_, i) => at(list, i));
function applyVar(v, n, b, a, pct) {
  const cur = (v.ranks.length === 1 ? asRanks(v.ranks, n) : v.ranks).map((x) => parseFloat(x));
  if (cur.length !== n || cur.some(Number.isNaN)) return null;
  return { verdict: verdict(cur, b, a), set: () => { v.ranks = asRanks(a, n).map((x) => `${x}${pct ? '%' : ''}`); } };
}
// «(80/100 + 100% bonus AD) × (1 + Critical Rate × 40% + (Crit Damage - 2) × 40% × Critical Rate)» → формула + эффективность крита
const CRIT_RE = /^(.+?)\s*[×*]\s*\(\s*1\s*\+\s*(?:crit(?:ical)? rate\s*[×*]\s*([\d.]+)\s*%|([\d.]+)\s*%\s*[×*]\s*crit(?:ical)? rate)\s*(\+[^()]*\([^)]*\)[^()]*)?\)\s*$/i;
function critSplit(t) {
  const m = String(t).trim().match(CRIT_RE);
  if (!m) return { text: t, crit: 0, noDmg: false };
  return { text: m[1].replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim(), crit: +(m[2] ?? m[3]), noDmg: !m[4] };
}
function applySpell(sp, r) {
  // эффективность крита: «Crit stats ratio: 50% → 70%»
  if (/^crit(ical)? stats ratio$/i.test(r.label || '')) {
    const b = nums(r.before), a = nums(r.after);
    const own = sp.formulas.flat().filter((c) => c.crit);
    if (!b || !a || b.length !== 1 || a.length !== 1 || !own.length) return 'textOnly';
    if (own.every((c) => c.crit === a[0])) return 'already';
    if (!own.every((c) => c.crit === b[0])) return 'textOnly';
    own.forEach((c) => { c.crit = a[0]; });
    return 'applied';
  }
  // «50% * Critical Rate → 30% × Critical Rate + (Critical Damage - 2) × Critical Rate × 0.3»: меняется только эффективность крита
  const PURE = /^([\d.]+)\s*%\s*[*×]\s*crit(?:ical)? rate(\s*\+.*)?$/i;
  const pb = String(r.before).trim().match(PURE), pa = String(r.after).trim().match(PURE);
  if (pb && pa) {
    const own = sp.formulas.flat().filter((c) => c.crit);
    const is = (c, m) => c.crit === +m[1] && !!c.critNoDmg === !m[2];
    if (!own.length) return 'textOnly';
    if (own.every((c) => is(c, pa))) return 'already';
    if (!own.every((c) => is(c, pb))) return 'textOnly';
    own.forEach((c) => { c.crit = +pa[1]; if (pa[2]) delete c.critNoDmg; else c.critNoDmg = true; });
    return 'applied';
  }
  const cb = critSplit(r.before), ca = critSplit(r.after);
  if ((cb.crit || ca.crit) && !r._crit) {
    const trial = structuredClone(sp);
    const res = applySpell(trial, { ...r, before: cb.text, after: ca.text, _crit: true });
    if (res !== 'applied' && res !== 'already') return 'textOnly';
    const A = side(ca.text), n = trial.formulas.length;
    const width = Math.max(0, ...trial.formulas.map((f) => f.length));
    const js = Array.from({ length: width }, (_, j) => j).filter((j) => trial.formulas.every((f, i) => {
      const c = f[j];
      return c && c.kind === 'damage' && (!A.base || eq(c.base, at(A.base, i))) && A.ratios.every((q) => c.ratios.some((x) => x.stat === q.stat && eq(x.pct, at(q.pct, i))));
    }));
    if (js.length !== 1 || !fits(A.base || [0], n)) return 'textOnly';
    let changed = res === 'applied';
    for (const f of trial.formulas) {
      const c = f[js[0]];
      if ((c.crit || 0) !== ca.crit || !!c.critNoDmg !== (ca.crit ? ca.noDmg : false)) changed = true;
      if (ca.crit) { c.crit = ca.crit; if (ca.noDmg) c.critNoDmg = true; else delete c.critNoDmg; } else { delete c.crit; delete c.critNoDmg; }
    }
    Object.assign(sp, trial);
    return changed ? 'applied' : 'already';
  }
  // «150/250/350 ~ 300/400/500» = нижний и верхний вариант: обе половины должны сойтись, иначе не трогаем
  const strip = (t) => String(t).replace(/\(based on distance\)/i, '').split('~').map((x) => x.trim());
  if (/~/.test(r.before) && /~/.test(r.after) && /\//.test(r.before)) {
    const b2 = strip(r.before), a2 = strip(r.after);
    if (b2.length !== 2 || a2.length !== 2) return 'textOnly';
    const trial = structuredClone(sp);
    const res = [0, 1].map((i) => applySpell(trial, { ...r, before: b2[i], after: a2[i] }));
    if (res[0] !== res[1] || !['applied', 'already'].includes(res[0])) return 'textOnly';
    Object.assign(sp, trial);
    return res[0];
  }
  const n = sp.formulas?.length || sp.textCN?.length || 1;
  const b = side(r.before), a = side(r.after);
  if (!b || !a) return 'textOnly';
  const label = r.label;

  if (/^(mana )?cost$|^cooldown$/i.test(label)) {
    const isCd = /cooldown/i.test(label);
    const v = (sp.vars || []).find((x) => x.type === (isCd ? 'cd' : 'MP'));
    if (!v || !b.base || !a.base || !fits(b.base, n) || !fits(a.base, n)) return 'textOnly';
    const res = applyVar(v, n, b.base, a.base, false);
    if (!res) return 'textOnly';
    // «already» тоже записываем: у Tencent дробь обрезана (9 вместо 9.5)
    if (res.verdict !== 'conflict') { res.set(); if (isCd) sp.cd = at(a.base, 0); else sp.cost = at(a.base, 0); }
    return res.verdict;
  }

  // Коэффициент без базы: стат назван в самой метке («Bonus Attack Damage ratio: 120% → 110%»)
  const ratioLabel = /ratio/i.test(label) && b.pct && a.pct ? statOf(label) : null;
  const B = ratioLabel ? { base: null, ratios: [{ stat: ratioLabel, pct: b.base }] } : b;
  const A = ratioLabel ? { base: null, ratios: [{ stat: ratioLabel, pct: a.base }] } : a;
  if (/ratio/i.test(label) && !ratioLabel) return 'textOnly';

  if (ratioLabel || (/damage|heal|shield/i.test(label) && !b.pct)) {
    const samePlan = B.ratios.length === A.ratios.length && B.ratios.every((x, i) => x.stat === A.ratios[i].stat) && !B.base === !A.base;
    const lists = [B.base, A.base, ...B.ratios.map((x) => x.pct), ...A.ratios.map((x) => x.pct)].filter(Boolean);
    if (lists.some((l) => !fits(l, n)) || (!samePlan && (!B.base || !A.base || B.base.length !== n || n < 2))) return 'textOnly';
    const width = Math.max(0, ...sp.formulas.map((f) => f.length));
    const hit = (S, j) => sp.formulas.every((f, i) => {
      const c = f[j];
      if (!c || c.unknown || c.basePct != null) return false;
      if (S.base && !eq(c.base, at(S.base, i))) return false;
      // полная формула должна совпасть целиком, а не «похоже»
      if (S.base && S.ratios.length && c.ratios.length !== S.ratios.length) return false;
      return S.ratios.every((q) => c.ratios.filter((x) => x.stat === q.stat && eq(x.pct, at(q.pct, i))).length === 1);
    });
    const find = (S) => Array.from({ length: width }, (_, j) => j).filter((j) => hit(S, j));
    let now = find(A), was = find(B);
    // Tencent иногда пишет одну и ту же формулу дважды (E Зои): все копии одинаковы — меняем все
    const twins = (l) => l.length > 1 && sp.formulas.every((f) => l.every((j) => JSON.stringify({ ...f[j], text: 0, shown: 0 }) === JSON.stringify({ ...f[l[0]], text: 0, shown: 0 })));
    // «2% + 0.015% силы умений»: крошечную долю Tencent хранит умноженной на 100 (1.5)
    if (!was.length && !now.length && [...B.ratios, ...A.ratios].some((x) => x.pct.some((v) => v < 1))) {
      const x100 = (S) => ({ ...S, ratios: S.ratios.map((x) => ({ ...x, pct: x.pct.map((v) => (v < 1 ? +(v * 100).toFixed(4) : v)) })) });
      const B2 = x100(B), A2 = x100(A);
      if (find(B2).length || find(A2).length) { Object.assign(B, B2); Object.assign(A, A2); now = find(A); was = find(B); }
    }
    if ((was.length === 1 || twins(was)) && !now.length) {
      for (const j of was) sp.formulas.forEach((f, i) => {
        const c = f[j];
        if (A.base) c.base = at(A.base, i);
        if (samePlan) A.ratios.forEach((q) => { c.ratios.find((x) => x.stat === q.stat).pct = at(q.pct, i); });
        else c.ratios = A.ratios.map((q) => ({ stat: q.stat, pct: at(q.pct, i) }));
        delete c.shown; // число Tencent посчитано по старой формуле
        c.text = `${r.after} (Riot ${r.patch})`;
      });
      if (A.base) for (const v of sp.vars || []) {
        const res = applyVar(v, n, B.base, A.base, false);
        if (res?.verdict === 'applied') res.set();
      }
      return 'applied';
    }
    if ((now.length === 1 || twins(now)) && !was.length) return 'already';
    return 'textOnly';
  }

  // «Healing: 9%/11%/13%/15% → …» — стат не назван: годится, только если по всем рангам
  // подошёл ровно один компонент из одного коэффициента (4 разных числа — надёжный отпечаток)
  if (/damage|heal|shield/i.test(label) && b.pct && a.pct && b.base.length === n && n > 1 && fits(a.base, n)) {
    const width = Math.max(0, ...sp.formulas.map((f) => f.length));
    const find = (l) => Array.from({ length: width }, (_, j) => j).filter((j) => sp.formulas.every((f, i) => {
      const c = f[j];
      return c && !c.unknown && c.basePct == null && !c.base && c.ratios.length === 1 && eq(c.ratios[0].pct, at(l, i));
    }));
    const was = find(b.base), now = find(a.base);
    if (was.length === 1 && !now.length) {
      sp.formulas.forEach((f, i) => { const c = f[was[0]]; c.ratios[0].pct = at(a.base, i); delete c.shown; c.text = `${r.after} (Riot ${r.patch})`; });
      return 'applied';
    }
    if (now.length === 1 && !was.length) return 'already';
  }

  // Прочие числа умения (замедление, скорость атаки…): ровно одна переменная с такими значениями
  if (!b.base || !a.base || b.ratios.length || a.ratios.length || (b.base.length === 1 && a.base.length !== n) || n < 2 || (b.base.length === 1 && a.base.length === 1)) return 'textOnly';
  let opts = (sp.vars || []).filter((v) => v.type !== 'cd' && v.type !== 'MP').map((v) => [v, applyVar(v, n, b.base, a.base, b.pct)]).filter(([v, x]) => x && x.verdict !== 'conflict' && /%/.test(v.ranks[0]) === b.pct);
  // число, подтверждённое нотами Riot, важнее вспомогательного поля Tencent
  if (opts.length > 1 && opts.filter(([v]) => v.riot).length === 1) opts = opts.filter(([v]) => v.riot);
  if (opts.length !== 1) return 'textOnly';
  if (opts[0][1].verdict === 'applied') opts[0][1].set();
  return opts[0][1].verdict;
}

// ── числа умений, которых нет в разборе Tencent ────────────────────────────
// «Armor Shred: 10% → 15%», «Healing: 9% ~ 18% (based on level) → …»: Riot назвал и «было», и «стало»,
// значит число точное. Заводим у умения отдельную переменную (v.riot — метка Riot, v.label — подпись ru).
const OTHER_MODE = /\baram\b|arena|\baaa\b|urf/i;
const lvlRange = (t) => { const m = String(t).match(/^\s*([\d.]+)\s*(%?)\s*[~–-]\s*([\d.]+)\s*(%?)\s*\((?:based on|scales? with) level\)\s*$/i); return m ? { base: [+m[1]], hi: [+m[3]], pct: !!(m[2] || m[4]) } : null; };
// Сторона строки → список { key, list, pct, tail }: одно простое число/ряд, размах по уровням или «база + доли»
function riotParts(text, label) {
  const l = lvlRange(text);
  if (l) return [{ key: `${label}|lo`, list: l.base, pct: l.pct, tail: ' на 1 уровне' }, { key: `${label}|hi`, list: l.hi, pct: l.pct, tail: ' на 15 уровне' }];
  const s = side(text);
  if (!s) return null;
  const out = s.base ? [{ key: label, list: s.base, pct: s.pct, tail: '' }] : [];
  for (const q of s.ratios) out.push({ key: `${label}|${q.stat}`, list: q.pct, pct: true, tail: `: доля ${RATIO_RU[q.stat] || q.stat}` });
  return out;
}
const RATIO_RU = { ad: 'силы атаки', bonusAd: 'доп. силы атаки', ap: 'силы умений', maxHp: 'макс. здоровья', bonusHp: 'доп. здоровья', armor: 'брони', bonusArmor: 'доп. брони', mr: 'сопр. магии', bonusMr: 'доп. сопр. магии', maxMana: 'макс. маны', targetMaxHp: 'макс. здоровья цели', targetMissingHp: 'недостающего здоровья цели', targetCurrentHp: 'текущего здоровья цели' };
const KNOWN_VAR = { 'bonus attack damage': '额外攻击力', 'attack speed': '攻速加成' }; // у Tencent уже есть такое поле
const rowKey = (r) => String(r.label || '').trim().toLowerCase();
// Переменные строки r у умения: { v, b, a } или null, если хоть одной нет
function riotVars(sp, r) {
  const b = riotParts(r.before, rowKey(r)), a = riotParts(r.after, rowKey(r));
  if (!b?.length || !a || b.length !== a.length || b.some((x, i) => x.key !== a[i].key)) return null;
  const L = b.map((x, i) => ({ v: (sp.vars || []).find((v) => v.riot === x.key), b: x, a: a[i] }));
  return L.every((x) => x.v) ? L : null;
}
function applyRiotVar(sp, r) {
  const L = riotVars(sp, r);
  if (!L) return null;
  const res = L.map(({ v, b, a }) => applyVar(v, v.ranks.length, b.list, a.list, b.pct));
  if (res.some((x) => !x || x.verdict === 'conflict')) return null;
  res.forEach((x) => { if (x.verdict === 'applied') x.set(); });
  return res.some((x) => x.verdict === 'applied') ? 'applied' : 'already';
}
// Завести переменные для строки (со значением «было»)
function seedRiotVar(sp, r) {
  if (/^cooldown$|^(mana )?cost$|ratio/i.test(r.label || '') || OTHER_MODE.test(r.part || '')) return false;
  const b = riotParts(r.before, rowKey(r)), a = riotParts(r.after, rowKey(r));
  if (!b?.length || !a || b.length !== a.length || b.some((x, i) => x.key !== a[i].key || x.pct !== a[i].pct)) return false;
  const n = sp.formulas?.length || sp.textCN?.length || 1;
  if (![...b, ...a].every((x) => fits(x.list, n))) return false;
  // такое же число уже стоит в формуле, но однозначно не нашлось — второе рядом не показываем
  if (n > 1 && b[0].list.length === n && sp.formulas.length && sp.formulas[0].some((_, j) => sp.formulas.every((f, i) => f[j]?.base === b[0].list[i]))) return false;
  let ru = String(r.lineRu || '').split(/[:：]/)[0].trim();
  if (!ru || ru.length > 70 || /→/.test(ru)) return false;
  if (b.some((x) => x.tail.startsWith(':')) && r.partRu) ru = `${r.partRu}, ${ru[0].toLowerCase()}${ru.slice(1)}`; // «Урон» без формы умения непонятен
  b.forEach((x, i) => {
    if ((sp.vars || []).some((v) => v.riot === x.key)) return;
    const len = Math.max(x.list.length, a[i].list.length);
    const ranks = asRanks(x.list, len).map((q) => `${q}${x.pct ? '%' : ''}`);
    const type = KNOWN_VAR[x.key], own = type && (sp.vars || []).find((v) => v.type === type);
    if (own) { own.ranks = ranks; own.riot = x.key; return; } // вспомогательное поле Tencent устарело: верим Riot
    (sp.vars ||= []).push({ type: type || `riot:${key(r.part)}|${x.key}`, ranks, riot: x.key, ...(type ? {} : { label: ru[0].toLowerCase() + ru.slice(1) + x.tail }) });
  });
  return true;
}

// ── предмет ─────────────────────────────────────────────────────────────────
export const ITEM_STATS = [
  [/^attack damage$/i, 'ad'], [/^ability power$/i, 'ap'], [/^(max(imum)? )?health$/i, 'hp'], [/^armor$/i, 'armor'],
  [/^magic resist(ance)?$/i, 'mr'], [/^(max(imum)? )?mana$/i, 'mana'], [/^ability haste$/i, 'haste'],
  [/^attack speed$/i, 'attackSpeedPct'], [/^crit(ical)? (strike )?(chance|rate)$/i, 'critPct'], [/^armor penetration$/i, 'armorPen', 'armorPenPct'],
  [/^magic penetration$/i, 'magicPen', 'magicPenPct'], [/^movement speed$/i, 'moveSpeed', 'moveSpeedPct'], [/^tenacity$/i, 'tenacityPct'], [/^(life ?steal|physical vamp)$/i, 'lifestealPct'],
  [/^omnivamp$/i, 'omnivampPct'], [/^(base )?mana regen(eration)?$/i, 'manaRegenPct'], [/^(base )?health regen(eration)?$/i, 'hpRegenPct'], [/^heal(ing)? and shield(ing)? power$/i, 'healPowerPct'],
];
// число с процентом и без — разные поля: «Armor Penetration: 30%» и «Armor Penetration: 18»
export const itemStatKey = (label, text) => { const d = ITEM_STATS.find(([re]) => re.test(String(label).trim())); return d ? (/%/.test(text) && d[2]) || d[1] : null; };
function applyItem(it, r) {
  const b = nums(r.before), a = nums(r.after);
  if (!b || !a || b.length !== 1 || a.length !== 1) return 'textOnly';
  if (/^(total )?(price|cost)$/i.test(r.label)) {
    const v = verdict([it.price], b, a);
    if (v === 'applied') it.price = a[0];
    return v;
  }
  // статы предмета — только из раздела Base Stats: у пассивки тоже бывает «Attack Speed: 30% → 25%»
  if (r.part && !/^(base )?stats?$/i.test(r.part)) return 'textOnly';
  const k = itemStatKey(r.label, r.after);
  if (!k || it.stats?.[k] == null) return 'textOnly';
  const v = verdict([it.stats[k]], b, a);
  if (v === 'applied') it.stats[k] = a[0];
  return v;
}

// Название умения → слот. Riot сам пишет то Judgment, то Judgement — допускаем одну букву разницы.
function slotOf(names, title) {
  // «(2) Twisted Timeflow» — номер кнопки в игре
  const no = String(title).match(/^\s*\(([1-4])\)/);
  if (no) return 'qwer'[no[1] - 1];
  // «Sonic Wave / Resonating Strike», «Subject: Torment - Crushing Maw» — любая из частей
  const parts = String(title).split(/\s*\/\s*|\s+-\s+/);
  if (parts.length > 1) { const s = new Set(parts.map((p) => slotOf(names, p)).filter(Boolean)); return s.size === 1 ? [...s][0] : null; }
  const t = key(title);
  const near = (n) => { const k = key(n); if (k === t) return true; if (Math.abs(k.length - t.length) !== 1 || t.length < 7) return false;
    const [a, b] = k.length < t.length ? [k, t] : [t, k]; let i = 0; while (i < a.length && a[i] === b[i]) i++; return a.slice(i) === b.slice(i + 1); };
  const hit = Object.keys(names).filter((s) => names[s].some(near));
  return hit.length === 1 ? hit[0] : null;
}

// ── главное ─────────────────────────────────────────────────────────────────
// snapshot = { meta, champions, items, runes } (не меняется) → { snapshot (копия с поправками), report }
//
// Какие буквы Tencent уже включил, видно по самим числам: у включённого патча почти все
// строки «already». Последний такой = baseline; его и более старые не накладываем
// (иначе устаревшие вспомогательные поля Tencent дают ложные поправки).
export function applyHotfixes(snapshot, notes, abilityNames) {
  const probe = run(snapshot, notes, abilityNames);
  let baseline = -1;
  notes.forEach((n, i) => {
    const x = probe.report.summary[n.patch];
    if ((x.already || 0) >= 2 && (x.already || 0) > (x.applied || 0)) baseline = i;
  });
  const old = notes.slice(0, baseline + 1), fresh = notes.slice(baseline + 1);
  // Tencent обрезает дроби (3.5 → 3). Где Riot назвал точные числа — возвращаем их и в слепок «до»:
  // из вошедших букв берём «стало» (последнее), из невошедших — «было» (первое).
  const before = structuredClone(snapshot), done = new Set();
  const exact = (r, text, once) => {
    const isCd = /^cooldown$/i.test(r.label), k = r.id + r.slot + isCd;
    if (r.kind !== 'champion' || !r.slot || !(isCd || /^(mana )?cost$/i.test(r.label)) || (once && done.has(k))) return;
    if (once) done.add(k);
    const v = before.champions[r.id]?.spells.find((x) => x.slot === r.slot)?.vars?.find((x) => x.type === (isCd ? 'cd' : 'MP'));
    const list = side(text)?.base;
    if (v && fits(list, v.ranks.length) && v.ranks.every((x, i) => eqTrunc(parseFloat(x), at(list, i)))) v.ranks = v.ranks.map((_, i) => String(at(list, i)));
  };
  const was = run(snapshot, fresh, abilityNames).report.rows;
  for (const r of probe.report.rows) if (r.status === 'already' && old.some((n) => n.patch === r.patch)) exact(r, r.after);
  for (const r of was) if (r.status === 'applied') exact(r, r.before, true);
  for (const r of was) if (r.kind === 'champion' && r.slot && r.status === 'textOnly' && r.before != null) {
    const sp = before.champions[r.id]?.spells.find((x) => x.slot === r.slot);
    if (sp) seedRiotVar(sp, r);
  }
  const res = run(before, fresh, abilityNames);
  // Все буквы патча одним списком (для вкладки «Патч»); включённые в справочник — inCalc.
  const oldSet = new Set(old.map((n) => n.patch));
  const official = {
    patches: notes.map((n) => ({ patch: n.patch, date: n.date, url: n.url, rows: n.rows.length, inSource: oldSet.has(n.patch) })),
    rows: [...probe.report.rows.filter((r) => oldSet.has(r.patch)).map((r) => ({ ...r, status: 'inSource', inCalc: true })), ...res.report.rows],
  };
  return { ...res, before, official, baseline: baseline >= 0 ? notes[baseline].patch : null, latest: notes.at(-1)?.patch ?? null, probe: probe.report.summary };
}

export function run(snapshot, notes, abil) {
  const snap = structuredClone(snapshot);
  const champByName = new Map(), itemByName = new Map(), runeByName = new Map();
  for (const c of Object.values(snap.champions || {})) for (const n of [c.nameEN, c.names?.en]) if (n) champByName.set(key(n), c);
  for (const x of Object.values(snap.items || {})) if (x.names?.en) itemByName.set(key(x.names.en), x);
  for (const x of Object.values(snap.runes || {})) for (const n of [x.names?.en, ...(x.aka || [])]) if (n) runeByName.set(key(n), x);

  const rows = [];
  for (const note of notes) for (const r of note.rows) {
    const ent = { champion: champByName, item: itemByName, rune: runeByName }[r.kind]?.get(key(r.name));
    let status = 'textOnly', slot = null;
    if (!ent) status = ['spell', 'battlefield'].includes(r.kind) ? 'textOnly' : 'unknownEntity';
    else if (r.before != null && r.kind === 'champion') {
      if (/^base\s*stats?$/i.test(r.part)) status = applyChampStat(ent, r);
      else {
        const names = abil.get(key(ent.nameEN)) || abil.get(key(ent.names?.en)) || {};
        slot = slotOf(names, r.part);
        const sp = slot && ent.spells.find((s) => s.slot === slot);
        if (sp) status = applyRiotVar(sp, r) ?? applySpell(sp, r);
        else if (r.part && !/aram|arena/i.test(r.part)) {
          // имя умения не узнали: годится, только если числа сошлись ровно у ОДНОГО умения и их несколько
          const fit = (side(r.before)?.base?.length || 0) > 1 ? ent.spells.filter((s) => applySpell(structuredClone(s), r) === 'applied') : [];
          if (fit.length === 1) { slot = fit[0].slot; status = applySpell(fit[0], r); }
        }
      }
    } else if (r.before != null && r.kind === 'item') status = applyItem(ent, r);
    const row = { patch: r.patch, date: r.date, part: r.part, partRu: r.partRu, slot, label: r.label, before: r.before, after: r.after, line: r.line, lineRu: r.lineRu, status, inCalc: status === 'applied' || status === 'already' };
    if (ent) (ent.riot ||= []).push(row);
    rows.push({ kind: r.kind, id: ent?.id ?? null, name: r.name, ...row });
  }
  const summary = {};
  for (const n of notes) {
    const L = rows.filter((x) => x.patch === n.patch);
    summary[n.patch] = { date: n.date, url: n.url, total: L.length };
    for (const x of L) summary[n.patch][x.status] = (summary[n.patch][x.status] || 0) + 1;
  }
  return { snapshot: snap, report: { summary, rows } };
}
