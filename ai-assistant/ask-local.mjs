// Задать вопрос ИИ прямо из терминала (без Cloudflare).
// Запуск: GEMINI_API_KEY=... node ai-assistant/ask-local.mjs "как играть Ари против Зеда"

import { answer } from './src/answer.js';


const env = { GEMINI_API_KEY: process.env.GEMINI_API_KEY, MODEL: process.env.MODEL, FALLBACK_MODEL: process.env.FALLBACK_MODEL, PROVIDER: 'gemini' };
const q = process.argv.slice(2).join(' ') || 'как играть Ари против Зеда?';
if (!env.GEMINI_API_KEY) { console.error('Нет GEMINI_API_KEY'); process.exit(1); }
const r = await answer(env, q);
console.log(`\n❓ ${q}\n🔎 ${JSON.stringify(r.matched || {})} · ${r.model || '—'}\n\n${r.text}\n`);
