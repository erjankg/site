// ───────────────────────────────────────────────────────────────────────────
// Словарь «id Tencent → наш предмет / руна / заклинание / чемпион».
// Tencent во всей статистике (hero_tech, hero_equip_*, hero_counter_point…) отдаёт ТОЛЬКО
// числовые id (2185, 572112001, 81090101, 10054). Этот скрипт превращает их в имена сайта.
//
//   Запуск:  node data-pipeline/build-tencent-map.mjs [--catalog путь/к/catalog.json]
//   Выход:   data-pipeline/tencent-map.json  + отчёт в консоль (что подтверждено / сомнительно / не найдено)
//
// Источники:
//   • справочники Tencent: game.gtimg.cn/images/lgamem/act/lrlib/js/{equip/equip,rune/rune,skill/skill,heroList/hero_list}.js
//     (CN-имя, цена, иконка; у рун EN-имя чаще всего зашито в файле иконки, у заклинаний — в имени видео)
//   • наш каталог нового сайта: app/src/data/raw/catalog.json (ветка new-site; берётся `git show`,
//     либо путь через --catalog) — даёт EN/RU/slug/иконку/цену
//   • tencent-map-hints.json — ручные подсказки CN→EN там, где автоматом не выходит
//   • wr-stats.json — русские имена чемпионов по heroId
//
// Уверенность (conf):
//   high   — имя есть в каталоге И подтверждено вторым признаком: EN-имя в иконке Tencent
//            или подсказка «=» (сверено по описанию Tencent). Цена НЕ считается: цены кучкуются
//            (2700/2800), 2026-12-17 совпадение цены дало две ложные «high» (2183, 2361).
//   medium — имя есть в каталоге, противоречий нет (перевод CN-имени); цена — только в notes
//   low    — подсказка помечена «?» — показывать с осторожностью
//   none   — сопоставить не удалось (или у нас аналога нет: зелья, ARAM)
// ───────────────────────────────────────────────────────────────────────────

import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const __dirname = dirname(fileURLToPath(import.meta.url));
const LIB = 'https://game.gtimg.cn/images/lgamem/act/lrlib/js';
const OUT = `${__dirname}/tencent-map.json`;

const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const fileOf = (url) => String(url || '').split('/').pop().replace(/\.(png|jpg|webp|mp4)$/i, '');

// 5 попыток: 30–31.12.2026 одна неудача с сервером Tencent оставила весь сайт без имён.
async function getLib(path, tries = 5) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(`${LIB}/${path}.js`, { headers: { 'User-Agent': 'Mozilla/5.0', Referer: 'https://lolm.qq.com/' }, signal: AbortSignal.timeout(20000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const t = await res.text();
      return JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
    } catch (e) {
      if (i >= tries) throw new Error(`${path}: ${e.message} (после ${tries} попыток)`);
      await new Promise((r) => setTimeout(r, i * 3000));
    }
  }
}

function loadCatalog() {
  const i = process.argv.indexOf('--catalog');
  if (i > 0) return { src: process.argv[i + 1], json: JSON.parse(readFileSync(process.argv[i + 1], 'utf8')) };
  const local = `${__dirname}/../app/src/data/raw/catalog.json`;
  if (existsSync(local)) return { src: 'app/src/data/raw/catalog.json', json: JSON.parse(readFileSync(local, 'utf8')) };
  const txt = execFileSync('git', ['show', 'origin/new-site:app/src/data/raw/catalog.json'], { cwd: __dirname, encoding: 'utf8', maxBuffer: 32 << 20 });
  return { src: 'git origin/new-site:app/src/data/raw/catalog.json', json: JSON.parse(txt) };
}

/** EN-имя из файла иконки Tencent, если оно там есть (lol_KrakenSlayer → KrakenSlayer; lol_hhylm → null). */
function enFromIcon(icon, kind) {
  let f = fileOf(icon);
  if (kind === 'item') {
    f = f.replace(/^lol_|^t3x_/, '').replace(/_new$/, '');
    return /[A-Z]/.test(f) ? f : null; // пиньинь-сокращения у Tencent строчные
  }
  // руны: Keystone_Conqueror / Precision_LegendBloodline / Utility_572215001 / Domination_lp
  f = f.replace(/^(Keystone|Offense|Precision|Defen[sc]e|Defencs|Utility|Domination)_/, '').replace(/_rune$/, '');
  return /[A-Z]/.test(f) ? f : null; // hasg / glms / lp / 572215001 — не EN
}

