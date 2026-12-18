// Cloudflare Worker: POST /ask {question} → {text}. Ключ ИИ живёт только здесь (секрет).

import { answer } from './answer.js';
import { telegramWebhook } from './telegram.js';

const json = (data, status, cors) => new Response(JSON.stringify(data), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors },
});

function corsFor(req, env) {
  const origin = req.headers.get('Origin') || '';
  const allowed = String(env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!allowed.includes(origin)) return {};
  return { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', Vary: 'Origin' };
}

// лимит вопросов на человека в сутки (по IP). Без KV — лимита нет.
async function overLimit(env, ip) {
  if (!env.LIMITS) return false;
  const day = new Date().toISOString().slice(0, 10);
  const key = `${day}:${ip}`;
  const used = Number(await env.LIMITS.get(key)) || 0;
  if (used >= Number(env.DAILY_LIMIT || 20)) return true;
  await env.LIMITS.put(key, String(used + 1), { expirationTtl: 60 * 60 * 26 });
  return false;
}

export default {
  async fetch(req, env, ctx) {
    const cors = corsFor(req, env);
    const url = new URL(req.url);
    if (url.pathname === '/tg' && req.method === 'POST') return telegramWebhook(req, env, ctx, overLimit);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (url.pathname !== '/ask' || req.method !== 'POST') return json({ error: 'POST /ask' }, 404, cors);

    let body;
    try { body = await req.json(); } catch { return json({ error: 'нужен JSON {question}' }, 400, cors); }

    const ip = req.headers.get('CF-Connecting-IP') || 'unknown';
    if (await overLimit(env, ip)) {
      return json({ text: `Лимит ${env.DAILY_LIMIT || 20} вопросов в день исчерпан — возвращайся завтра.` }, 429, cors);
    }
    try {
      return json(await answer(env, body.question), 200, cors);
    } catch (e) {
      const busy = e.status === 429;
      return json({ text: busy ? 'ИИ сейчас перегружен (бесплатный лимит). Попробуй через минуту.' : 'Ошибка ИИ, попробуй позже.', error: e.message }, busy ? 503 : 502, cors);
    }
  },
};
