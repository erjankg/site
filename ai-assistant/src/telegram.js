// Telegram-бот: Telegram шлёт сообщение на /tg → отвечаем тем же «мозгом», что и сайт.
import { answer } from './answer.js';
import { pickMedia, buttonsFor, buttonQuestion, TG_STYLE, cardText, polish } from './media.js';

const HELLO = `Привет! Я помощник <b>pro-wildrift.com</b> по Wild Rift.
Отвечаю только по нашей базе — с источником и датой данных.

Спроси, например:
• как играть Ари против Зеда
• кто контрит Ясуо на миде
• что даёт Кровопийца
• кто сильнейший лесник
• когда нерфили Ясуо / что изменили в 7.3h
• сколько золота за пластину башни
Можно уточнять: «а против Зеда?» — я помню прошлый вопрос 30 минут.`;

const LAST_TTL = 30 * 60;

// «игрок говорит, что база устарела» → Эржану в личку (ADMIN_CHAT_ID) + в журнал KV на 30 дней
export async function reportVerify(env, ctx, { where, who, question, note }) {
  const line = `⚑ СВЕРИТЬ (${where}${who ? ', ' + who : ''})\nВопрос: ${question}\nЧто сверить: ${note}`;
  const jobs = [];
  if (env.LIMITS) jobs.push(env.LIMITS.put(`verify:${Date.now()}`, line, { expirationTtl: 30 * 24 * 3600 }));
  if (env.ADMIN_CHAT_ID && env.TG_BOT_TOKEN) jobs.push(tg(env, 'sendMessage', { chat_id: env.ADMIN_CHAT_ID, text: line }));
  const all = Promise.allSettled(jobs);
  if (ctx?.waitUntil) ctx.waitUntil(all); else await all;
}

