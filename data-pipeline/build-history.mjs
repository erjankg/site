// ───────────────────────────────────────────────────────────────────────────
// ИСТОРИЯ ЦИФР с 7.0 → patches/<текущий>/history.json
//
// Полных слепков старых патчей не существует, но есть все патч-ноты Riot («было → стало»).
// Берём сегодняшний слепок и отматываем назад: от нового патча к старому ставим «было» вместо «стало».
// Строка не сошлась с нашими числами → число не трогаем, а строку показываем текстом (text[].inCalc=false).
// Опора: архивный справочник предметов 7.0 — им проверяем и поправляем предметы.
//
// Формат: { from, to, patches:[{patch,date}], undo:{champion|item|rune:{id:[{p,k,v}]}}, effects:{item|rune:{id}},
//           born:{item:{id:патч}}, text:{kind:{id:[строки Riot]}}, varLabels }
//   undo: v — значение поля k ДО патча p. Состояние на патче X = отменить все записи новее X (rewind в wr-calc.mjs).
//
// Запуск: node data-pipeline/build-history.mjs <папка ветки data-patches>
// ───────────────────────────────────────────────────────────────────────────
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { run, fetchAbilityNames, itemStatKey } from './hotfix-overlay.mjs';
import { parseEffects, parseRiot, passiveText } from './effects.mjs';
import { VAR_LABEL } from './diff-patch-snapshots.mjs';

const REPO = process.argv[2];
const FROM = '7.0';
const J = (p) => JSON.parse(readFileSync(join(REPO, p), 'utf8'));
const ord = (v) => { const m = String(v).match(/^(\d+)\.(\d+)([a-z]?)/); return m ? +m[1] * 1e4 + +m[2] * 100 + (m[3] ? m[3].charCodeAt(0) - 96 : 0) : -1; };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const index = J('patches.json');
const CUR = index.current;
const order = readdirSync(join(REPO, 'patches')).filter((p) => ord(p) >= ord(FROM) && ord(p) <= ord(CUR) && existsSync(join(REPO, 'patches', p, 'notes.json'))).sort((a, b) => ord(b) - ord(a));
const notes = Object.fromEntries(order.map((p) => [p, J(`patches/${p}/notes.json`)]));

let snap = { champions: J(`patches/${CUR}/champions.json`), items: J(`patches/${CUR}/items.json`), runes: J(`patches/${CUR}/runes.json`) };
const effects = { item: {}, rune: {} };
for (const it of Object.values(snap.items)) { const e = parseEffects(passiveText(it.textCN), it.id); if (e.m.length || e.gains) effects.item[it.id] = e; }
for (const r of Object.values(snap.runes)) { const e = parseEffects(r.textCN, r.id); if (e.m.length) effects.rune[r.id] = e; }

const undo = { champion: {}, item: {}, rune: {} };
const text = { champion: {}, item: {}, rune: {} };
const put = (kind, id, p, k, v) => (undo[kind][id] ||= []).push({ p, k, v: v ?? null });

