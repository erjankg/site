// Поиск по базе: кто/что упомянуто в вопросе → свежие данные Tencent из нашего ящика → кусок для ИИ.
import { box, ROLE_RU, RANK_RU, nameOf } from './data.js';
import ITEMS from './items.json' with { type: 'json' };
import { CHAMP_ALIASES, OTHER_ALIASES } from './aliases.js';
import { knowledge, kb } from './kb.js';

const norm = (s) => String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]/g, '');
const words = (s) => String(s || '').toLowerCase().replace(/ё/g, 'е').split(/[^a-zа-я0-9]+/).filter(Boolean);

// прозвища → настоящее имя: «ясика» → «ясуо», «тф» → «твистед фейт», «флеш» → «скачок».
// Короткие прозвища (до 3 букв) — только целым словом, иначе «ког» ловит «когда».
const OTHER = new Set(Object.values(OTHER_ALIASES));
const ALL_ALIASES = { ...CHAMP_ALIASES, ...OTHER_ALIASES };
const ALIAS_BY_STEM = new Map();
for (const [k, v] of Object.entries(ALL_ALIASES)) if (k.length >= 4 && stemOf(k).length >= 4) ALIAS_BY_STEM.set(stemOf(k), v);
function stemOf(w) { return w.length > 4 ? w.replace(/[аяоеуюыиьй]+$/, '') : w; }
function aliasOf(w) {
  if (ALL_ALIASES[w]) return ALL_ALIASES[w];
  if (w.length < 4) return null;
  const s = stemOf(w);
  return ALIAS_BY_STEM.get(s) || ALIAS_BY_STEM.get(s.replace(/(ом|ой|ем|ей|ам|ах|ою)$/, '')) || null;
}
function expandAliases(qWords) {
  const out = [];
  const forced = new Set(); // предметы/руны/заклинания, названные прозвищем
  for (let i = 0; i < qWords.length; i++) {
    const w = qWords[i];
    const two = qWords[i + 1] && aliasOf(w + qWords[i + 1]);
    if (two) { if (OTHER.has(two)) { forced.add(two); out.push(w, qWords[i + 1]); } else out.push(...words(two)); i++; continue; }
    const hit = aliasOf(w);
    if (hit && OTHER.has(hit)) { forced.add(hit); out.push(w); continue; }
    out.push(...(hit ? words(hit) : [w]));
  }
  return { qWords: out, forced };
}

// основа слова без падежного окончания: «кровопийца» → «кровопийц»
const stem = (w) => (w.length > 4 ? w.replace(/[аяоеуюыиьй]+$/, '') : w);
const wordHit = (qw, nw) => qw === nw || (qw.startsWith(stem(nw)) && qw.length <= nw.length + 3 && stem(nw).length >= 3);

function nameIn(qWords, name) {
  const nw = words(name);
  if (!nw.length || (nw.length === 1 && nw[0].length < 3)) return null;
  for (let i = 0; i + nw.length <= qWords.length; i++) {
    if (nw.every((w, j) => wordHit(qWords[i + j], w))) {
      return { at: i, n: nw.length, exact: nw.every((w, j) => qWords[i + j].length - w.length <= 2) };
    }
  }
  const glued = norm(name);
  return glued.length >= 6 && norm(qWords.join('')).includes(glued) ? { at: -1, n: 1, exact: true } : null;
}

// «Джинкс» не должен тянуть «Джина»: на одном слове оставляем самое длинное точное совпадение
function findMentioned(list, qWords) {
  const hits = [];
  for (const rec of list) {
    let best = null;
    for (const n of rec.names) {
      const h = nameIn(qWords, n);
      if (h && (!best || (h.exact && !best.exact) || h.n > best.n)) best = { ...h, len: norm(n).length };
    }
    if (best) hits.push({ rec, ...best });
  }
  return hits
    .filter((h) => h.at < 0 || !hits.some((o) => o !== h && o.at <= h.at && o.at + o.n > h.at && (o.len > h.len || o.n > h.n) && o.exact))
    .map((h) => ({ ...h.rec, _at: h.at, _n: h.n }));
}

