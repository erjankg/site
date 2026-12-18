import { calcBlock } from './calc.js';

// База знаний ИИ с историей патчей (ящик data-ai-kb, собирается роботом из kb/).
//   current.json — какой патч сейчас; index.json — все сущности и темы; e/<ключ>.json — история сущности;
//   t/<тема>.json — механики карты; v/facts.json — советы сильных игроков из видео.
// На сервере читаем с CDN (кэш 1 ч), в тестах — с диска через setKbLoader.

const KB_DEFAULT = 'https://cdn.jsdelivr.net/gh/erjankg/site@data-ai-kb';
const TTL_MS = 60 * 60 * 1000;
const mem = new Map();
let loader = null;
export const setKbLoader = (fn) => { loader = fn; };

export async function kb(env, path) {
  const hit = mem.get(path);
  if (hit && Date.now() - hit.t < TTL_MS) return hit.v;
  let v;
  if (loader) v = await loader(path);
  else {
    const base = env?.KB_BASE || KB_DEFAULT;
    const res = await fetch(`${base}/${path}`, { cf: { cacheTtl: 3600, cacheEverything: true } });
    if (!res.ok) throw new Error(`база знаний: ${path} → HTTP ${res.status}`);
    v = await res.json();
  }
  mem.set(path, { v, t: Date.now() });
  return v;
}

// ── что спрашивают ───────────────────────────────────────────────────────────────
// слово вопроса НАЧИНАЕТСЯ с ключа (иначе «бан» ловит «кабан», «lp» — «help»)
const has = (q, list) => list.some((w) => q.includes(` ${w}`));
export function intents(q) {
  return {
    calc: has(q, ['насколько', 'на сколько', 'посчита', 'рассчита', 'сильнее', 'прирост', 'сколько урон', 'урон', 'уровн', 'лвл', 'how much', 'stronger', 'level', 'damage']) || /сколько\s.*(урон|здоров|хп|брон|атак)/.test(q),
    history: /\d\.\d/.test(q) || has(q, ['меняли', 'менял ', 'апали', 'апал ', 'изменил', 'изменен', 'поменял', 'нерф', 'понерф', 'баф', 'бафф', 'апнул', 'ап ', 'патч', 'пач', 'раньше', 'было', 'стало', 'когда', 'истори', 'устарел', 'переделал', 'реворк', 'rework', 'nerf', 'buff', 'patch', 'changed']),
    kit: has(q, ['умени', 'скилл', 'скил', 'абилк', 'кд', 'перезаряд', 'кулдаун', 'урон', 'ульт', 'пассив', 'статы', 'базов', 'сколько', 'cooldown', 'damage', 'ability']),
    pbe: has(q, ['pbe', 'пбе', '8.0', '8,0', 'тестов', 'будущ', 'следующ']),
    patch: (q.match(/(?<![\d.,])([1-9])[.,](\d)([a-z]?)(?![\d.,]*\d)(?!\s?(?:сек|с |%|секунд|мин))/) || null)?.slice(1, 4).join('.').replace(/\.([a-z]?)$/, '$1') || null,
    lastPatch: /(последн\S*|свеж\S*|нов\S*|текущ\S*)\s+(патч|обновлен|хотфикс)|latest patch|last patch/.test(q),
    claim: /\d/.test(q.replace(/\d+\.\d+[a-z]?/g, '')),
    patchNow: has(q, ['какой патч', 'текущий патч', 'версия игры', 'какая версия', 'патч сейчас', 'сейчас патч', 'current patch']),
  };
}