// ── крит: база всех чемпионов и личные множители ─────────────────────────────
const critMult = {}; // имя → [[патч, %]] от старого к новому
const critBase = [];
for (const p of [...order].reverse()) for (const r of notes[p].rows) {
  let m;
  if (/^Base Critical Strike Damage$/i.test(r.label || '')) critBase.push([p, parseFloat(r.before), parseFloat(r.after)]);
  else if (r.kind === 'champion' && r.id && (m = r.line.match(/(?:attacks|strikes)\b.*?\b(\d+)% of normal critical strike damage/i))) (critMult[r.id] ||= []).push([p, 100, +m[1]]);
  else if (r.kind === 'champion' && r.id && /^Standard Critical Strike Damage$/i.test(r.label || '')) (critMult[r.id] ||= []).push([p, parseFloat(r.before), parseFloat(r.after)]);
}
// ── скорость атаки (официальная таблица Riot 7.3) и дальность: [[с какого патча, значение], …] от нового к старому ──
const HERE = dirname(fileURLToPath(import.meta.url));
const local = (f) => JSON.parse(readFileSync(join(HERE, f), 'utf8'));
const ATK = local('wr-attack.json');
const attack = {}, range = {};
for (const c of Object.values(snap.champions)) {
  const own = (p) => notes[p].rows.filter((r) => r.kind === 'champion' && r.id === c.id && !r.mode && /^base/i.test(r.part || '')).map((r) => r.line);
  if (ATK.as[c.nameEN]) {
    let cur = [...ATK.as[c.nameEN]];
    const line = [[ATK.asFrom, cur]];
    for (const p of [...order].reverse()) {
      if (ord(p) <= ord(ATK.asFrom)) continue;
      const next = [...cur];
      for (const l of own(p)) {
        const m = l.match(/^(Attack Speed Ratio|Base Attack Speed|Base Bonus Attack Speed|Attack Speed per level)\s*[:：]?\s*[\d.]+\s*→\s*([\d.]+)/i);
        if (m) next[['attack speed ratio', 'base attack speed', 'base bonus attack speed', 'attack speed per level'].indexOf(m[1].toLowerCase())] = +m[2];
      }
      if (!same(next, cur)) line.unshift([p, (cur = next)]);
    }
    attack[c.id] = line;
  }
  if (ATK.range[c.nameEN]) {
    let cur = ATK.range[c.nameEN];
    const line = [];
    for (const p of order) {
      if (ord(p) <= ord(FROM)) break;
      for (const l of own(p)) {
        const m = l.match(/^(?:Basic |Base )?Attack Range\s*[:：]\s*([\d.]+)\s*→\s*([\d.]+)/i);
        if (!m) continue;
        const [was, now] = [m[1], m[2]].map((x) => (+x < 20 ? Math.round(+x * 100) : +x)); // Riot пишет то 5.45, то 545
        if (now !== cur) console.log(`::warning::дальность ${c.nameEN}: в нотах ${p} ${now}, у нас ${cur}`);
        line.push([p, now]);
        cur = was;
      }
    }
    range[c.id] = [...line, [FROM, cur]];
  }
}

const riotLabels = Object.fromEntries(Object.values(snap.champions).flatMap((c) => c.spells).flatMap((s) => s.vars || []).filter((v) => v.label).map((v) => [v.type, v.label]));

// ── подписи чисел умений и рост с уровнем: сверяем с сегодняшними формулами ──
const labels = {}, levels = {};
const spellOf = (name, slot) => { const c = Object.values(snap.champions).find((x) => x.nameEN === name); return [c, c?.spells.find((s) => s.slot === slot)]; };
const lost = [];
for (const l of readFileSync(join(HERE, 'texts/ability-labels.txt'), 'utf8').split(/\r?\n/)) {
  const m = l.match(/^(\w+)\.(\w+)\/(\d+) (.+)$/);
  if (!m) continue;
  const [c, s] = spellOf(m[1], m[2]);
  if (!s || s.formulas.at(-1)?.length !== +m[3]) { lost.push(`${m[1]}.${m[2]}`); continue; }
  const row = Array(+m[3]).fill(null);
  for (const x of m[4].split('; ')) { const i = x.indexOf('='); row[+x.slice(0, i)] = x.slice(i + 1); }
  (labels[c.id] ||= {})[m[2]] = row;
}
for (const [k, v] of Object.entries(local('level-scaling.json'))) {
  if (k === '_') continue;
  const [name, slot, n] = k.split('.');
  const [c, s] = spellOf(name, slot);
  const f = s?.formulas.at(-1)?.[+n];
  if (!f || (v.tencent != null && f.base !== v.tencent) || (v.unknown && !f.unknown)) { lost.push(k); continue; }
  const { src, tencent, unknown, ...fix } = v;
  ((levels[c.id] ||= {})[slot] ||= []).push({ i: +n, ...(tencent != null ? { was: tencent } : {}), ...fix });
}
if (lost.length) console.log(`::warning::числа изменились, подписи/рост с уровнем надо перепроверить: ${lost.join(', ')}`);

const critNow = critBase.at(-1)?.[2] ?? 200;
const critOf = (id, upTo) => {
  const base = critBase.filter(([p]) => ord(p) <= ord(upTo)).at(-1)?.[2] ?? critBase[0]?.[1] ?? 200;
  const mult = (critMult[id] || []).filter(([p]) => ord(p) <= ord(upTo)).at(-1)?.[2] ?? 100;
  return { v: +(base * mult / 100).toFixed(1), mult };
};
for (const c of Object.values(snap.champions)) c.stats.CritDmg = critOf(c.id, CUR).v;

