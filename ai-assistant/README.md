# ИИ-помощник pro-wildrift (сайт + Telegram @prowildriftbot)

Отвечает ТОЛЬКО по нашей базе. Живёт на https://ai.pro-wildrift.com (Cloudflare Worker `wr-ai-assistant`).

**Откуда данные:**
- Винрейты, тиры, матчапы, связки предметов, руны, заклинания, ботинки, напарники — **ящик Tencent**
  (`https://cdn.jsdelivr.net/gh/erjankg/site@data-hero-tech/`), который робот обновляет каждую ночь.
  Сервер читает его при вопросе (кэш 1 ч) — пересобирать ничего не нужно.
- Описания предметов (статы, эффект) — наша Firestore → `src/items.json` (`node build-kb.mjs` после правок в админке).
- Старые скрейпы чужих сайтов (`data-pipeline/guides`, `matchups`, `counters.json`) ИИ **не использует**.

**Команды:**
- `node build-kb.mjs` — обновить описания предметов
- `node test-retrieve.mjs` / `node test-retrieve.mjs --full "вопрос"` — проверить поиск без ИИ
- `GEMINI_API_KEY=... node ask-local.mjs "вопрос"` — спросить ИИ из терминала
- `npx wrangler deploy` — выложить

**Запрос:** `POST https://ai.pro-wildrift.com/ask {"question":"..."}` → `{text, found, matched, model}`.
Telegram: webhook `/tg` (секреты `TG_BOT_TOKEN`, `TG_SECRET`). Лимит 20 вопросов/день на человека (KV `LIMITS`).
Модель `gemini-3.8-flash`, при перегрузе/8 с без ответа — `gemini-3.1-flash-lite` (`wrangler.jsonc`).
