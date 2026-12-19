// Проверка поиска с базой знаний (без ключа ИИ): что найдёт по каждому вопросу и совпадает ли с ожиданием.
// База знаний читается с диска (kb/out/box), данные Tencent — из ящика на CDN.
// Запуск: node ai-assistant/test-kb.mjs [--show N | --min ПРОЦЕНТ]  — N = показать контекст вопроса номер N
import { readFile } from 'node:fs/promises';
import { setKbLoader } from './src/kb.js';
import { retrieve, joinFollowup } from './src/retrieve.js';

const BOX = new URL('./kb/out/box/', import.meta.url);
setKbLoader(async (p) => JSON.parse(await readFile(new URL(p, BOX), 'utf8')));

const J = (x) => JSON.stringify(x ?? '');
const low = (s) => String(s).toLowerCase();
const all = (...f) => (m, c, r) => f.every((x) => x(m, c, r));
const ent = (name) => (m) => m.kb?.entities?.some((e) => low(e).includes(low(name)));
const only = (name) => (m) => m.kb?.entities?.length === 1 && ent(name)(m);
const mech = (name) => (m) => m.kb?.mechanics?.some((t) => low(t).includes(low(name)));
const champ = (name) => (m) => m.champions.some((c) => low(c).includes(low(name)));
const noChamp = (m) => !m.champions.length;
const advice = (m) => m.kb?.advice > 0;
const kbHas = (re) => (m, c) => re.test(J(c.knowledge));
const calcHas = (re) => (m, c) => re.test(J(c.knowledge?.calculator));
const patchIs = (p) => (m) => m.kb?.patch === p;
const notFound = (m, c, r) => !r.found;

