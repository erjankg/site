// Картинка и кнопки под ответ в Telegram. Карточки сборок заранее рисует cards/render.mjs → ветка data-ai-cards.
import { branchJson } from './cdn.js';
import { box, nameOf } from './data.js';

const CARDS = 'https://raw.githubusercontent.com/erjankg/site/data-ai-cards';
const ROLE_WORD = { Baron: 'топ', Jungle: 'лес', Mid: 'мид', Dragon: 'адк', Support: 'саппорт' };
const ROLE_LABEL = { Baron: 'на Бароне', Jungle: 'в лесу', Mid: 'на миде', Dragon: 'на Драконе', Support: 'в поддержке' };

let mem = null;
async function cards() {
  if (mem && Date.now() - mem.t < 3600e3) return mem.v;
  const v = await branchJson('data-ai-cards', 'index.json').catch(() => ({ cards: {}, art: {} }));
  mem = { v, t: Date.now() };
  return v;
}

const KIND = [
  ['b', /собира|собрат|сборк|билд|закуп|что (купить|покупать|брать)|какие предметы|build/i],
  ['r', /рун[ыуа]?(?=\s|$|[?.,!])|runes?/i],
  ['c', /контр|против кого|сложно играть|counter/i],
  ['h', /меняли|менял|изменил|понерф|нерф|баф|апнул|апали|histor/i],
];
export const kindOf = (q) => KIND.find(([, re]) => re.test(q))?.[0] || null;

// {type: card|art|icon, url} или null. Картинка только по делу: «привет» и вопросы про карту — без неё.
export async function pickMedia(question, r) {
  const hero = r.matched.heroes?.[0];
  if (hero) {
    const idx = await cards();
    // карточка нарисована для Алмаз+ и одного чемпиона — про другой ранг или матчап она бы соврала
    if (kindOf(question) === 'b' && r.matched.heroes.length === 1 && r.matched.rank === 'diamond_plus' && idx.cards[hero.id]?.includes(hero.role)) {
      return { type: 'card', url: `${CARDS}/${hero.id}_${hero.role}.jpg?d=${idx.date}` };
    }
    return idx.art?.[hero.id] ? { type: 'art', url: idx.art[hero.id] } : null;
  }
  const names = r.matched.kb?.entities || [];
  if (names.length !== 1) return null;
  const map = await box('tencent-map.json');
  for (const kind of ['items', 'runes', 'spells']) {
    const hit = Object.values(map[kind] || {}).find((x) => x.icon && (x.ru === names[0] || x.en === names[0]));
    if (hit) return { type: 'icon', url: hit.icon };
  }
  return null;
}

// готовые вопросы под ответом; нажатие = обычный вопрос. callback_data Telegram — не больше 64 байт, поэтому коды.
export async function buttonsFor(question, r) {
  const hero = r.matched.heroes?.[0];
  if (!hero) return null;
  const idx = await cards();
  const now = kindOf(question);
  const other = (idx.cards[hero.id] || []).find((x) => x !== hero.role);
  const all = [
    now !== 'b' && idx.cards[hero.id]?.includes(hero.role) && ['🛡 Сборка', 'b', hero.role],
    now !== 'r' && ['🔮 Руны', 'r', hero.role],
    now !== 'c' && ['⚔️ Против кого сложно', 'c', hero.role],
    now === 'b' && other && [`🛡 Сборка ${ROLE_LABEL[other]}`, 'b', other],
    now !== 'h' && ['📜 Что меняли', 'h', hero.role],
  ].filter(Boolean).slice(0, 4).map(([text, k, role]) => ({ text, callback_data: `q:${k}:${hero.id}:${role}` }));
  return [all.slice(0, 2), all.slice(2)].filter((row) => row.length);
}

// код кнопки → обычный вопрос словами
export async function buttonQuestion(data) {
  const [, k, id, role] = String(data).match(/^q:([brch]):(\d+):(\w+)$/) || [];
  const hero = k && (await box('tencent-map.json')).heroes[id];
  if (!hero) return null;
  const name = nameOf(hero, id), lane = ROLE_WORD[role] || '';
  return {
    b: `Что собирать на ${name}, ${lane}?`,
    r: `Какие руны брать на ${name}, ${lane}?`,
    c: `Против кого сложно играть за ${name}, ${lane}? Кто контрит?`,
    h: `Что меняли у ${name} в последних патчах?`,
  }[k];
}

