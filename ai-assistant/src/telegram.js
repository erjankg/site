// Telegram-бот: Telegram шлёт сообщение на /tg → отвечаем тем же «мозгом», что и сайт.
import { answer } from './answer.js';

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

// ответ ИИ в разметке Markdown → безопасный HTML Telegram
function toTgHtml(md) {
  return String(md || '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/^#{1,6}\s*(.+)$/gm, '<b>$1</b>')
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/^\s*[*-]\s+/gm, '• ')
    .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<i>$2</i>');
}

async function send(env, chatId, text, replyTo) {
  const base = { chat_id: chatId, reply_parameters: replyTo ? { message_id: replyTo, allow_sending_without_reply: true } : undefined };
  const r = await tg(env, 'sendMessage', { ...base, text: toTgHtml(text), parse_mode: 'HTML', link_preview_options: { is_disabled: true } });
  // разметка не понравилась Telegram — шлём простым текстом
  if (!r.ok) await tg(env, 'sendMessage', { ...base, text });
}

async function handle(env, update, overLimit) {
  const msg = update.message;
  const text = msg?.text?.trim();
  if (!msg || !text) return;
  const chatId = msg.chat.id;

  if (text.startsWith('/start') || text.startsWith('/help')) {
    await tg(env, 'sendMessage', { chat_id: chatId, text: HELLO, parse_mode: 'HTML' });
    return;
  }
  // свой номер чата — чтобы вписать его в ADMIN_CHAT_ID (куда слать сигналы «сверить»)
  if (text.startsWith('/id')) {
    await tg(env, 'sendMessage', { chat_id: chatId, text: `Номер этого чата: ${chatId}` });
    return;
  }
  if (await overLimit(env, `tg${msg.from?.id || chatId}`)) {
    await send(env, chatId, `Лимит ${env.DAILY_LIMIT || 20} вопросов в день исчерпан — возвращайся завтра.`, msg.message_id);
    return;
  }
  await tg(env, 'sendChatAction', { chat_id: chatId, action: 'typing' });
  try {
    const q = text.replace(/^\/\w+(@\w+)?\s*/, '');
    const prev = env.LIMITS ? await env.LIMITS.get(`last:${chatId}`, 'json').catch(() => null) : null;
    const r = await answer(env, q, prev);
    await send(env, chatId, r.text, msg.message_id);
    if (env.LIMITS && r.found) await env.LIMITS.put(`last:${chatId}`, JSON.stringify({ q: r.asked || q, a: r.text.slice(0, 600) }), { expirationTtl: LAST_TTL });
    if (r.verify) await reportVerify(env, null, { where: 'Telegram', who: msg.from?.username ? '@' + msg.from.username : null, question: q, note: r.verify });
  } catch (e) {
    await send(env, chatId, e.status === 429 ? 'ИИ сейчас перегружен (бесплатный лимит). Попробуй через минуту.' : 'Ошибка ИИ, попробуй позже.', msg.message_id);
  }
}

export async function telegramWebhook(req, env, ctx, overLimit) {
  // чужие запросы отсекаем: Telegram присылает наш секрет в заголовке
  if (req.headers.get('X-Telegram-Bot-Api-Secret-Token') !== env.TG_SECRET) return new Response('forbidden', { status: 403 });
  const update = await req.json().catch(() => null);
  // Telegram ждёт быстрый ответ — отвечаем сразу, а ИИ работает в фоне
  if (update) ctx.waitUntil(handle(env, update, overLimit));
  return new Response('ok');
}