const ROLE_WORDS = {
  Mid: ['мид', 'мидер', 'mid'],
  Jungle: ['лес', 'лесник', 'джангл', 'jungle', 'jg'],
  Baron: ['топ', 'барон', 'top'],
  Dragon: ['адк', 'adc', 'стрелок', 'бот', 'дракон', 'керри'],
  Support: ['саппорт', 'суппорт', 'сап', 'поддержка', 'support', 'sup'],
};
const RANK_WORDS = {
  diamond_plus: ['алмаз', 'diamond'],
  master_plus: ['мастер', 'master'],
  challenger: ['претендент', 'челлендж', 'challenger', 'грандмастер', 'суверен', 'sovereign'],
  apex: ['legq', 'leg', 'легендар', 'легендарк', 'лигку', 'апекс', 'apex'],
};
const META_WORDS = ['тир', 'мета', 'сильн', 'имба', 'лучш', 'топов', 'винрейт', 'tier', 'meta', 'best', 'op', 'кого взять', 'кем играть'];

const MIN_PR = 1; // меньше 1% игр — шум, в «лучшие/худшие» не берём

function idsToNames(map, kind, ids) {
  return (ids || []).map((id) => nameOf(map[kind][id], id));
}

// линия из вопроса, а не назвал — та, где его берут чаще
function pickRole(file, roleAsked) {
  const byPr = (r) => r.ranks?.diamond_plus?.pr ?? r.ranks?.all?.pr ?? 0;
  return (file.roles || []).find((r) => r.role === roleAsked) || [...(file.roles || [])].sort((a, b) => byPr(b) - byPr(a))[0];
}

function champBlock(map, ratingsDate, file, roleAsked, rank) {
  const name = nameOf(map.heroes[file.heroId], file.heroId);
  const roles = file.roles || [];
  const roleObj = pickRole(file, roleAsked);
  if (!roleObj) return { name, note: 'нет данных Tencent по этому чемпиону' };
  const rk = roleObj.ranks[rank] ? rank : 'diamond_plus';
  const r = roleObj.ranks[rk] || {};
  const hero = (id) => nameOf(map.heroes[id], id);
  const solid = (r.matchups || []).filter((m) => m.pr >= MIN_PR);

  const out = {
    name,
    role: ROLE_RU[roleObj.role] || roleObj.role,
    rank: RANK_RU[rk],
    otherRoles: roles.filter((x) => x !== roleObj).map((x) => ROLE_RU[x.role] || x.role),
    stats: r.wr != null ? { winrate: r.wr, pickrate: r.pr, banrate: r.br, tier: r.tier, placeByWinrate: r.wrRank, placeChangeToday: r.wrTrend } : 'вне рейтинга Tencent (WR/PR не публикуются)',
    statsDate: ratingsDate,
  };
  if (r.matchups) {
    out.matchups = {
      note: `winrate — это винрейт чемпиона ${name} (не соперника)`,
      date: file.sources?.matchups,
      bestAgainst: [...solid].sort((a, b) => b.wr - a.wr).slice(0, 6).map((m) => ({ vs: hero(m.heroId), winrate: m.wr, pickrate: m.pr })),
      worstAgainst: [...solid].sort((a, b) => a.wr - b.wr).slice(0, 6).map((m) => ({ vs: hero(m.heroId), winrate: m.wr, pickrate: m.pr })),
    };
  }
  const rec = r.recommended;
  if (rec) {
    out.recommendedBuild = {
      note: 'самый выигрышный вариант среди популярных; lowSample = мало игр',
      items: rec.core && { items: idsToNames(map, 'items', rec.core.items), winrate: rec.core.wr, pickrate: rec.core.pr, lowSample: rec.core.lowSample || undefined },
      boots: rec.boots && { meaning: rec.boots.prRank === 1 ? 'самые выигрышные ботинки, и берут их чаще всего' : 'ботинки с лучшим винрейтом; чаще всего берут ДРУГИЕ', popular: rec.boots.prRank === 1, item: nameOf(map.items[rec.boots.item], rec.boots.item), winrate: rec.boots.wr, pickrate: rec.boots.pr, date: file.sources?.boots },
      runes: rec.runes && { runes: idsToNames(map, 'runes', rec.runes.runes), winrate: rec.runes.wr, pickrate: rec.runes.pr },
      spells: rec.spells && { spells: idsToNames(map, 'spells', rec.spells.spells), winrate: rec.spells.wr, pickrate: rec.spells.pr },
      date: file.sources?.core,
    };
  }
  if (r.core) {
    out.mostPopularItemSets = [...r.core].sort((a, b) => b.pr - a.pr).slice(0, 3)
      .map((c) => ({ items: idsToNames(map, 'items', c.items), winrate: c.wr, pickrate: c.pr }));
  }
  if (file.partners?.length) {
    out.bestDuoPartners = {
      note: 'винрейт, когда напарник в ОДНОЙ команде; общий на все линии и ранги',
      date: file.sources?.partners,
      list: file.partners.filter((p) => p.pr >= MIN_PR).sort((a, b) => b.wr - a.wr).slice(0, 5).map((p) => ({ with: hero(p.heroId), winrate: p.wr, pickrate: p.pr })),
    };
  }
  return out;
}

