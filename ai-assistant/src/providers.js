// Провайдеры ИИ. Сменить провайдера = поменять PROVIDER в wrangler.jsonc.
// Сейчас один — Gemini (бесплатный тариф). Новый провайдер = ещё одна функция с той же формой.

async function geminiCall(env, model, system, prompt, timeoutMs) {
  const generationConfig = { maxOutputTokens: 4096, temperature: 0.3 };
  // у моделей 3.x «обдумывание» съедает лимит ответа — держим его коротким
  // minimal умеют не все: 3.8-flash на него отвечает ошибкой
  if (!/lite/.test(model)) generationConfig.thinkingConfig = { thinkingLevel: /-3\.6-/.test(model) ? 'minimal' : 'low' };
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

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export const providers = {
  // Основная модель на бесплатном тарифе часто молчит. Поэтому: не ответила за HEDGE_MS (или упала) →
  // параллельно спрашиваем запасную и берём того, кто ответит первым. Игрок не ждёт полный таймаут.
  async gemini({ env, system, prompt }) {
    const main = env.MODEL || 'gemini-3.8-flash';
    const backup = env.FALLBACK_MODEL || 'gemini-3.1-flash-lite';
    const call = async (model, ms) => {
      const r = await geminiCall(env, model, system, prompt, ms);
      if (!r.text) throw new Error(`${model}: пустой ответ (${r.finish})`);
      return r;
    };
    const first = call(main, Number(env.MAIN_TIMEOUT_MS || 15000));
    const failed = first.then(() => false, (e) => { console.log(`основная модель ${main} не ответила: ${e.name} ${e.status || ''} ${String(e.message).slice(0, 200)}`); return true; });
    if (!backup || backup === main) return first;
    const early = await Promise.race([first.catch(() => null), wait(Number(env.HEDGE_MS || 4000)).then(() => null)]);
    if (early) return early;
    try {
      return await Promise.any([first, call(backup, 25000)]);
    } catch (e) {
      await failed;
      throw e.errors?.at(-1) || e; // ошибка запасной: по ней worker отличает перегрузку (429)
    }
  },
};