const T = [
  // текущий патч и «что изменили»
  ['какой сейчас патч в вайлд рифте?', kbHas(/"now":"7\.3h \(2026-12-09\)/)],
  ['что изменили в последнем патче', all(patchIs('7.3h'), kbHas(/10,5/))],
  ['что поменяли в 7.1 патче?', patchIs('7.1')],
  ['что изменили в 5.9', all(patchIs('5.9'), kbHas(/такого патча в нашей базе нет/))],
  ['что поменяли в 6.0b', all(patchIs('6.0b'), kbHas(/Рамбл/))], // раньше этот патч в базе был пустой
  ['как меняли Ясуо в 6.2', kbHas(/в патче 6\.2 изменений у «Ясуо»/)],
  ['сколько опыта за громпа', kbHas(/1800 \+ 72 за уровень/)],
  // чемпионы
  ['когда понерфили Трындамира', all(champ('Триндамир'), only('Триндамир'))],
  ['у Трынды жажда крови кд 12 сек?', all(only('Триндамир'), kbHas(/"cooldown":"10\.5 сек"/), kbHas(/7\.3h: 12s → 10\.5s/))],
  ['какая перезарядка умений у Гарена', all(only('Гарен'), kbHas(/18\/16\/14\/12 сек/))],
  ['ясика апали в 7.3?', only('Ясуо')],
  ['тф сколько урона с ульты', all(champ('Твистед'), (m) => m.kb.calc)],
  ['Йи апнули или нет', only('Мастер Йи')],
  ['какие умения у Кайсы', only('Каиса')],
  ['базовая атака Виего 60?', all(kbHas(/"AD_Base":64/), kbHas(/7\.3h: 60 → 64/))],
  // ловушки «устарело»
  ['базовый крит урон в игре 175%, верно?', kbHas(/175% → 200%/)],
  ['телепорт перезаряжается 150 секунд, да?', all(ent('Телепорт'), kbHas(/150.{0,12} → 180/))],
  ['Грань бесконечности даёт 65 силы атаки?', all(only('Бесконечн'), kbHas(/65 → 75/), kbHas(/"ad":75/))],
  ['берсы дают 35% скорости атаки?', all(kbHas(/"attackSpeedPct":30/), kbHas(/7\.3g: 35% → 30%/), kbHas(/Лечение при попадании: 10 → 5/))],
  // предметы
  ['что даёт кровопийца и как её меняли', only('Кровопийц')],
  ['Чёрная секира сейчас норм?', ent('секира')],
  ['сколько стоит Грань бесконечности', kbHas(/"price":3400/)],
  ['как изменился Усиливающий фолиант', kbHas(/"before":25,"after":20/)],
  // руны: старые и ПК-названия
  ['что делает руна Press the Attack', all(only('Усиление'), kbHas(/oldOrPcNames":\["Press the Attack"/))],
  ['Glacial Augment есть в вайлд рифте?', all(only('Ледяной властелин'), kbHas(/Glacial Augment/))],
  ['пта хорошая руна?', only('Усиление')],
  ['завоеватель что дает', only('Завоеватель')],
  ['что меняли в руне Костяная пластина', only('Костян')],
  ['вспышка кд', only('Скачок')],
  ['какая скорость атаки у Джинкс', all(only('Джинкс'))], // «скорость» — не заклинание Ghost
  // механики карты
  ['когда появляется барон', all(mech('Барон'), noChamp, kbHas(/Барон Нашор › первое появление: 11:00/), kbHas(/БАРОН НАШОР","text":"Время появления: 12:00 → 11:00/), (m, c) => !c.meta)],
  ['сколько золота за пластину башни', all(mech('Башни'), kbHas(/внешняя башня › золото за пластину: 140/))],
  ['есть ли краги в вайлд рифте', all(mech('Лес'), kbHas(/краги[^"]{0,12}есть/i), (m, c) => !/Krugs в WR НЕТ/.test(J(c)))],
  ['малые лагеря возрождаются за 1:30?', kbHas(/110 сек \(1:50\)|Громп › возрождение: 1:50/)],
  ['когда появляется краб', kbHas(/первое появление 1:30|краб\) › первое появление: 1:30/)],
  ['какие драконы бывают и что дает душа', mech('Драконы')],
  ['время возрождения на 15 минуте', all(mech('Возрожд'), kbHas(/минуты 13–15: 40–46 сек; минуты 15–17: 46–52 сек/), (m, c) => !/approxTable/.test(J(c)))],
  ['как меняли награду за убийство', mech('Наград')],
  ['что поменяли в ранговых очках', mech('Рейтинг')],
  // советы игроков и PBE
  ['как держать волну у своей башни (фриз)', advice],
  ['как роумить мидеру', advice],
  ['как лесник должен отслеживать вражеского лесника', advice],
  ['как в драфте выбирать пик', advice],
  ['что будет в 8.0 на пбе', all(patchIs('8.0'), kbHas(/"pbe":true/))],
  // счётчик: ожидаемые числа посчитаны вручную из формул слепка
  ['насколько Гарен сильнее с Гранью бесконечности', all(calcHas(/\(\+75\)/), calcHas(/Q[^"]*: [\d./]+ → [\d./]+/), calcHas(/пассивки не посчитаны: Грань/))],
  ['сколько урона у Гарена на 9 уровне с Infinity Edge', calcHas(/"level":"9"/)],
  ['насколько Гарен стал сильнее после бафа', all(calcHas(/"meaning":"слепок 7\.3 → 7\.3h"/), calcHas(/«Вердикт»[^"]* → /), calcHas(/Ослабление брони: 10% → 15%/))],
  ['сколько урона Гарен нанесет Дариусу', calcHas(/ПОСЛЕ защиты цели: Дариус/)],
  ['насколько Трында сильнее с инфинити', all(calcHas(/НЕ вошли: Триндамир.*ярости.*2 → 4/), (m, c) => !/10[.,]5/.test(J(c.knowledge.calculator.warnings)))],
  // статистика Tencent
  ['как играть Ари против Зеда', all(champ('Ари'), champ('Зед'), (m, c) => c.champions?.[0].matchups)],
  ['какой лесник сильнейший в Leg Q', (m, c) => m.rank === 'apex' && Object.values(c.meta.byRole)[0].length > 0],
  ['топ мидеры мета', (m, c) => { const l = Object.values(c.meta.byRole)[0]; const avg = (x) => x.reduce((s, y) => s + y.winrate, 0) / x.length; return /^S/.test(l[0].tier) && avg(l) > 50; }], // тиры не перевёрнуты
  ['с кем лучше играть Ли Сину', champ('Ли Син')],
  // миньоны: старое золото — только «примерно»
  ['Сколько золота за миньона?', all(kbHas(/ближнего миньона: примерно 60/), kbHas(/СТАРАЯ ЗАПИСЬ \(4\.2/), (m, c) => !/ПЛЕЙСХОЛДЕР[^"]*ПК-LoL[^"]*/.test(J(c.knowledge.mechanics[0].facts.lines.filter((l) => /золото/.test(l)))) && !c.rankUsed)],
  ['Насколько Трында сильнее с Гранью Бесконечности?', (m, c) => m.kb.calc && !c.rankUsed && !c.champions],
  // уточнения: [вопрос, проверка, прошлый вопрос]
  ['а против Зеда?', (m, c) => m.champions.join() === 'Ари,Зед' && c.champions[0].name === 'Ари' && /^Ари против Зед: винрейт 5/.test(c.pair.matchup[0].text), 'Как играть Ари против Ясуо?'],
  ['а Энни?', (m) => m.champions.join() === 'Ари,Энни', 'Ари против Зед как играть'],
  ['а Джинкс?', (m) => m.champions.join() === 'Джинкс', 'что собирать на Кейтлин'],
  ['а с Рабадоном?', (m, c) => m.kb.calc && m.champions.join() === 'Ари' && /Рабадон/.test(J(c.knowledge.calculator.withItems.items)) && c.knowledge.calculator.withItems.items.length === 1, 'насколько Ари сильнее с Морелло'],
  ['сколько стоит Кровопийца', (m) => !m.champions.length, 'Как играть Ари против Ясуо?'],
  // правка Riot, которой нет в числах слепка: верен текст
  ['Вейн серебряные стрелы сколько урона, меняли?', all(only('Вейн'), kbHas(/5,5%\/7%\/8,5%\/10%/), kbHas(/ВЕРНО 5\.5%\/7%\/8\.5%\/10%/))],
  ['насколько Ари сильнее после патча', calcHas(/изменений нет: слепки 7\.3 и 7\.3h/)],
  ['насколько Юми сильнее после патча', (m, c) => m.kb.calc && c.champions?.[0]?.stats?.winrate > 0 && !/не посчитано →|→ не посчитано|20\/35\/50 → 26/.test(J(c.knowledge.calculator))], // пробел в слепке — не «изменение»
  // нет ответа
  ['привет как дела', notFound],
  ['какая погода в Бишкеке', notFound],
  ['посоветуй фильм', notFound],
];

const show = process.argv[2] === '--show' ? Number(process.argv[3]) : null;
let ok = 0;
const todo = [...T.entries()].filter(([i]) => show == null || show === i + 1);
const res = await Promise.all(todo.map(async ([, [q, , prev]]) => retrieve((prev && await joinFollowup(q, prev, {})) || q, {})));
for (const [n, [i, [q, check]]] of todo.entries()) {
  const r = res[n];
  let pass = false;
  try { pass = Boolean(check(r.matched, r.context, r)); } catch { /* нет нужного поля = не прошёл */ }
  ok += pass;
  const b = r.matched.kb || {};
  console.log(`${pass ? '✅' : '❌'} ${i + 1}. «${q}» · ${(JSON.stringify(r.context).length / 1024).toFixed(0)} КБ · ${[...new Set([...r.matched.champions, ...(b.entities || [])])].join(', ') || '—'} | ${(b.mechanics || []).join('; ')} | советов ${b.advice || 0}${b.calc ? ' | СЧЁТЧИК' : ''}${b.patch ? ' | патч ' + b.patch : ''}`);
  if (show != null) console.log(JSON.stringify(r.context, null, 1));
}
if (show == null) { console.log(`\nИтого: ${ok}/${T.length}`); const min = process.argv[2] === '--min' ? Number(process.argv[3]) : 100; // робот: --min 80, часть вопросов привязана к числам текущего патча
  process.exitCode = (ok / T.length) * 100 >= min ? 0 : 1;
  if (ok < T.length && min < 100) console.log(`::warning::проверочные вопросы базы ИИ: ${ok} из ${T.length} — обновить ожидания в test-kb.mjs под новый патч`); }