// пара чемпионов: матчап в обе стороны + дуэт
function pairBlock(map, a, b, rank) {
  const hero = (id) => nameOf(map.heroes[id], id);
  const vs = (x, y) => {
    for (const role of x.roles || []) {
      const r = role.ranks[rank] || role.ranks.diamond_plus;
      const m = r?.matchups?.find((mm) => mm.heroId === y.heroId);
      if (m) return { lane: ROLE_RU[role.role] || role.role, rank: RANK_RU[role.ranks[rank] ? rank : 'diamond_plus'], text: `${hero(x.heroId)} против ${hero(y.heroId)}: винрейт ${m.wr}% (пикрейт пары ${m.pr}%${m.pr < MIN_PR ? ', мало игр' : ''})` };
    }
    return null;
  };
  const duo = a.partners?.find((p) => p.heroId === b.heroId);
  return {
    matchup: [vs(a, b), vs(b, a)].filter(Boolean),
    matchupDate: a.sources?.matchups,
    asDuo: duo ? `${hero(a.heroId)} + ${hero(b.heroId)} в одной команде: винрейт ${duo.wr}% (пикрейт ${duo.pr}%)` : null,
    note: 'нет строки матчапа = Tencent не публикует эту пару (они не встречаются на одной линии)',
  };
}

function metaBlock(map, ratings, roles, rank) {
  const TIER = { 'S+': 0, S: 1, A: 2, B: 3, C: 4, D: 5 };
  const rk = rank === 'all' ? 'all' : rank;
  return {
    date: ratings.date,
    rank: RANK_RU[rk],
    byRole: Object.fromEntries(roles.map((role) => [ROLE_RU[role], ratings.rows
      .filter((x) => x.role === role && x.rank === rk && x.wr != null && x.pr >= MIN_PR)
      .sort((a, b) => (TIER[a.tier] ?? 9) - (TIER[b.tier] ?? 9) || b.wr - a.wr)
      .slice(0, 8)
      .map((x) => ({ name: nameOf(map.heroes[x.heroId], x.heroId), tier: x.tier, winrate: x.wr, pickrate: x.pr, banrate: x.br, placeChangeToday: x.wrTrend }))])),
  };
}

