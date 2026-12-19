// Проверка Telegram-части без настоящего Telegram и ИИ: что уйдёт игроку на вопрос, нажатие, длинный ответ, сбой картинки.
//   node ai-assistant/test-tg.mjs
import { readFile } from 'node:fs/promises';
import { setKbLoader } from './src/kb.js';
import { handle, toTgHtml } from './src/telegram.js';
import { polish } from './src/media.js';

const BOX = new URL('./kb/out/box/', import.meta.url);
setKbLoader(async (p) => JSON.parse(await readFile(new URL(p, BOX), 'utf8')));
const CARDS = process.env.CARDS_DIR; // ещё не опубликованные карточки — с диска
const real = globalThis.fetch;
let sent, aiText, failPhoto, system;
const res = (o, ok = true) => new Response(JSON.stringify(o), { status: ok ? 200 : 400 });
globalThis.fetch = async (url, o) => {
  const u = String(url);
  if (u.includes('api.telegram.org')) {
    const method = u.split('/').pop(), body = JSON.parse(o.body);
    sent.push({ method, ...body });
    if (method === 'getWebhookInfo') return res({ result: { url: 'https://x/tg', allowed_updates: ['message'] } });
    return res({ ok: true }, !(failPhoto && method === 'sendPhoto'));
  }
  if (u.includes('generativelanguage')) { system = JSON.parse(o.body).system_instruction.parts[0].text; return res({ candidates: [{ content: { parts: [{ text: aiText }] } }] }); }
  if (CARDS && u.includes('data-ai-cards/index.json')) return new Response(await readFile(`${CARDS}/index.json`));
  return real(url, o);
};
const store = new Map();
const env = { TG_BOT_TOKEN: 't', TG_SECRET: 's', GEMINI_API_KEY: 'k', LIMITS: { get: async (k, t) => (t === 'json' ? JSON.parse(store.get(k) || 'null') : store.get(k) ?? null), put: async (k, v) => store.set(k, v) } };
const run = async (update, text = 'Бери **Затмение**.', fail = false) => { sent = []; aiText = text; failPhoto = fail; system = ''; await handle(env, update, async () => false); return sent.filter((x) => !/sendChatAction/.test(x.method)); };
const say = (text) => ({ message: { message_id: 5, chat: { id: 1 }, from: { id: 1 }, text } });
let bad = 0;
const check = (name, ok, info) => { if (!ok) bad++; console.log(`${ok ? '✅' : '❌'} ${name}${ok ? '' : ' → ' + JSON.stringify(info).slice(0, 700)}`); };

let r = await run(say('что собирать на Зеда'));
check('первое сообщение подписывает вебхук на кнопки', r.some((x) => x.method === 'setWebhook' && x.allowed_updates.includes('callback_query') && x.secret_token === 's'), r);
let p = r.find((x) => x.method === 'sendPhoto');
check('сборка → карточка на миде', /10039_Mid\.jpg\?d=/.test(p?.photo) && /^Зед на миде — вот самая выигрышная сборка: <b>.+ → .+ → .+<\/b>\. С ней выигрывают <b>\d\d,\d%<\/b>/.test(p.caption) && p.caption.length < 1000, r);
console.log('\n' + p?.caption + '\n');
const keys = p?.reply_markup?.inline_keyboard.flat() || [];
check('под ней кнопки ≤64 байт, без повтора «Сборка» этой же линии', keys.length >= 3 && keys.every((k) => Buffer.byteLength(k.callback_data) <= 64) && !keys.some((k) => k.callback_data === 'q:b:10039:Mid'), keys);
check('карточка — без ИИ', system === '', system.slice(-200));
for (const k of keys) {
  r = await run({ callback_query: { id: '1', data: k.callback_data, from: { id: 1 }, message: { chat: { id: 1 } } } });
  check(`кнопка «${k.text}»`, r[0].method === 'answerCallbackQuery' && r.some((x) => x.method === 'sendPhoto' && x.caption.startsWith('<b>')), r);
}
r = await run(say('что собирать на Зеда в лесу')); check('Зед в лесу → карточка леса', /10039_Jungle/.test(r[0]?.photo), r);
r = await run(say('как играть Ари против Ясуо')); check('матчап → арт, не карточка', /Ahri_0\.jpg/.test(r[0]?.photo), r);
r = await run(say('что собирать на Зеда на мастере')); check('другой ранг → не карточка Алмаз+', /Zed_0\.jpg/.test(r[0]?.photo), r);
r = await run(say('что даёт Кровопийца')); check('предмет → маленькая иконка', r[0]?.method === 'sendMessage' && r[0].link_preview_options.prefer_small_media && /\.png/.test(r[0].link_preview_options.url), r);
r = await run(say('привет как дела')); check('привет → без картинки и кнопок', r.length === 1 && r[0].link_preview_options.is_disabled && !r[0].reply_markup, r);
r = await run(say('спасибо')); check('спасибо → не повторяет прошлый ответ', r.length === 1 && /Не за что/.test(r[0].text), r);
r = await run(say('ок, а против Зеда?')); check('«ок, а против Зеда?» — всё ещё вопрос', !/Привет|Не за что/.test(r[0]?.caption || r[0]?.text), r);
r = await run(say('когда появляется барон')); check('карта → без картинки', r.length === 1 && r[0].link_preview_options.is_disabled, r);
r = await run(say('что меняли у Ари'), 'а'.repeat(1500)); check('длинный ответ → текст с артом сверху', r.length === 1 && r[0].method === 'sendMessage' && r[0].link_preview_options.show_above_text, r);
r = await run(say('что собирать на Зеда'), 'Бери', true); check('картинка не прошла → ответ всё равно дошёл', r.at(-1).method === 'sendMessage' && /^Зед на миде/.test(r.at(-1).text), r);
const h = toTgHtml('Вывод: <5%\n\n> * 7.3: **a**\n> 7.2: б\n> 7.1: в\n> 7.0: г\n\n*Алмаз+*');
check('длинный перечень сворачивается', h === 'Вывод: &lt;5%\n\n<blockquote expandable>• 7.3: <b>a</b>\n7.2: б\n7.1: в\n7.0: г</blockquote>\n\n<i>Алмаз+</i>', h);
const pl = polish('Срез брони **15%** вместо 10%. Это помогает ему справляться с целями. Урон вырос, что делает его опаснее. Эти изменения направлены на то, чтобы сборки стали лучше.\nВинрейт 54.93%, щит 0,02% и 8,33.');
check('пустые объяснения вырезаны, числа целы', pl === 'Срез брони **15%** вместо 10%. Урон вырос.\nВинрейт 54,9%, щит 0,02% и 8,33.', pl);
console.log(bad ? `ошибок: ${bad}` : 'Telegram: всё в порядке');
process.exit(bad ? 1 : 0);