// ключевые слова тем механик (русские и английские)
const TOPIC_WORDS = {
  turrets: ['башн', 'пластин', 'ингиб', 'нексус', 'тавер', 'turret', 'tower', 'plate', 'plating', 'inhib', 'nexus'],
  dragons: ['дракон', 'драк', 'душ', 'старш', 'элдер', 'dragon', 'drake', 'soul', 'elder'],
  baron: ['барон', 'нашор', 'baron', 'nashor'],
  herald: ['герольд', 'herald'],
  jungle: ['лагер', 'кемп', 'кэмп', 'бафф', 'синий', 'красн', 'краб', 'кара', 'смайт', 'camp', 'buff', 'scuttle', 'smite', 'гроп', 'громп', 'волки', 'раптор', 'краги'],
  minions: ['миньон', 'крип', 'волн', 'пушк', 'minion', 'wave', 'cannon'],
  respawn: ['респ', 'возрожд', 'таймер', 'дез таймер', 'respawn', 'death timer'],
  bounty: ['наград', 'баунти', 'шатдаун', 'bounty', 'shutdown'],
  economy: ['золот', 'голд', 'опыт', 'темп игры', 'gold', 'exp', 'xp'],
  ranked: ['ранг', 'рейтинг', 'очки ранга', 'lp', 'mmr', 'ммр', 'ranked'],
  vision: ['вард', 'обзор', 'тотем', 'оракул', 'ward', 'vision'],
};
// темы советов из видео
const ADVICE_WORDS = {
  waves: ['волн', 'фриз', 'пуш', 'фарм', 'freeze', 'wave', 'push'],
  roam: ['роум', 'роам', 'ганк', 'roam', 'gank'],
  draft: ['драфт', 'пик', 'бан ', 'банит', 'баны', 'состав', 'контрпик', 'draft', 'pick', 'ban'],
  jungle: ['лес', 'лесник', 'джангл', 'клир', 'трекинг', 'инвейд', 'jungle', 'clear', 'invade', 'track'],
  mechanics: ['механик', 'кайт', 'анимац', 'отмен', 'флеш', 'камер', 'контрол', 'очищен', 'невидим', 'маскир', 'щит', 'урон', 'брон', 'kite'],
  macro: ['макро', 'сплит', 'карта', 'барон', 'объект', 'закрыть игру', 'macro', 'split'],
  mindset: ['тильт', 'мут', 'настро', 'нервы', 'tilt'],
  roles: ['роль', 'роли', 'какую роль', 'role'],
  items: ['предмет', 'сборк', 'антихил', 'пробив', 'летальн', 'крит', 'item', 'build'],
  settings: ['настройк', 'settings'],
  top: ['топ', 'top'], mid: ['мид', 'mid'], adc: ['адк', 'стрелок', 'adc'], support: ['саппорт', 'сап', 'поддержк', 'support'],
};

const take = (arr, n) => (arr.length > n ? arr.slice(0, n) : arr);
const recentPatches = (doc, n) => take([...(doc.patches || [])].reverse(), n);

// часть документа сущности, нужная под вопрос
function entityView(doc, it) {
  const out = { what: doc.ru || doc.en, en: doc.en, section: doc.section };
  const deep = it.history || it.kit || it.claim || it.calc || it.patch;
  if (doc.now) {
    const { abilities, stats, ...head } = doc.now;
    if (doc.section !== 'champion') out.now = doc.now;
    else out.now = deep ? { ...head, baseStats: stats, abilities } : { ...head, note: 'числа умений есть в базе' };
  } else if (doc.section === 'item' || doc.section === 'rune') out.now = 'В ТЕКУЩЕМ СЛЕПКЕ НЕТ: удалено из игры или переименовано; ниже только история';
  if (doc.hotfixes) out.hotfixesNewerThanSnapshot = doc.hotfixes; // официальные правки, которых нет в числах now
  if (doc.snapChanges) out.changesBetweenSnapshots = doc.snapChanges;
  if (doc.prev && !doc.prev.same && it.history && doc.section === 'item') { const { calc, ...p } = doc.prev; out.previousSnapshot = p; }
  const pats = doc.patches || [];
  const asked = it.patch ? pats.filter((p) => p.patch === it.patch) : [];
  out.recentChanges = [...asked, ...recentPatches(doc, it.history ? 6 : 2).filter((p) => !asked.includes(p))]
    .map((p) => ({ ...p, why: p.why?.slice(0, 250), lines: p.lines.map((l) => `${l.part ? l.part + ': ' : ''}${l.text}${l.mode ? ` [режим ${l.mode}]` : ''}`) }));
  if (deep) {
    out.statHistory = take(doc.history.filter((h) => h.mode === 'rift').sort((a, b) => (b.steps.at(-1).date || '').localeCompare(a.steps.at(-1).date || '')), it.history || it.claim ? 25 : 10)
      .map((h) => ({ part: h.partRu || h.part, stat: h.stat, chain: h.steps.map((s) => `${s.patch}: ${s.from} → ${s.to}`).join(' | '), check: h.nowCheck }));
  }
  if (!out.recentChanges.length) out.noChanges = 'записей об изменениях в нашей базе нет';
  return out;
}

