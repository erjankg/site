// ───────────────────────────────────────────────────────────────────────────
// Полная стата чемпиона Wild Rift с Tencent: линии × ранги → WR/PR/BR/тир, матчапы,
// напарники, связки предметов, ботинки, руны, заклинания, про-билды.
//
//   Запуск:  node data-pipeline/fetch-hero-tech.mjs 10054 10001   — выбранные hero_id
//            node data-pipeline/fetch-hero-tech.mjs               — ВСЕ чемпионы (hero_list.js)
//   Выход:   data-pipeline/hero-tech/hero_<id>_stats.json  (UTF-8, indent 2)
//   Вызывается ежедневным роботом (.github/workflows/update-data.yml).
//   Имена по id (предметы/руны/заклинания/чемпионы) — в tencent-map.json (build-tencent-map.mjs).
//
// Источники (все https://mlol.qt.qq.com/go/lgame_battle_info/…; найдены в js страницы
// lolm.qq.com/act/a20210602strategy/js/hero_strategy_v2.js):
//   hero_rank_list_v2            — WR/PR/BR/тир/тренд всех чемпов, срезы 0..4 (0 = все ранги)   [1 запрос на прогон]
//   hero_tech?hero_id&mode…      — места WR/PR, даты, про-билды anchor_recommend
//   hero_counter_point?hero_id   — матчапы: ~30 соперников на линию
//   hero_best_partner?hero_id    — напарники (WR в одной команде), без разбивки по линиям/рангам
//   hero_equip_core / _shoe / _rune / _skill ?hero_id — связки 3 core-предметов / ботинки / наборы рун / пары заклинаний
//
// ★ Ранги: уровень 1..4 одинаков в hero_tech, hero_equip_*, hero_counter_point и срезах rank_list 1..4
//   (1 Алмаз+ · 2 Мастер+ · 3 Претендент+ · 4 Пик). Срез 0 rank_list = все ранги (подробностей нет).
// ★ Линии: hero_tech и rank_list — 4=Саппорт, 5=Лес; hero_counter_point и hero_equip_* — НАОБОРОТ
//   (4=Лес, 5=Саппорт). Сверено на Амуму (лес) и Жанне (сапп). Сырые индексы пишем в posRaw.
// ───────────────────────────────────────────────────────────────────────────

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const BASE = 'https://mlol.qt.qq.com/go/lgame_battle_info/';
const HERO_URL = 'https://game.gtimg.cn/images/lgamem/act/lrlib/js/heroList/hero_list.js';
export const OUT_DIR = `${__dirname}/hero-tech`;
const TIMEOUT_MS = 15000;
const PAUSE_MS = 400;
const HEADERS = {
  accept: 'application/json',
  'user-agent': 'Mozilla/5.0 (Linux; Android 9; tencent_game_emulator) AppleWebKit/537.36 Chrome/124.0.6367.82 Mobile Safari/537.36',
  referer: 'https://lolm.qq.com/',
};

