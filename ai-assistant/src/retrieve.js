// Поиск по базе: кто/что упомянуто в вопросе → свежие данные Tencent из нашего ящика → кусок для ИИ.
import { box, ROLE_RU, RANK_RU, nameOf } from './data.js';
import ITEMS from './items.json' with { type: 'json' };

const norm = (s) => String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]/g, '');
const words = (s) => String(s || '').toLowerCase().replace(/ё/g, 'е').split(/[^a-zа-я0-9]+/).filter(Boolean);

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

function champBlock(map, ratingsDate, file, roleAsked, rank) {
  const name = nameOf(map.heroes[file.heroId], file.heroId);
  const roles = file.roles || [];
  const byPr = (r) => r.ranks?.diamond_plus?.pr ?? r.ranks?.all?.pr ?? 0;
  const roleObj = roles.find((r) => r.role === roleAsked) || [...roles].sort((a, b) => byPr(b) - byPr(a))[0];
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
      note: 'winrate = винрейт ЭТОГО чемпиона против соперника на линии',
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
      boots: rec.boots && { item: nameOf(map.items[rec.boots.item], rec.boots.item), winrate: rec.boots.wr, pickrate: rec.boots.pr, date: file.sources?.boots },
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

export async function retrieve(question) {
  const qWords = words(question);
  const [map, ratings] = await Promise.all([box('tencent-map.json'), box('ratings.json')]);

  const heroes = Object.entries(map.heroes).map(([id, h]) => ({ id, names: [h.ru, h.en].filter(Boolean) }));
  const champs = findMentioned(heroes, qWords);
  const champWords = new Set(champs.flatMap((c) => Array.from({ length: c._n }, (_, k) => c._at + k)));
  const items = findMentioned(ITEMS.map((it) => ({ ...it, names: [it.ru, it.en].filter(Boolean) })), qWords);

  const free = qWords.filter((_, i) => !champWords.has(i)); // «Мастер Йи» — не ранг «Мастер+»
  const has = (list) => list.some((w) => free.some((q) => wordHit(q, w) || q.startsWith(w)));
  const roles = Object.keys(ROLE_WORDS).filter((r) => has(ROLE_WORDS[r]));
  const rank = Object.keys(RANK_WORDS).find((r) => has(RANK_WORDS[r])) || 'diamond_plus';
  const wantsMeta = META_WORDS.some((w) => free.join(' ').includes(w));

  const ctx = {
    source: 'официальная статистика Tencent (китайский сервер Wild Rift), наш ящик данных',
    rankUsed: RANK_RU[rank],
    rankNote: rank === 'diamond_plus' ? 'ранг по умолчанию — Алмаз+ (игрок его не назвал)' : undefined,
  };

  if (champs.length) {
    const files = await Promise.all(champs.slice(0, 3).map((c) => box(`hero-tech/hero_${c.id}_stats.json`).catch(() => null)));
    const ok = files.filter(Boolean);
    ctx.champions = ok.map((f) => champBlock(map, ratings.date, f, roles[0], rank));
    if (ok.length >= 2) ctx.pair = pairBlock(map, ok[0], ok[1], rank);
  }
  if (items.length) {
    ctx.items = items.slice(0, 6).map(({ names, aliases, _at, _n, ...it }) => it);
    ctx.itemsNote = 'описания предметов — из базы сайта; винрейта отдельного предмета НЕ существует (есть только винрейт связок у чемпионов)';
  }
  if ((wantsMeta || (roles.length && !champs.length)) && !items.length) {
    ctx.meta = metaBlock(map, ratings, roles.length ? roles : Object.keys(ROLE_WORDS), rank);
  }

  const found = Boolean(ctx.champions || ctx.items || ctx.meta);
  return {
    found,
    context: ctx,
    matched: { champions: (ctx.champions || []).map((c) => c.name), items: items.map((i) => i.ru), roles, rank, wantsMeta },
  };
}