// ── пассивка/руна: найти число «стало» и поставить «было» ────────────────────
const LABEL_CAT = [[/^attack damage$/i, ['ad']], [/cooldown/i, ['cd']], [/attack speed/i, ['as', 'asDown']], [/slow/i, ['slow']], [/movement speed/i, ['ms', 'slow']], [/shield/i, ['shield', 'shieldDown', 'healPower']], [/heal|restor|regen|recover/i, ['heal', 'healPower']],
  [/critical|crit/i, ['critDmg', 'crit']], [/haste/i, ['haste', 'ultHaste']], [/vamp|steal/i, ['omni']], [/resist|armor/i, ['resists', 'armor', 'mr', 'armorDown', 'mrDown', 'armorPenPct', 'magicPenPct']],
  [/damage/i, ['damage', 'amp', 'reduce']], [/ability power/i, ['ap', 'apAmp']], [/health/i, ['hp', 'heal', 'shield']], [/mana/i, ['mana', 'manaBack']]];
const pairOf = (t) => { // «380 - 700 (melee) / 320 - 550 (Ranged)»
  const m = String(t).match(/^(.*?)\(?\bmelee\b\)?[:\s]*\/?\s*(.*?)\(?\branged\b\)?\s*$/i);
  return m && m[1] && m[2] ? [m[1].trim(), m[2].trim()] : null;
};
const eqList = (a, b) => a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) < 1e-6);
const pcts = (l) => l.map((r) => r.pct).sort((x, y) => x - y);
function swapOne(list, label, now, was) {
  const N = parseRiot(now), W = parseRiot(was);
  if (!N || !W || !list) return false;
  const cats = LABEL_CAT.find(([re]) => re.test(label || ''))?.[1];
  const fit = (e) => !cats || cats.includes(e.cat);
  const hit = list.filter((e) => fit(e) && eqList(e.base, N.base || [0, 0]) && eqList(pcts(e.ratios), pcts(N.ratios)));
  if (hit.length === 1) {
    const e = hit[0];
    e.base = W.base || [0, 0];
    if (W.ratios.length === e.ratios.length && N.ratios.every((r, i) => W.ratios[i].stat === r.stat)) {
      const map = new Map(N.ratios.map((r, i) => [r.pct, W.ratios[i].pct]));
      e.ratios = e.ratios.map((r) => ({ ...r, pct: map.get(r.pct) }));
    } else e.ratios = W.ratios;
    return true;
  }
  // «Ability Power ratio: 45% → 50%», «Damage: 2% → 3%» (доля здоровья): одна доля в одном месте
  if (N.ratios.length || W.ratios.length || N.unit !== '%' || W.unit !== '%') return false;
  const r2 = list.filter((e) => fit(e) || /ratio|based on|conver/i.test(label || '')).flatMap((e) => e.ratios).filter((r) => Math.abs(r.pct - N.base[0]) < 1e-6);
  if (r2.length !== 1) return false;
  r2[0].pct = W.base[0];
  return true;
}
function swapEffect(fx, r) {
  if (!fx) return false;
  const a = pairOf(r.after), b = pairOf(r.before);
  if (a && b) {
    const t = structuredClone(fx);
    t.r ||= structuredClone(t.m);
    const ok = [swapOne(t.m, r.label, a[0], b[0]), swapOne(t.r, r.label, a[1], b[1])];
    if (ok.every(Boolean)) { Object.assign(fx, t); return true; }
    return false;
  }
  const ok = swapOne(fx.m, r.label, r.after, r.before);
  const ok2 = fx.r ? swapOne(fx.r, r.label, r.after, r.before) : false;
  if (ok || ok2) for (const g of fx.gains || []) { const N = parseRiot(r.after), W = parseRiot(r.before); if (N?.base && W?.base) for (const k of ['pct', 'flat']) if (g[k] === N.base[0]) g[k] = W.base[0]; }
  return ok || ok2;
}

// ── хотфиксы Riot, которых ещё нет в справочнике Tencent: накладываем на пассивки вперёд («было» → «стало»).
// Когда Tencent обновится сам, «было» не найдётся и строка просто пропустится.
const upTo = J(`patches/${CUR}/meta.json`).includesUpTo;
if (upTo) for (const p of [...order].reverse()) {
  if (ord(p) <= ord(upTo)) continue;
  for (const r of notes[p].rows) if (['item', 'rune'].includes(r.kind) && r.id && !r.mode && r.before != null && r.after != null && !/^base\s*stats?$/i.test(r.part || ''))
    swapEffect(effects[r.kind][r.id], { ...r, before: r.after, after: r.before });
}
const live = structuredClone(effects);