function resolve(kind, entry, hint, catalogByNorm) {
  const notes = [];
  const unsure = typeof hint === 'string' && hint.startsWith('?');
  const byDescription = typeof hint === 'string' && hint.startsWith('=');
  const hintName = typeof hint === 'string' ? hint.replace(/^[?=]/, '') : null;
  const iconEN = enFromIcon(entry.icon, kind);

  if (hint === null) return { en: null, conf: 'none', notes: ['аналога на сайте нет (подсказка null)'] };

  // кандидаты: подсказка → EN из иконки
  const byHint = hintName ? catalogByNorm.get(norm(hintName)) : null;
  const byIcon = iconEN ? catalogByNorm.get(norm(iconEN)) : null;
  const ours = byHint || byIcon;

  if (!ours && byDescription && hintName) {
    // сверено по описанию, но в каталоге сайта такой записи нет — имя верное, каталогу нужно дополнение
    return { en: hintName, ru: null, slug: null, ourIcon: null, conf: 'high', inCatalog: false,
      notes: ['сверено по описанию Tencent', `в каталоге сайта нет «${hintName}» — добавить (RU-имя, иконка)`] };
  }
  if (!ours) {
    if (hintName) notes.push(`подсказки «${hintName}» нет в каталоге`);
    if (iconEN) notes.push(`EN из иконки «${iconEN}» нет в каталоге`);
    return { en: hintName || iconEN, conf: 'none', notes };
  }
  if (byHint && byIcon && byHint !== byIcon) notes.push(`⚠ подсказка (${byHint.en}) ≠ иконка (${byIcon.en})`);

  let second = false;
  if (byIcon === ours) { second = true; notes.push('EN-имя в иконке Tencent совпало'); }
  if (byDescription && byHint === ours) { second = true; notes.push('сверено по описанию Tencent'); }
  if (kind === 'item' && ours.price && entry.price) {
    notes.push(+ours.price === +entry.price ? `цена совпала (${entry.price})` : `цена у нас ${ours.price}, у Tencent ${entry.price} (патч?)`);
  }
  let conf = second ? 'high' : 'medium';
  if (unsure && !second) conf = 'low';
  if (unsure) notes.push('подсказка помечена «?»');
  return { en: ours.en, ru: ours.ru ?? null, slug: ours.id ?? null, ourIcon: ours.icon ?? null, conf, notes };
}