// имена ролей и рангов — как в wr-stats.json
const POS_TECH = { 1: 'Mid', 2: 'Baron', 3: 'Dragon', 4: 'Support', 5: 'Jungle' };   // hero_tech, rank_list
const POS_DETAIL = { 1: 'Mid', 2: 'Baron', 3: 'Dragon', 4: 'Jungle', 5: 'Support' }; // counter_point, equip_*
const ROLE_ORDER = ['Baron', 'Jungle', 'Mid', 'Dragon', 'Support'];
export const RANKS = { 0: 'all', 1: 'diamond_plus', 2: 'master_plus', 3: 'challenger', 4: 'apex' };
// strength_level Tencent: 0 = T0 (сильнейшие, их единицы), 5 = T5 (слабые, их больше всего). До 2026-12-18 было
// перевёрнуто: Мордекайзер с баном 37% стоял в D, Ясуо с WR 47% — в S+.
const TIER = { 0: 'S+', 1: 'S', 2: 'A', 3: 'B', 4: 'C', 5: 'D' };
// порог популярности для «рекомендуемой сборки», % игр чемпиона на этой линии×ранге.
// Связки предметов дробятся сильнее (у топ-вариантов PR обычно 1.5–3%), поэтому порог ниже.
export const REC_MIN_PR = { core: 1.5, boots: 2, runes: 2, spells: 2 };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const asList = (v) => (Array.isArray(v) ? v : []);
const keysOf = (v) => (isObj(v) ? Object.keys(v).sort().join(', ') : Array.isArray(v) ? `array(${v.length})` : String(v));
/** '50.65%' / '50.65' → 50.65; мусор → null */
function pct(v) {
  if (v === null || v === undefined || v === '') return null;
  const n = typeof v === 'number' ? v : parseFloat(String(v).trim().replace(/%$/, ''));
  return Number.isFinite(n) ? n : null;
}
const toInt = (v) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : null; };
const ids = (s) => String(s ?? '').split(',').map((x) => x.trim()).filter(Boolean);
const day = (d) => (/^\d{8}$/.test(String(d)) ? `${String(d).slice(0, 4)}-${String(d).slice(4, 6)}-${String(d).slice(6)}` : d || null);

// ───────────── сеть ─────────────
async function getJSON(url, tries = 3) {
  for (let i = 1; i <= tries; i++) {
    try {
      const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      try { return JSON.parse(text); } catch {
        const s = text.indexOf('{'), e = text.lastIndexOf('}');
        if (s < 0 || e < s) throw new Error('ответ не JSON');
        return JSON.parse(text.slice(s, e + 1));
      }
    } catch (e) {
      if (i === tries) throw new Error(`${url.replace(BASE, '')} → ${e.message}`);
      await sleep(i * 1000);
    }
  }
}

async function api(name, params) {
  const url = new URL(BASE + name);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  const json = await getJSON(url.toString());
  if (!isObj(json)) throw new Error(`${name}: неожиданный тип ответа`);
  if (json.result !== 0) throw new Error(`${name}: result=${json.result} msg=${json.msg ?? ''} err_msg=${json.err_msg ?? ''}`);
  return json.data;
}

/** Все hero_id + EN/CN имена из hero_list.js. Сервер имён молчит (с 30.12.2026 бывает) → вчерашний список из своих файлов. */
export async function getAllHeroes() {
  let j;
  try { j = await getJSON(HERO_URL); } catch (e) {
    const own = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8')).champions;
    const cn = new Map(own('./wr-stats.json').map((c) => [String(c.heroId), c.nameCN]));
    console.log(`::warning::список чемпионов не открылся (${e.message}) — взят вчерашний`);
    return own('./base-stats.json').map((c) => ({ heroId: String(c.heroId), nameEN: c.nameEN ?? null, nameCN: cn.get(String(c.heroId)) ?? null }));
  }
  return Object.values(j.heroList || j).filter(isObj).map((h) => ({
    heroId: String(h.heroId),
    nameEN: String(h.poster || '').match(/\/([A-Za-z]+)_\d+\.jpg/)?.[1] ?? null,
    nameCN: h.name ?? null,
  })).filter((h) => h.heroId && h.heroId !== 'undefined');
}

/** rank_list_v2 → Map heroId → [{slice, posRaw, …}] (один запрос на весь прогон). */
export async function getRankIndex() {
  const data = await api('hero_rank_list_v2', {});
  const byHero = new Map();
  for (const slice of Object.keys(data || {})) {
    for (const posKey of Object.keys(data[slice] || {})) {
      for (const c of asList(data[slice][posKey])) {
        const id = String(c.hero_id);
        if (!byHero.has(id)) byHero.set(id, []);
        byHero.get(id).push({ slice: toInt(slice), posRaw: toInt(c.position ?? posKey), row: c });
      }
    }
  }
  return byHero;
}

