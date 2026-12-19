# ИИ-помощник pro-wildrift (сайт + Telegram @prowildriftbot)

Отвечает ТОЛЬКО по нашей базе. Живёт на https://ai.pro-wildrift.com (Cloudflare Worker `wr-ai-assistant`).

**Откуда данные:**
- Винрейты, тиры, матчапы, связки предметов, руны, заклинания, ботинки, напарники — **ящик Tencent**
  (`https://raw.githubusercontent.com/erjankg/site/data-hero-tech/`), который робот обновляет каждую ночь.
  Сервер читает его при вопросе (кэш 1 ч) — пересобирать ничего не нужно.
- Описания предметов (статы, эффект) — наша Firestore → `src/items.json` (`node build-kb.mjs` после правок в админке).
- Старые скрейпы чужих сайтов (`data-pipeline/guides`, `matchups`, `counters.json`) ИИ **не использует**.

**Команды:**
- `node build-kb.mjs` — обновить описания предметов
- `node test-retrieve.mjs` / `node test-retrieve.mjs --full "вопрос"` — проверить поиск без ИИ
- `GEMINI_API_KEY=... node ask-local.mjs "вопрос"` — спросить ИИ из терминала
- `npx wrangler deploy` — выложить

**Запрос:** `POST https://ai.pro-wildrift.com/ask {"question":"..."}` → `{text, found, matched, model}`.
Telegram: вопрос о сборке (Алмаз+) → карточка-картинка + подпись из тех же чисел (код, без ИИ, `src/media.js`); остальное → ИИ в живом тоне,
арт чемпиона или иконка, кнопки с готовыми вопросами. Карточки рисует `cards/render.mjs` (Chrome) → ветка `data-ai-cards`, каждую ночь из `ai-kb.yml`.
Проверка отправки без настоящего Telegram: `node ai-assistant/test-tg.mjs`. Посмотреть ответ как в Telegram: POST /ask с `channel: "tg"`.

Telegram: webhook `/tg` (секреты `TG_BOT_TOKEN`, `TG_SECRET`). Лимит 20 вопросов/день на человека (KV `LIMITS`).
Модель `gemini-3.8-flash`, молчит 4 с или перегружена — параллельно `gemini-3.1-flash-lite`, берём первого (`wrangler.jsonc`).

## База знаний по патчам

Откуда что берётся:
- что сейчас (чемпионы, предметы, руны) — слепки https://pro-wildrift.com/data/patches.json, только чтение;
- история до слепков, хотфиксы с буквой, карта — готовая история 150+ патчей `patches/<патч>/notes.json` из того же места (`kb/read-notes.mjs`);
- советы — `kb/sources/videos.json` (своими словами); факты карты — `data-pipeline/jungle-economy.json` (сверен с Riot, ведёт Claude данных);
- расчёты — `src/wr-calc.mjs`, копия счётчика с сайта (руками не править).

Собрать и проверить:

```
node build-kb.mjs
node kb/fetch-snapshots.mjs
node kb/read-notes.mjs
node kb/build-history.mjs
node kb/build-now.mjs
node kb/build-videos.mjs
node kb/sync-calc.mjs --check
node test-kb.mjs
```

Публикация — ветка `data-ai-kb` (робот `.github/workflows/ai-kb.yml`). Сигналы «⚑ СВЕРИТЬ» идут в чат `ADMIN_CHAT_ID` (номер даёт команда бота /id).