async function main() {
  const hints = JSON.parse(readFileSync(`${__dirname}/tencent-map-hints.json`, 'utf8'));
  const { src: catalogSrc, json: catalog } = loadCatalog();
  const [eq, rn, sk, hl] = await Promise.all([getLib('equip/equip'), getLib('rune/rune'), getLib('skill/skill'), getLib('heroList/hero_list')]);

  const idx = (list) => new Map(list.map((x) => [norm(x.en), x]));
  const itemsByNorm = idx(catalog.items || []);
  const runesByNorm = idx(catalog.runes || []);

  const out = { built: new Date().toISOString(), tencentVersion: eq.version, tencentFileTime: eq.fileTime, catalog: catalogSrc, items: {}, runes: {}, spells: {}, heroes: {} };

  for (const e of eq.equipList) {
    const entry = { cn: e.name, icon: e.iconPath, price: +e.price || null, level: e.level, type: e.type };
    const r = resolve('item', entry, hints.items[e.equipId], itemsByNorm);
    out.items[e.equipId] = { ...entry, ...r };
  }
  for (const x of rn.runeList) {
    const entry = { cn: x.name, icon: x.iconPath, path: x.type };
    const r = resolve('rune', entry, hints.runes[x.runeId], runesByNorm);
    out.runes[x.runeId] = { ...entry, ...r };
  }
  for (const s of sk.skillList) {
    const en = fileOf(s.video).replace(/^SummonSkill\//, '') || null; // SummonSkill/Ghost.mp4 → Ghost
    const ru = hints.spellsRu[en] ?? null;
    out.spells[s.skillId] = {
      cn: s.name, icon: s.iconPath, en, ru,
      slug: ru ? en.toLowerCase() : null,
      ourIcon: ru ? `/icons/spells/${en.toLowerCase()}.png` : null,
      conf: ru ? 'high' : 'none',
      notes: ru ? ['EN-имя из видео Tencent'] : [`только ARAM/вне ранкеда (${s.mode})`],
    };
  }

  // чемпионы: EN из постера, RU — из wr-stats.json (там словарь имён)
  const ruById = {};
  try { for (const c of JSON.parse(readFileSync(`${__dirname}/wr-stats.json`, 'utf8')).champions) ruById[c.heroId] = c.name; } catch { /* нет файла — без RU */ }
  for (const h of Object.values(hl.heroList || hl)) {
    const en = String(h.poster || '').match(/\/([A-Za-z]+)_\d+\.jpg/)?.[1] ?? null;
    out.heroes[h.heroId] = { en, cn: h.name, ru: ruById[h.heroId] && ruById[h.heroId] !== en ? ruById[h.heroId] : null };
  }

  // названия, которых нет в каталоге (names-fix.json: из русских патч-нотов Riot)
  const fix = JSON.parse(readFileSync(`${__dirname}/names-fix.json`, 'utf8'));
  for (const kind of ['items', 'runes', 'heroes']) for (const [id, n] of Object.entries(fix[kind])) if (out[kind][id]) Object.assign(out[kind][id], n.en ? { en: n.en } : {}, { ru: n.ru });

  // ── отчёт ──
  const report = {};
  for (const kind of ['items', 'runes', 'spells']) {
    const vals = Object.entries(out[kind]);
    report[kind] = Object.fromEntries(['high', 'medium', 'low', 'none'].map((c) => [c, vals.filter(([, v]) => v.conf === c).length]));
    console.log(`\n${kind}: всего ${vals.length} → ${JSON.stringify(report[kind])}`);
    for (const [id, v] of vals) if (v.conf === 'low' || v.conf === 'none' || v.notes.some((n) => n.startsWith('⚠')))
      console.log(`  [${v.conf}] ${id} ${v.cn} → ${v.en ?? '—'} · ${v.notes.join('; ')}`);
  }
  const used = new Set([...Object.values(out.items).map((v) => v.slug), ...Object.values(out.runes).map((v) => v.slug)].filter(Boolean));
  const ourUnmatched = [...(catalog.items || []), ...(catalog.runes || [])].filter((x) => !used.has(x.id)).map((x) => x.en);
  console.log(`\nНаших записей каталога без id Tencent: ${ourUnmatched.length} (чары/энчанты, старые или WR-only предметы)`);
  console.log('  ' + ourUnmatched.join(' · '));
  // ── СИГНАЛ: новые id без названия (после патча Tencent добавляет предметы/руны) ──
  // (а) в справочнике Tencent появился id, на который нет ни подсказки, ни EN-имени в иконке;
  // (б) id встречается в собранной стате hero-tech, но в словаре его нет / он без надёжного имени.
  const fresh = [];
  for (const kind of ['items', 'runes']) {
    for (const [id, v] of Object.entries(out[kind])) {
      if (v.conf === 'none' && hints[kind]?.[id] === undefined) fresh.push(`${kind} ${id} ${v.cn} (нет подсказки${v.en ? ', EN из иконки «' + v.en + '» нет в каталоге' : ''})`);
    }
  }
  const usedUnknown = new Map();
  const htDir = `${__dirname}/hero-tech`;
  if (existsSync(htDir)) {
    const seen = (kind, id) => {
      const v = out[kind][id];
      if (v && v.conf !== 'none' && v.conf !== 'low') return;
      const key = `${kind} ${id} ${v ? v.cn + ' [' + v.conf + ']' : '— нет в справочнике Tencent'}`;
      usedUnknown.set(key, (usedUnknown.get(key) || 0) + 1);
    };
    for (const f of readdirSync(htDir).filter((n) => n.endsWith('.json'))) {
      const h = JSON.parse(readFileSync(`${htDir}/${f}`, 'utf8'));
      for (const r of h.roles || []) for (const st of Object.values(r.ranks || {})) {
        for (const x of st.core || []) x.items.forEach((i) => seen('items', i));
        for (const x of st.boots || []) seen('items', x.item);
        for (const x of st.runes || []) x.runes.forEach((i) => seen('runes', i));
        for (const x of st.spells || []) x.spells.forEach((i) => seen('spells', i));
      }
    }
  }
  const gh = process.env.GITHUB_ACTIONS ? '::warning::' : '⚠ ';
  if (fresh.length) {
    console.log(`\n${gh}Новые id Tencent без названия (${fresh.length}) — допиши в tencent-map-hints.json:`);
    for (const x of fresh) console.log('  ' + x);
  }
  if (usedUnknown.size) {
    console.log(`\n${gh}В стате hero-tech встречаются id без надёжного имени (${usedUnknown.size}):`);
    for (const [k, n] of [...usedUnknown].sort((a, b) => b[1] - a[1])) console.log(`  ${k} ×${n}`);
  }
  out.report = { ...report, ourUnmatched, freshWithoutName: fresh, usedWithoutName: Object.fromEntries(usedUnknown) };

  writeFileSync(OUT, JSON.stringify(out, null, 2), 'utf8');
  console.log(`\n✓ Записано: ${OUT}`);
}

main().catch((e) => { console.error('✗ Ошибка:', e.message); process.exit(1); });