// ───────────── разбор ─────────────
/** Пустой/непохожий блок → [!] с ключами, чтобы сразу сверить по живому JSON. */
function warnShape(ctx, name, value, expectKeys = []) {
  if (value === undefined || value === null || (isObj(value) && !Object.keys(value).length) || (Array.isArray(value) && !value.length)) {
    console.log(`  [!] ${ctx}: ${name} пуст (${keysOf(value)})`);
    return true;
  }
  const miss = expectKeys.filter((k) => !(isObj(value) && k in value));
  if (miss.length) { console.log(`  [!] ${ctx}: ${name} — нет ${miss.join(', ')}; ключи: ${keysOf(value)}`); return true; }
  return false;
}

/** Строка статы Tencent: win_rate_percent/appear_rate_percent (+ места). */
const statRow = (r) => ({
  wr: pct(r.win_rate_percent ?? (r.win_rate != null ? r.win_rate * 100 : null)),
  wrRank: toInt(r.win_rate_rank),
  pr: pct(r.appear_rate_percent ?? (r.appear_rate != null ? r.appear_rate * 100 : null)),
  prRank: toInt(r.appear_rate_rank),
});

/**
 * Блоки hero_equip_* и hero_counter_point: [{rank_level, dtstatdate, <field>: {<pos>: [...]}}].
 * Возвращает Map "<role>|<rank>" → {date, list}, и множество сырых позиций.
 */
function byRoleRank(ctx, name, rows, field, mapItem) {
  const out = new Map(); const raw = new Set();
  if (warnShape(ctx, name, rows)) return { out, raw };
  for (const r of asList(rows)) {
    if (!isObj(r) || !isObj(r[field])) { console.log(`  [!] ${ctx}: ${name} строка без «${field}»; ключи: ${keysOf(r)}`); continue; }
    const rank = RANKS[toInt(r.rank_level)];
    for (const [pos, list] of Object.entries(r[field])) {
      raw.add(toInt(pos));
      const role = POS_DETAIL[toInt(pos)] ?? `pos${pos}`;
      out.set(`${role}|${rank}`, { date: day(r.dtstatdate), list: asList(list).filter(isObj).map(mapItem) });
    }
  }
  return { out, raw };
}

function parseAnchor(data, ctx) {
  return asList(data?.anchor_recommend?.list).filter(isObj).map((item) => {
    const head = isObj(item.head) ? item.head : {};
    const body = isObj(item.body) ? item.body : {};
    for (const k of ['equip', 'rune', 'skill']) if (!asList(body[k]?.list).length) console.log(`  [!] ${ctx}: про-билд «${head.title}» body.${k} пуст; ключи body: ${keysOf(body)}`);
    const idList = (l) => asList(l).filter(isObj).map((x) => String(x.id ?? ''));
    return {
      id: String(head.id ?? ''), title: head.title ?? null, author: head.author ?? null, authorIcon: head.author_icon ?? null,
      desc: body.desc?.content || null,
      items: idList(body.equip?.list), runes: idList(body.rune?.list), spells: idList(body.skill?.list),
    };
  });
}

/**
 * Склеивает все источники в один файл чемпиона.
 * @param raw {tech, counter, partner, core, shoe, rune, skill} — сырые data (или null при сбое)
 */