async function itemNames(env) {
  const index = await kb(env, 'index.json').catch(() => null);
  return index
    ? index.entities.filter((e) => e.section === 'item' && e.names?.length).sort((a, b) => Number(Boolean(b.hasNow)) - Number(Boolean(a.hasNow)))
    : ITEMS.map((it) => ({ ...it, names: [it.ru, it.en].filter(Boolean) }));
}

// Уточнение «а против Зеда?» после «как играть Ари против Ясуо» → полный вопрос «Ари против Зед …».
// null = это самостоятельный вопрос. Собираем кодом, чтобы ИИ не гадал, о ком речь и чей винрейт.
export async function joinFollowup(question, prevQ, env) {
  if (!prevQ || !/^\s*(ну\s+)?(а|и|and|what about|how about)\s/i.test(question)) return null;
  const map = await box('tencent-map.json');
  const heroes = Object.entries(map.heroes).map(([id, h]) => ({ id, names: [h.ru, h.en].filter(Boolean) }));
  const list = await itemNames(env);
  const cut = (qWords, hits) => { const at = new Set(hits.flatMap((c) => Array.from({ length: c._n }, (_, k) => c._at + k))); return qWords.filter((_, i) => !at.has(i)); };
  const parse = (s) => {
    const { qWords: w, forced } = expandAliases(words(s));
    const champs = findMentioned(heroes, w).sort((a, b) => a._at - b._at);
    const items = findMentioned(list, w);
    return { champs, items, forced, rest: cut(w, [...champs, ...items]).filter((x) => !['а', 'и', 'ну', 'против', 'vs', 'against', 'с', 'у', 'на'].includes(x)).join(' '), w };
  };
  const p = parse(prevQ), n = parse(question);
  const who = p.champs[0]?.names[0];
  if (!who || n.champs.length > 1) return null;
  if (n.champs.length === 1) {
    const foe = n.champs[0].names[0];
    const against = /против|vs|against/i.test(question) || p.champs.length > 1;
    return against ? `${who} против ${foe} ${p.rest} ${n.rest}`.trim() : `${foe} ${p.rest} ${n.rest}`.trim();
  }
  if (n.items.length || n.forced.size) return `${who} ${p.rest} ${n.w.join(' ')}`;
  return null;
}

const NOT_ATTACHED = 'матчапы, сборки и прочие винрейты в базе ЕСТЬ, просто к этому вопросу не приложены — не говори, что их нет';