// ── отмотка ─────────────────────────────────────────────────────────────────
const abil = await fetchAbilityNames().catch((e) => { throw new Error(`имена умений не загрузились: ${e.message}`); });
const stat = { ok: 0, text: 0 };
const loose = {}; // предмет → патчи, где остались строки без чисел
const OTHER_MODE = /aram|arena|\baaa\b|урф|urf/i;
for (const p of order) {
  if (ord(p) === ord(FROM)) break;
  const all = notes[p].rows.filter((r) => ['champion', 'item', 'rune'].includes(r.kind) && r.id && !r.mode && !OTHER_MODE.test(r.part || '') && !/^damage (dealt|taken)$/i.test(r.label || '')).reverse();
  const before = structuredClone(snap), fxBefore = structuredClone(effects);
  const num = all.filter((r) => r.before != null && r.after != null);
  const res = run(snap, [{ patch: p, rows: num.map((r) => ({ ...r, part: /^base/i.test(r.part || '') ? 'Base Stats' : r.part, before: r.after, after: r.before })) }], abil);
  snap = res.snapshot;
  for (const g of Object.values(snap)) for (const e of Object.values(g)) delete e.riot;
  const status = new Map(num.map((r, i) => [r, res.report.rows[i]]));
  for (const r of all) {
    const st = status.get(r);
    let ok = st && (st.status === 'applied' || st.status === 'already');
    if (!ok && r.kind !== 'champion' && st) ok = swapEffect(effects[r.kind][r.id], r);
    if (!ok && r.kind === 'item') {
      const it = snap.items[r.id], m = r.line.match(/^\[(New|Removed)\]\s*([A-Za-z ]+):\s*\+?([\d.]+)(%?)$/i) || r.line.match(/^([\d.]+)(%?)\s+([A-Za-z ]+?)\s*(?:→|->)\s*(removed)$/i);
      const [kind, label, v, pc] = !m ? [] : m[4] && /removed/i.test(m[4]) ? ['removed', m[3], m[1], m[2]] : [m[1], m[2], m[3], m[4]];
      const k = label && itemStatKey(label, v + pc);
      if (it && k && /new/i.test(kind) && it.stats[k] === +v) { delete it.stats[k]; ok = true; }
      else if (it && k && /removed/i.test(kind) && it.stats[k] == null) { it.stats[k] = +v; ok = true; }
    }
    // скорость атаки и дальность чемпиона ведёт своя таблица (attack/range ниже) — строка учтена в цифрах
    if (r.kind === 'champion' && /^base/i.test(r.part || '') && /^(attack speed ratio|base attack speed|base bonus attack speed|attack speed per level|(base |basic )?attack range)$/i.test(r.label || '') && (attack[r.id] || range[r.id])) ok = true;
    if (/^Standard Critical Strike Damage$/i.test(r.label || '') || /normal critical strike damage/i.test(r.line)) ok = ok || !!critMult[r.id];
    if (st) stat[ok ? 'ok' : 'text']++;
    if (!ok && r.kind === 'item') (loose[r.id] ||= new Map()).set(p, (loose[r.id].get(p) || 0) + 1);
    if (r.line && r.line.length > 12) (text[r.kind][r.id] ||= []).push({ p, part: r.part || '', partRu: r.partRu || null, line: r.line, lineRu: r.lineRu || null, slot: st?.slot || null, inCalc: !!ok });
  }
  // предыдущий патч = всё, что старше p
  const prev = order[order.indexOf(p) + 1];
  for (const c of Object.values(snap.champions)) {
    c.stats.CritDmg = critOf(c.id, prev).v;
    const o = before.champions[c.id];
    if (!same(o.stats, c.stats)) put('champion', c.id, p, 'stats', Object.fromEntries(Object.keys(c.stats).filter((k) => c.stats[k] !== o.stats[k]).map((k) => [k, c.stats[k]])));
    c.spells.forEach((s, i) => {
      const f = (x) => ({ cd: x.cd, cost: x.cost, vars: x.vars, formulas: x.formulas.map((l) => l.map(({ text: _t, shown: _s, ...y }) => y)) });
      if (!same(f(s), f(o.spells[i]))) put('champion', c.id, p, `spell:${s.slot}`, f(s));
    });
  }
  for (const it of Object.values(snap.items)) {
    const o = before.items[it.id];
    if (it.price !== o.price) put('item', it.id, p, 'price', it.price);
    if (!same(it.stats, o.stats)) put('item', it.id, p, 'itemStats', { ...it.stats });
  }
  for (const kind of ['item', 'rune']) for (const id of Object.keys(effects[kind])) if (!same(effects[kind][id], fxBefore[kind][id])) put(kind, id, p, 'effects', structuredClone(effects[kind][id]));
}