export function buildHero(heroId, raw, rankRows = [], meta = {}) {
  const ctx = `hero_id=${heroId}`;
  const roles = new Map(); // role → {posRaw:{rankList,heroTech,detail}, ranks:{}}
  const role = (name) => {
    if (!roles.has(name)) roles.set(name, { role: name, posRaw: { rankList: null, heroTech: null, detail: null }, ranks: {} });
    return roles.get(name);
  };
  const slot = (r, rank) => (r.ranks[rank] ??= {});
  const sources = {};

  // 1) rank_list: WR/PR/BR/тир/тренд по всем 5 срезам
  for (const { slice, posRaw, row } of rankRows) {
    const r = role(POS_TECH[posRaw] ?? `pos${posRaw}`);
    r.posRaw.rankList = posRaw;
    Object.assign(slot(r, RANKS[slice] ?? `slice${slice}`), {
      wr: pct(row.win_rate_percent), pr: pct(row.appear_rate_percent), br: pct(row.forbid_rate_percent),
      tier: TIER[row.strength_level] ?? null,
      wrTrend: row.win_rate_float != null ? +Number(row.win_rate_float).toFixed(2) : null,
    });
    sources.rankList = day(row.dtstatdate);
  }
  if (!rankRows.length) console.log(`  [!] ${ctx}: в hero_rank_list_v2 чемпиона нет`);

  // 2) hero_tech: места WR/PR + даты рангов + про-билды
  const filters = asList(raw.tech?.classic_model?.filter_list);
  if (!filters.length) console.log(`  [!] ${ctx}: hero_tech без classic_model.filter_list; ключи data: ${keysOf(raw.tech)}`);
  for (const f of filters.filter(isObj)) {
    const rank = RANKS[toInt(f.level)];
    for (const x of asList(f.list).filter(isObj)) {
      const p = toInt(x.PositionNum);
      const r = role(POS_TECH[p] ?? `pos${p}`);
      r.posRaw.heroTech = p;
      const s = slot(r, rank);
      s.wrRank = toInt(x.win_rank); s.prRank = toInt(x.appear_rank);
      s.wr ??= pct(x.win_rate); s.pr ??= pct(x.appear_rate);
      for (const b of ['block2', 'block3', 'block4', 'block5']) if (!isObj(x[b])) s.noDetailInTech = [...(s.noDetailInTech || []), b];
    }
    sources.tech = f.right_des || f.update_date || sources.tech || null;
  }

  // 3) подробные блоки (позиции 4/5 переставлены — POS_DETAIL)
  const blocks = [
    ['matchups', 'hero_counter_point', raw.counter, 'counter_point', (m) => ({ heroId: String(m.hero_id ?? ''), ...statRow(m) })],
    ['core', 'hero_equip_core', raw.core?.classic, 'core_equip', (m) => ({ items: ids(m.equip_id), ...statRow(m) })],
    ['runes', 'hero_equip_rune', raw.rune?.classic, 'rune', (m) => ({ runes: ids(m.rune_ids), ...statRow(m) })],
    ['spells', 'hero_equip_skill', raw.skill?.classic, 'skill', (m) => ({ spells: ids(m.skill_ids), ...statRow(m) })],
    // ботинки ПОСЛЕДНИМИ и только к уже существующей линии×рангу: у Tencent они заморожены с 07.2026
    // и сами по себе рождали линии-призраки (Диана «Мид» из одних июльских ботинок).
    ['boots', 'hero_equip_shoe', raw.shoe?.classic, 'shoe', (m) => ({ item: String(m.shoe_id ?? ''), ...statRow(m) })],
  ];
  for (const [key, name, rows, field, mapItem] of blocks) {
    const { out, raw: posSet } = byRoleRank(ctx, name, rows, field, mapItem);
    for (const [k, v] of out) {
      const [roleName, rank] = k.split('|');
      if (key === 'boots' && !roles.get(roleName)?.ranks[rank]) continue;
      const r = role(roleName);
      r.posRaw.detail = r.posRaw.detail ?? [...posSet].find((p) => POS_DETAIL[p] === roleName) ?? null;
      slot(r, rank)[key] = v.list;
      sources[key] = sources[key] && sources[key] > v.date ? sources[key] : v.date;
    }
  }

  // 4) флаги для UI «мало данных»:
  //    missing      — линия в рейтинге есть, а подробностей (матчапы/сборки/руны/заклинания) Tencent не дал;
  //    notInRating  — подробности есть, а WR/PR нет: рейтинг Tencent публикует только ~36 чемпионов на линию
  //                   (≈180 строк на ранг), кто ниже порога — без WR/PR (сверено: Диана/лес, 16.12.2026).
  for (const r of roles.values()) for (const [rank, s] of Object.entries(r.ranks)) {
    if (s.wr == null && s.pr == null) s.notInRating = true;
    if (rank === 'all') continue;
    const missing = ['matchups', 'core', 'runes', 'spells'].filter((k) => !s[k]?.length);
    if (missing.length) { s.missing = missing; console.log(`  [!] ${ctx}/${r.role}/${rank}: нет ${missing.join(', ')}`); }
    delete s.noDetailInTech;
  }

  // 4б) РЕКОМЕНДУЕМАЯ СБОРКА (решение Эржана 2026-12-17, вариант «А»): в каждом блоке — самый
  //     выигрышный вариант среди ПОПУЛЯРНЫХ (PR ≥ порога), чтобы не советовать шум из 20 игр.
  //     Никто не прошёл порог → самый популярный вариант, флаг lowSample. Цифры — прямые Tencent.
  const pick = (list, minPr) => {
    const arr = asList(list).filter((x) => x.wr != null && x.pr != null);
    if (!arr.length) return null;
    const pool = arr.filter((x) => x.pr >= minPr);
    const best = (pool.length ? pool : arr).reduce((a, b) =>
      pool.length ? (b.wr > a.wr || (b.wr === a.wr && b.pr > a.pr) ? b : a) : (b.pr > a.pr ? b : a));
    return pool.length ? best : { ...best, lowSample: true };
  };
  for (const r of roles.values()) for (const [rank, s] of Object.entries(r.ranks)) {
    if (rank === 'all') continue;
    const rec = {
      core: pick(s.core, REC_MIN_PR.core), boots: pick(s.boots, REC_MIN_PR.boots),
      runes: pick(s.runes, REC_MIN_PR.runes), spells: pick(s.spells, REC_MIN_PR.spells),
    };
    if (Object.values(rec).some(Boolean)) s.recommended = rec;
  }

  // 5) сравнение рангов: готовый ряд для графика + дельта Пик − Алмаз+
  const rankCompare = {};
  for (const r of roles.values()) {
    const series = Object.keys(RANKS).map((k) => RANKS[k]).filter((rk) => r.ranks[rk])
      .map((rk) => ({ rank: rk, wr: r.ranks[rk].wr ?? null, pr: r.ranks[rk].pr ?? null, br: r.ranks[rk].br ?? null }));
    const d = r.ranks.diamond_plus, a = r.ranks.apex;
    rankCompare[r.role] = {
      series,
      apexVsDiamond: d && a ? {
        wr: d.wr != null && a.wr != null ? +(a.wr - d.wr).toFixed(2) : null,
        pr: d.pr != null && a.pr != null ? +(a.pr - d.pr).toFixed(2) : null,
        br: d.br != null && a.br != null ? +(a.br - d.br).toFixed(2) : null,
      } : null,
    };
  }

  // 6) напарники (общий список, Tencent не делит по линиям/рангам)
  let partners = null;
  if (!warnShape(ctx, 'hero_best_partner', raw.partner, ['partner_list'])) {
    partners = asList(raw.partner.partner_list).filter(isObj).map((p) => ({ heroId: String(p.hero_id ?? ''), ...statRow(p) }));
    sources.partners = day(raw.partner.dtstatdate);
  }

  const roleList = [...roles.values()].sort((a, b) => ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role));
  return {
    heroId: String(heroId),
    nameEN: meta.nameEN ?? null,
    nameCN: meta.nameCN ?? null,
    fetchedAt: new Date().toISOString(),
    sources,
    roles: roleList,
    rankCompare,
    partners,
    proBuilds: parseAnchor(raw.tech, ctx),
  };
}