// обычные слова, которые совпадают с названиями рун/заклинаний: без слова «руна/заклинание» не считаем
const COMMON = new Set(['усиление', 'страж', 'жестокость', 'ожог', 'накопление', 'упорство', 'оживление', 'разрастание', 'триумф', 'снос', 'превосходство', 'быстрота', 'тиран', 'гордыня', 'реванш', 'скорость', 'исцеление', 'барьер', 'guardian', 'ghost', 'heal', 'barrier', 'brutal', 'triumph', 'demolish', 'empowerment', 'scorch']);

// ── главный поиск по базе знаний ───────────────────────────────────────────────
// ask = { raw — вопрос как есть, q — после раскрытия прозвищ, champs/items — найденные ключи, forced — имена по прозвищам }
export async function knowledge(env, ask) {
  const clean = (s) => ` ${String(s).toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9.,]+/g, ' ')} `;
  const q = clean(ask.q);
  const it = { ...intents(q), ...Object.fromEntries(Object.entries(intents(clean(ask.raw))).filter(([, v]) => v)) };
  const [current, index] = await Promise.all([kb(env, 'current.json'), kb(env, 'index.json')]);
  const miss = current.snapshot?.missingHotfixes || [];
  const out = {
    currentPatch: {
      now: `${current.official.patch} (${current.official.date?.slice(0, 10)})`,
      snapshot: `числа «now» — слепок ${current.snapshot?.patch}${miss.length ? `; хотфиксы ${miss.join(', ')} в него ещё не попали — их изменения лежат в hotfixesNewerThanSnapshot` : ''}`,
      announced: current.announced?.map((a) => `${a.patch}: ${a.title} — ${a.note}`),
    },
  };
  if (it.patchNow) out.lastPatches = take([...current.patches].reverse().filter((p) => p.type === 'notes'), 5);

  const byKey = new Map(index.entities.map((e) => [e.key, e]));
  const want = new Set([...ask.champs, ...ask.items].filter((k) => byKey.has(k)));
  const saysRune = has(q, ['рун', 'кейстоун', 'закл', 'суммон', 'спелл', 'rune', 'keystone', 'spell', 'summoner']);
  const flat = (s) => String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]/g, '');
  const forced = new Set(ask.forced.map(flat));
  for (const e of index.entities) {
    if (!e.names?.length || !['rune', 'spell', 'item'].includes(e.section)) continue;
    if (e.names.some((n) => forced.has(flat(n)))) { want.add(e.key); continue; }
    if (e.section === 'item') continue; // предметы по имени уже нашёл основной поиск
    for (const n of e.names) {
      const nn = clean(n).trim();
      if (nn.length < 4 || (COMMON.has(nn) && !saysRune)) continue;
      // «телепорта», «пластину»: сравниваем без окончания каждого слова
      const st = nn.split(' ').map((w) => (w.length > 4 ? w.replace(/[аяоеуюыиьй]+$/, '') : w));
      if (new RegExp(` ${st.map((w) => `${w.replace(/[.]/g, '')}[a-zа-я]{0,3}`).join(' ')} `).test(q)) { want.add(e.key); break; }
    }
  }
  const docs = (await Promise.all(take([...want], 4).map((k) => kb(env, byKey.get(k).file).catch(() => null)))).filter(Boolean);
  if (docs.length) out.entities = docs.map((d) => entityView(d, it));
  if (docs.some((d) => d.runePage) && saysRune) out.runePageRule = docs.find((d) => d.runePage).runePage;

  // счётчик: числа считает код, ИИ только пересказывает
  const calc = calcBlock(q, docs, it);
  if (calc) out.calculator = calc;

  // «что изменили в 7.3h» / «в последнем патче» без конкретного имени
  const patch = it.patch || (it.lastPatch ? current.official.patch : null);
  if (patch && !docs.length) {
    const info = current.patches.find((p) => p.patch === patch);
    const p = info && await kb(env, `p/${patch}.json`).catch(() => null);
    const ann = current.announced?.find((a) => a.patch === patch);
    out.askedPatch = ann ? { patch, note: `${ann.title}: ${ann.note}; в живой игре баланс ещё ${current.official.patch}` }
      : p ? { patch, date: p.date, url: p.url, isCurrent: patch === current.official.patch, totalGroups: p.groups.length, note: p.groups.length > 45 ? 'показана часть — скажи игроку, что изменений больше, дай ссылку' : undefined, groups: take(p.groups, 45).map((g) => ({ ...g, lines: take(g.lines, 4).map((l) => l.slice(0, 220)) })) }
        : { patch, note: info ? 'по этому патчу в базе нет записей о балансе' : 'такого патча в нашей базе нет' };
  }

  // темы механик
  const topics = Object.keys(TOPIC_WORDS).filter((t) => has(q, TOPIC_WORDS[t]));
  if (topics.length) {
    const tdocs = await Promise.all(take(topics, 3).map((t) => kb(env, `t/${t}.json`).catch(() => null)));
    // сначала строки про то, о чём спросили («золото за пластину»), потом самые свежие
    const qStems = q.trim().split(/[\s.,]+/).filter((w) => w.length >= 4 && !/^(скольк|какая|какой|какие|когда|меняли|поменял|измен|патч|сейчас|вайлд|рифт)/.test(w)).map((w) => w.slice(0, Math.max(4, w.length - 2)));
    const rank = (list, textOf) => list.map((x, i) => ({ x, i, s: qStems.filter((w) => textOf(x).toLowerCase().replace(/ё/g, 'е').includes(w)).length })).sort((a, b) => b.s - a.s || a.i - b.i).map((r) => r.x);
    out.mechanics = tdocs.filter(Boolean).map((t) => ({
      topic: t.ru,
      facts: t.facts.lines.length ? { source: t.facts.source, lines: take(rank(t.facts.lines, (x) => x), 30) } : undefined,
      patchChanges: take(rank(t.patchChanges, (c) => `${c.what} ${c.text}`), it.history ? 25 : 14).map(({ patch, url, ...c }) => ({ ...c, text: c.text.slice(0, 300), why: c.why?.slice(0, 120) })),
    }));
  }

  // советы сильных игроков
  const vf = await kb(env, 'v/facts.json');
  const advTopics = Object.keys(ADVICE_WORDS).filter((t) => has(q, ADVICE_WORDS[t]));
  const scored = vf.facts
    .filter((f) => (it.pbe ? true : !f.pbe))
    .map((f) => {
      let s = 0;
      if (advTopics.includes(f.topic)) s += 3;
      for (const tag of f.tags) if (tag.length > 2 && q.includes(` ${tag.toLowerCase().slice(0, 5)}`)) s += 2;
      for (const k of f.champKeys) if (want.has(k)) s += 3;
      if (it.pbe && f.pbe) s += 5;
      return { f, s };
    })
    .filter((x) => x.s >= 3)
    .sort((a, b) => b.s - a.s || b.f.date.localeCompare(a.f.date));
  if (scored.length) {
    out.playerAdvice = {
      note: 'советы сильных игроков из видео — МНЕНИЕ на дату видео, не правило игры; changedSince = механику меняли после видео; pbe = тестовый сервер',
      list: take(scored, 6).map(({ f }) => ({ author: f.author, who: f.who, date: f.date, patchAtDate: f.patchAtDate, text: f.text, changedSince: f.changedSince, pbe: f.pbe, video: vf.videos[f.video]?.url })),
    };
    if (scored.slice(0, 6).some(({ f }) => f.topic === 'jungle') && vf.conflicts?.length) out.openQuestions = vf.conflicts;
  }
  const found = Boolean(out.entities || out.mechanics || out.playerAdvice || out.lastPatches || out.askedPatch);
  return { found, context: out, intents: it };
}