const tg = (env, method, body) => fetch(`https://api.telegram.org/bot${env.TG_BOT_TOKEN}/${method}`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

// ответ ИИ в разметке Markdown → безопасный HTML Telegram. Строки «> …» → цитата, длинная — свёрнутая
export function toTgHtml(md) {
  const html = String(md || '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/^#{1,6}\s*(.+)$/gm, '<b>$1</b>')
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/^((?:&gt;)?[ \t]*)[*-][ \t]+/gm, '$1• ')
    .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<i>$2</i>');
  return html.replace(/(?:^&gt;.*(?:\n|$))+/gm, (q) => {
    const lines = q.trimEnd().split('\n').map((l) => l.replace(/^&gt;[ \t]?/, ''));
    return `<blockquote${lines.length > 3 ? ' expandable' : ''}>${lines.join('\n')}</blockquote>\n`;
  }).trim();
}

const CAPTION_MAX = 1000; // у Telegram 1024 знака под картинкой

// картинка + текст + кнопки; что-то не понравилось Telegram → шлём проще, но ответ игрок получит всегда
export async function send(env, chatId, text, { replyTo, media, buttons } = {}) {
  const base = { chat_id: chatId, reply_parameters: replyTo ? { message_id: replyTo, allow_sending_without_reply: true } : undefined };
  const keys = buttons?.length ? { reply_markup: { inline_keyboard: buttons } } : {};
  const html = toTgHtml(text);
  const ok = async (method, body) => {
    const r = await tg(env, method, { ...base, ...body });
    if (!r.ok) console.log(`Telegram ${method}: ${r.status} ${(await r.text()).slice(0, 200)}`);
    return r.ok;
  };
  const photo = media && media.type !== 'icon';
  if (photo && text.length <= CAPTION_MAX && await ok('sendPhoto', { photo: media.url, caption: html, parse_mode: 'HTML', ...keys })) return;
  // длинный ответ под картинку не влезает: карточка отдельно, арт — превью над текстом; иконка — маленькая сбоку
  if (media?.type === 'card' && text.length > CAPTION_MAX) await ok('sendPhoto', { photo: media.url });
  const preview = media && media.type !== 'card'
    ? { url: media.url, show_above_text: photo, prefer_large_media: photo || undefined, prefer_small_media: !photo || undefined }
    : { is_disabled: true };
  if (await ok('sendMessage', { text: html, parse_mode: 'HTML', link_preview_options: preview, ...keys })) return;
  await ok('sendMessage', { text, link_preview_options: { is_disabled: true }, ...keys });
}

// подача для Telegram: живой тон + картинка + кнопки
export async function prepare(asked, r) {
  const [media, buttons] = await Promise.all([pickMedia(asked, r).catch(() => null), buttonsFor(asked, r).catch(() => null)]);
  return { style: TG_STYLE, text: media?.type === 'card' ? cardText(r) : null, media, buttons, polish };
}

// Нажатия на кнопки Telegram присылает, только если вебхук на них подписан. Проверяем один раз и доподписываем.
async function ensureButtons(env) {
  if (!env.LIMITS || await env.LIMITS.get('hook:callback')) return;
  const info = (await (await tg(env, 'getWebhookInfo', {})).json()).result;
  const list = info?.allowed_updates;
  if (info?.url && list?.length && !list.includes('callback_query')) {
    const r = await tg(env, 'setWebhook', { url: info.url, secret_token: env.TG_SECRET, allowed_updates: [...list, 'callback_query'] });
    if (!r.ok) return;
  }
  if (info?.url) await env.LIMITS.put('hook:callback', '1');
}

async function ask(env, overLimit, { chatId, from, q, replyTo, title }) {
  if (await overLimit(env, `tg${from?.id || chatId}`)) {
    await send(env, chatId, `Лимит ${env.DAILY_LIMIT || 20} вопросов в день исчерпан — возвращайся завтра.`, { replyTo });
    return;
  }
  // «печатает…» гаснет через 5 секунд — продлеваем, пока ждём ответ
  const typing = () => tg(env, 'sendChatAction', { chat_id: chatId, action: 'typing' }).catch(() => {});
  await typing();
  const timer = setInterval(typing, 4500);
  try {
    const prev = !title && env.LIMITS ? await env.LIMITS.get(`last:${chatId}`, 'json').catch(() => null) : null;
    const r = await answer(env, q, prev, { prepare });
    await send(env, chatId, title ? `**${title}**\n\n${r.text}` : r.text, { replyTo, media: r.media, buttons: r.buttons });
    if (env.LIMITS && r.found) await env.LIMITS.put(`last:${chatId}`, JSON.stringify({ q: r.asked || q, a: r.text.slice(0, 600) }), { expirationTtl: LAST_TTL });
    if (r.verify) await reportVerify(env, null, { where: 'Telegram', who: from?.username ? '@' + from.username : null, question: q, note: r.verify });
  } catch (e) {
    console.log(`ошибка ответа: ${e.message}`);
    await send(env, chatId, e.status === 429 ? 'ИИ сейчас перегружен (бесплатный лимит). Попробуй через минуту.' : 'Ошибка ИИ, попробуй позже.', { replyTo });
  } finally { clearInterval(timer); }
}

export async function handle(env, update, overLimit) {
  const cb = update.callback_query;
  if (cb) {
    await tg(env, 'answerCallbackQuery', { callback_query_id: cb.id }); // убрать «часики» на кнопке
    const q = cb.message && await buttonQuestion(cb.data);
    if (q) await ask(env, overLimit, { chatId: cb.message.chat.id, from: cb.from, q, title: q });
    return;
  }
  const msg = update.message;
  const text = msg?.text?.trim();
  if (!msg || !text) return;
  const chatId = msg.chat.id;
  await ensureButtons(env).catch((e) => console.log(`вебхук: ${e.message}`));

  if (text.startsWith('/start') || text.startsWith('/help')) {
    await tg(env, 'sendMessage', { chat_id: chatId, text: HELLO, parse_mode: 'HTML' });
    return;
  }
  // свой номер чата — чтобы вписать его в ADMIN_CHAT_ID (куда слать сигналы «сверить»)
  if (text.startsWith('/id')) {
    await tg(env, 'sendMessage', { chat_id: chatId, text: `Номер этого чата: ${chatId}` });
    return;
  }
  await ask(env, overLimit, { chatId, from: msg.from, q: text.replace(/^\/\w+(@\w+)?\s*/, ''), replyTo: msg.message_id });
}

export async function telegramWebhook(req, env, ctx, overLimit) {
  // чужие запросы отсекаем: Telegram присылает наш секрет в заголовке
  if (req.headers.get('X-Telegram-Bot-Api-Secret-Token') !== env.TG_SECRET) return new Response('forbidden', { status: 403 });
  const update = await req.json().catch(() => null);
  // Telegram ждёт быстрый ответ — отвечаем сразу, а ИИ работает в фоне
  if (update) ctx.waitUntil(handle(env, update, overLimit));
  return new Response('ok');
}
