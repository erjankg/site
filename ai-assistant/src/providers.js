// Провайдеры ИИ. Сменить провайдера = поменять PROVIDER в wrangler.jsonc.
// Сейчас один — Gemini (бесплатный тариф). Новый провайдер = ещё одна функция с той же формой.

async function geminiCall(env, model, system, prompt, timeoutMs) {
  const generationConfig = { maxOutputTokens: 4096, temperature: 0.3 };
  // у моделей 3.x «обдумывание» съедает лимит ответа — держим его коротким
  if (!/lite/.test(model)) generationConfig.thinkingConfig = { thinkingLevel: 'low' };
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'x-goog-api-key': env.GEMINI_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig,
    }),
    // перегруженная модель иногда не отвечает вовсе — не держим юзера дольше таймаута
    signal: timeoutMs ? AbortSignal.timeout(timeoutMs) : undefined,
  });
  const j = await res.json();
  if (!res.ok) {
    const err = new Error(j.error?.message || `Gemini HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  const text = (j.candidates?.[0]?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('').trim();
  return { text, model, finish: j.candidates?.[0]?.finishReason };
}

export const providers = {
  // основная модель; упёрлись в лимит (429) или сбой — отвечает запасная
  async gemini({ env, system, prompt }) {
    const main = env.MODEL || 'gemini-3.8-flash';
    const backup = env.FALLBACK_MODEL || 'gemini-3.1-flash-lite';
    try {
      return await geminiCall(env, main, system, prompt, Number(env.MAIN_TIMEOUT_MS || 15000));
    } catch (e) {
      const retry = [429, 500, 503].includes(e.status) || e.name === 'TimeoutError' || e.name === 'AbortError';
      console.log(`основная модель ${main} не ответила: ${e.name} ${e.status || ''} ${String(e.message).slice(0, 200)}`);
      if (!backup || backup === main || !retry) throw e;
      return geminiCall(env, backup, system, prompt, 25000);
    }
  },
};