// ── предметы: сверка с архивом 7.0 и даты появления ─────────────────────────
const born = { item: {} };
const check = { same: 0, fixed: 0 };
if (existsSync(join(REPO, 'patches', FROM, 'items.json'))) {
  const arch = J(`patches/${FROM}/items.json`);
  const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  for (const it of Object.values(snap.items)) {
    const a = arch[it.id];
    if (!a) {
      // описан с нуля («Price: 3000» без «было») → в этом патче и появился
      const p = [...order].reverse().find((x) => notes[x].rows.some((r) => r.kind === 'item' && (r.id === it.id || norm(r.name) === norm(it.names?.en)) && r.before == null && /^(total )?(price|cost):\s*\d/i.test(r.line)));
      const earlier = p && [...order].reverse().some((x) => ord(x) < ord(p) && notes[x].rows.some((r) => r.kind === 'item' && r.id === it.id && r.before != null));
      if (p && !earlier) born.item[it.id] = p;
      continue;
    }
    // патч, в который относим несошедшееся: где больше всего неразобранных строк об этом предмете
    const where = [...(loose[it.id] || [])].sort((x, y) => y[1] - x[1])[0]?.[0] || '7.3';
    const fa = parseEffects(passiveText(a.textCN), it.id), fx = effects.item[it.id];
    const fix = [];
    if (a.price && a.price !== it.price) fix.push(['price', a.price]);
    if (!same(Object.entries(a.stats).sort(), Object.entries(it.stats).sort())) fix.push(['itemStats', a.stats]);
    if (!same(fa.m, fx?.m || []) || !same(fa.gains, fx?.gains)) fix.push(['effects', fa.m.length || fa.gains ? fa : null]);
    if (!fix.length) { check.same++; continue; }
    check.fixed++;
    const list = (undo.item[it.id] ||= []);
    for (const [k, v] of fix) {
      // все более старые записи того же поля должны прийти к архивному значению
      undo.item[it.id] = undo.item[it.id].filter((u) => !(u.k === k && ord(u.p) <= ord(where)));
      undo.item[it.id].push({ p: where, k, v, approx: true });
    }
    void list;
  }
}
for (const kind of Object.keys(undo)) for (const id of Object.keys(undo[kind])) { undo[kind][id].sort((a, b) => ord(b.p) - ord(a.p)); if (!undo[kind][id].length) delete undo[kind][id]; }

const out = {
  from: FROM, to: CUR,
  patches: order.map((p) => ({ patch: p, date: notes[p].date })),
  crit: { base: critNow, mult: Object.fromEntries(Object.keys(critMult).map((id) => [id, critOf(id, CUR).mult])) },
  attack, range, labels, levels,
  undo, effects: live, born, text, varLabels: { ...VAR_LABEL, ...riotLabels },
};
const file = join(REPO, 'patches', CUR, 'history.json');
writeFileSync(file, JSON.stringify(out));
// крит. урон — и в лёгкий stats.json для вкладки «Статы»
const sf = join(REPO, 'patches', CUR, 'stats.json'), sj = JSON.parse(readFileSync(sf, 'utf8'));
for (const [id, c] of Object.entries(sj.champions)) { const k = critOf(id, CUR); c.CritDmg = k.v; if (k.mult !== 100) c.CritMult = k.mult; else delete c.CritMult; if (attack[id]) c.AS = attack[id][0][1]; else delete c.AS; if (range[id]) c.Range = range[id][0][1]; else delete c.Range; }
writeFileSync(sf, JSON.stringify(sj));
const total = stat.ok + stat.text;
console.log(`✓ history.json: ${FROM} → ${CUR}, патчей ${order.length}; строк «было → стало» ${total}, в цифры вошло ${stat.ok} (${Math.round((stat.ok / total) * 100)}%), остальные текстом; предметы с архивом ${FROM}: совпало ${check.same}, поправлено ${check.fixed}; ${(JSON.stringify(out).length / 1024).toFixed(0)} КБ`);
if (total > 200 && stat.ok / total < 0.35) { console.error('✗ сошлось слишком мало строк — историю не публикую'); process.exit(1); }