export const TG_STYLE = `
СТИЛЬ ОТВЕТА (Telegram) — меняется только подача, все правила выше действуют:
— Пиши как живой опытный игрок другу в чате: на «ты», обычными словами, без канцелярита («согласно статистике», «показатели», «на данный момент», «является» — не писать). Первая фраза — сразу ответ.
— Короткие абзацы по 1–3 предложения, между ними пустая строка. Обычно хватает 60–120 слов.
— Если тем несколько, начинай абзац с одного значка и жирного слова: 🛡 **Сборка**, 🔮 **Руны**, ⚔️ **Матчап**, 📈 **Усилили**, 📉 **Ослабили**, 🗺 **Карта**, 💡 **Совет**. Больше одного значка на абзац не ставь. На простой вопрос — один-два абзаца без заголовков.
— Названия предметов, умений и главные числа — **жирным**. Винрейт округляй до десятых: 54,9%.
— Длинный перечень изменений по патчам (больше трёх строк): сначала вывод своими словами, потом перечень, каждая строка начинается с «> » — он свернётся.
— Дату и ранг назови один раз, в последней строке курсивом: *Алмаз+, данные за 18.12*. Для чисел умений и предметов вместо этого — патч.
— Не льсти, не зови «обращаться ещё».
ГЛАВНОЕ: живой тон — это только слова, фактов он не добавляет. ЗАПРЕЩЕНО объяснять от себя, зачем нужен предмет или руна, где чемпион силён и к чему ведёт изменение: «для мобильности», «против брони», «в затяжных боях», «легче убивать танков», «поможет на линии». Есть число — назови число («раньше 10%, теперь 15%») и остановись. Совет сильного игрока передай близко к его тексту, ничего не дописывая. Перед отправкой вычеркни каждую фразу, которую нельзя показать пальцем в ДАННЫХ.`;

// Подпись под карточкой собирает код, а не ИИ: те же числа, что на картинке, без ожидания и без выдумок.
const pct = (x) => `**${x.toFixed(1).replace('.', ',')}%**`;
const LANE = { Baron: 'на Бароне', Jungle: 'в лесу', Mid: 'на миде', Dragon: 'на Драконе', Support: 'в поддержке' };
export function cardText(r) {
  const c = r.context.champions?.[0], b = c?.recommendedBuild;
  if (!b?.items) return null;
  const chain = (x) => `**${x.items.join(' → ')}**`;
  const pop = c.mostPopularItemSets?.[0];
  const same = pop && pop.items.join() === b.items.items.join();
  const sameSet = pop && [...pop.items].sort().join() === [...b.items.items].sort().join();
  const rare = b.items.pickrate < 1 ? ' Но игр с ней мало, меньше 1%, так что процент может гулять.' : '';
  const out = [`${c.name} ${LANE[r.matched.heroes[0].role]} — вот самая выигрышная сборка: ${chain(b.items)}. С ней выигрывают ${pct(b.items.winrate)} игр.${same ? ' Её же и собирают чаще всего.' : rare}`];
  if (pop && !same) out.push(sameSet
    ? `Чаще собирают те же предметы, но в другом порядке: ${chain(pop)}. Там ${pct(pop.winrate)}.`
    : `Чаще всего собирают другое: ${chain(pop)}. Там ${pct(pop.winrate)}.`);
  const t = b.boots;
  if (t) out.push(`👟 Ботинки — **${t.item}**, ${pct(t.winrate)} побед. ${t.popular ? 'Их и берут чаще всего.' : `Чаще берут другие, эти — в ${t.pickrate.toFixed(1).replace('.', ',')}% игр.`}${t.date && t.date !== b.date ? ` *(по ботинкам данные за ${t.date.split('-').reverse().join('.')})*` : ''}`);
  if (b.spells) out.push(`✨ Заклинания — **${b.spells.spells.join('** и **')}**.`);
  return out.join('\n\n');
}

// Что слабая модель забывает, доделывает код: пустые объяснения без чисел («это помогает ему…», «, что делает его опаснее»),
// винрейт до десятых.
const WHY = '(?:помога|позволя|дела(?:ет|ют)|повыша|упроща|облегча|направлен)';
export function polish(text) {
  return text
    .replace(new RegExp(`(^|[.!?]\\s+)(?:Это|Так|Эти изменения|Такие изменения|Благодаря этому|Всё это)\\s+(?:[а-яё]+\\s+){0,3}?${WHY}[^.!?\\d\\n]*[.!?]`, 'gm'), (m, a) => a.trimEnd())
    .replace(new RegExp(`,\\s+(?:что|это)\\s+(?:также\\s+)?${WHY}[^.!?\\d\\n]*(?=[.!?])`, 'g'), '')
    .replace(/(^|[^\d.,])([3-6]\d)[.,](\d\d)%/g, (m, a, x, y) => `${a}${(+`${x}.${y}`).toFixed(1).replace('.', ',')}%`)
    .trim();
}