/** Все 7 источников по одному чемпиону параллельно; сбой одного → null + [!], остальное живёт. */
export async function fetchHeroRaw(heroId) {
  const id = { hero_id: heroId };
  const calls = {
    tech: api('hero_tech', { ...id, mode: 'classic_model', source_game_zone: 'lgame', game_zone: 'lgame' }),
    counter: api('hero_counter_point', id),
    partner: api('hero_best_partner', id),
    core: api('hero_equip_core', id),
    shoe: api('hero_equip_shoe', id),
    rune: api('hero_equip_rune', id),
    skill: api('hero_equip_skill', id),
  };
  const keys = Object.keys(calls);
  const res = await Promise.allSettled(Object.values(calls));
  const raw = {}; const errors = [];
  res.forEach((r, i) => {
    if (r.status === 'fulfilled') raw[keys[i]] = r.value;
    else { raw[keys[i]] = null; errors.push(`${keys[i]}: ${r.reason?.message}`); }
  });
  return { raw, errors };
}

/**
 * Качает и пишет hero_<id>_stats.json по списку id (по одному чемпиону, с паузой).
 * Файл НЕ перезаписывается, если не пришло ничего полезного (нет ни одной линии).
 * @returns {Promise<{ok: string[], failed: string[]}>}
 */