export async function retrieve(question, env) {
  const { qWords, forced } = expandAliases(words(question));
  const [map, ratings] = await Promise.all([box('tencent-map.json'), box('ratings.json')]);

  const heroes = Object.entries(map.heroes).map(([id, h]) => ({ id, names: [h.ru, h.en].filter(Boolean) }));
  const champs = findMentioned(heroes, qWords).sort((a, b) => a._at - b._at);
  const champWords = new Set(champs.flatMap((c) => Array.from({ length: c._n }, (_, k) => c._at + k)));
  // предметы ищем по именам слепка; если база знаний недоступна — по запасному списку сайта
  const index = await kb(env, 'index.json').catch(() => null);
  const itemList = await itemNames(env);
  const items = findMentioned(itemList, qWords);

  const free = qWords.filter((_, i) => !champWords.has(i)); // «Мастер Йи» — не ранг «Мастер+»
  const has = (list) => list.some((w) => free.some((q) => wordHit(q, w) || q.startsWith(w)));
  const roles = Object.keys(ROLE_WORDS).filter((r) => has(ROLE_WORDS[r]));
  const rank = Object.keys(RANK_WORDS).find((r) => has(RANK_WORDS[r])) || 'diamond_plus';
  const wantsMeta = META_WORDS.some((w) => free.join(' ').includes(w));

  const ctx = {
    source: 'винрейты/матчапы/сборки — официальная статистика Tencent; числа игры и патчи — блок knowledge',
    rankUsed: RANK_RU[rank],
    rankNote: rank === 'diamond_plus' ? 'ранг по умолчанию — Алмаз+ (игрок его не назвал)' : undefined,
  };

  let picked = [];
  if (champs.length) {
    const files = await Promise.all(champs.slice(0, 3).map((c) => box(`hero-tech/hero_${c.id}_stats.json`).catch(() => null)));
    const ok = files.filter(Boolean);
    picked = ok.map((f) => ({ id: String(f.heroId), role: pickRole(f, roles[0])?.role }));
    ctx.champions = ok.map((f) => champBlock(map, ratings.date, f, roles[0], rank));
    if (ok.length >= 2) ctx.pair = pairBlock(map, ok[0], ok[1], rank);
  }
  if (items.length && !index) {
    ctx.items = items.slice(0, 6).map(({ names, aliases, _at, _n, ...it }) => it);
    ctx.itemsNote = 'описания предметов — из базы сайта; винрейта отдельного предмета НЕ существует (есть только винрейт связок у чемпионов)';
  }
  if ((wantsMeta || (roles.length && !champs.length)) && !items.length) {
    ctx.meta = metaBlock(map, ratings, roles.length ? roles : Object.keys(ROLE_WORDS), rank);
  }

  // база знаний: текущий патч, история изменений, механики, советы сильных игроков
  let kn = null;
  try {
    kn = await knowledge(env, { raw: question, q: qWords.join(' '), champs: champs.map((c) => `champion:${c.id}`), items: items.map((i) => i.key).filter(Boolean), forced: [...forced] });
    ctx.knowledge = kn.context;
  } catch (e) {
    ctx.knowledge = { error: 'база патчей сейчас недоступна — про историю изменений и текущий патч не утверждай' };
  }
  // вопрос про числа/историю, а не «как играть» — винрейты и сборки не прикладываем, экономим место
  const aboutPlay = /против|контр|собира|сборк|билд|играть|винрейт|матчап|напарник|дуо|counter|build|play|against/i.test(question);
  if (kn && (kn.intents.history || kn.intents.kit || kn.intents.calc || kn.intents.claim) && !wantsMeta && !aboutPlay) { delete ctx.champions; delete ctx.pair; delete ctx.rankUsed; delete ctx.rankNote; if (champs.length) ctx.notAttached = NOT_ATTACHED; }

  // посчитали счётчиком одного чемпиона — матчапы, сборки и мета ни при чём, но общий винрейт оставляем: «стал ли сильнее»
  if (kn?.context.calculator && champs.length < 2 && !aboutPlay) {
    delete ctx.meta;
    if (items.length) delete ctx.champions;
    if (ctx.champions) { ctx.champions = ctx.champions.map(({ name, role, rank: rk, stats, statsDate }) => ({ name, role, rank: rk, stats, statsDate })); ctx.notAttached = NOT_ATTACHED; }
  }

  // «когда появляется барон» — вопрос про карту, а не про сильнейших топов
  if (kn?.context.mechanics && !wantsMeta) delete ctx.meta;

  // ранг относится только к винрейтам — без них не даём повода его назвать
  if (!ctx.champions && !ctx.meta && !ctx.pair) { delete ctx.rankUsed; delete ctx.rankNote; }

  const found = Boolean(champs.length || ctx.items || ctx.meta || kn?.found);
  return {
    found,
    context: ctx,
    matched: {
      heroes: picked,
      champions: champs.slice(0, 3).map((c) => c.names[0]), items: items.map((i) => i.ru), roles, rank, wantsMeta,
      kb: kn && { calc: Boolean(kn.context.calculator), patch: kn.context.askedPatch?.patch, entities: kn.context.entities?.map((e) => e.what), mechanics: kn.context.mechanics?.map((m) => m.topic), advice: kn.context.playerAdvice?.list.length || 0, intents: Object.keys(kn.intents).filter((k) => kn.intents[k]) },
    },
  };
}