export async function runHeroTech(heroIds, { pauseMs = PAUSE_MS, outDir = OUT_DIR, quiet = false } = {}) {
  mkdirSync(outDir, { recursive: true });
  const [rankIndex, heroes] = await Promise.all([getRankIndex(), getAllHeroes().catch(() => [])]);
  const meta = new Map(heroes.map((h) => [h.heroId, h]));
  const ok = [], failed = [];
  for (let i = 0; i < heroIds.length; i++) {
    const id = String(heroIds[i]);
    if (i > 0) await sleep(pauseMs);
    try {
      const { raw, errors } = await fetchHeroRaw(id);
      for (const e of errors) console.log(`  [!] hero_id=${id}: ${e}`);
      if (errors.length === 7) throw new Error('все 7 источников упали');
      const hero = buildHero(id, raw, rankIndex.get(id) || [], meta.get(id) || {});
      if (!hero.roles.length) throw new Error('0 линий — файл не трогаю');
      const outPath = `${outDir}/hero_${id}_stats.json`;
      writeFileSync(outPath, JSON.stringify(hero, null, 2), 'utf8');
      ok.push(id);
      if (!quiet) console.log(`  ✓ ${id} ${hero.nameEN ?? ''}: линий=${hero.roles.length} (${hero.roles.map((r) => r.role).join('/')}), напарников=${hero.partners?.length ?? 0}, про-билдов=${hero.proBuilds.length} → ${outPath}`);
      else if ((i + 1) % 20 === 0) process.stdout.write(`\r  …hero-tech ${i + 1}/${heroIds.length}`);
    } catch (e) {
      failed.push(id);
      console.log(`\n  ✗ hero_id=${id}: ${e.message}`);
    }
  }
  return { ok, failed };
}

async function main() {
  let list = process.argv.slice(2).filter((a) => /^\d+$/.test(a));
  if (!list.length) {
    list = (await getAllHeroes()).map((h) => h.heroId);
    console.log(`→ Чемпионов в hero_list: ${list.length}`);
  }
  const { ok, failed } = await runHeroTech(list, { quiet: list.length > 10 });
  console.log(`\n✓ Готово: ${ok.length}/${list.length}${failed.length ? ` · ✗ ${failed.join(', ')}` : ''}`);
  if (!ok.length) process.exit(1);
}

// main() только при прямом запуске, не при import
if (import.meta.url === pathToFileURL(resolve(process.argv[1] || '')).href) {
  main().catch((e) => { console.error('✗ Ошибка:', e.message); process.exit(1); });
}
