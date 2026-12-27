# 🤖 Сбор данных Wild Rift (data-pipeline)

Роботы сами тянут свежие данные — руками ничего копировать не нужно.
**Источники — только официальные: Tencent (сервер WR в Китае) и Riot.** Чужие трекеры не используем:
их данные отстают на месяцы, а падение такого сайта однажды (24–26.12.2026) остановило весь робот.

## Что внутри

| Файл | Что делает | Источник |
|------|-----------|----------|
| `fetch-wr-stats.mjs` | WR / пик / бан / тир всех чемпионов | Tencent (`mlol.qt.qq.com`) |
| `fetch-hero-tech.mjs` | Полная стата для сайта: по линиям и рангам — матчапы, дуэты, сборки, ботинки, руны, заклинания | Tencent |
| `publish-hero-tech.mjs` | Кладёт её в ветку-ящик `data-hero-tech` (одним снимком) | — |
| `build-tencent-map.mjs`, `build-i18n-names.mjs` | Соответствие id Tencent ↔ наши, названия на 5 языках | Tencent, Riot Data Dragon |
| `fetch-base-stats.mjs` | Базовые статы: AD/HP/мана/броня/MR (+рост), скорость, дальность, роли | Tencent + Riot Data Dragon |
| `fetch-abilities.mjs`, `parse-abilities.mjs` | Умения чемпионов с формулами | Tencent |
| `build-champion-tags.mjs` | Теги механик (уклонение от автоатак, %HP-урон, антихил…) — читает сайт и ИИ драфтера | локально, из умений |
| `fetch-champion-qualities.mjs` | Оси «живучесть / урон» — нужны тегу «фронтлайн» | ry2x (открытые данные; заменить на Riot) |
| `build-patch-snapshot.mjs`, `publish-patches.mjs` | Слепок патча → ветка `data-patches` (история не стирается) | Tencent |
| `patch-notes-archive.mjs` | Патч-ноты Riot по каждому патчу | wildrift.leagueoflegends.com |
| `build-history.mjs` | Цифры всех патчей с 7.0 (сравнение «до/после») | локально, из патч-нотов |
| `check-patch.mjs` | Сторож: вышел новый патч → тайминги карты помечаются «сверить» | наш `patches.json` |

## Автообновление

- `.github/workflows/update-data.yml` — **каждый день** (03:23 UTC): вся стата Tencent, слепок патча, теги.
- `.github/workflows/patch-watch.yml` — **каждый час**: новые патч-ноты Riot → ветка `data-patches`.

Оба работают на серверах GitHub бесплатно. Обновить вручную — кнопка **Run workflow** на GitHub.

## Как запустить вручную

```bash
node data-pipeline/fetch-wr-stats.mjs       # винрейты всех чемпионов
node data-pipeline/fetch-base-stats.mjs     # базовые статы
node data-pipeline/fetch-hero-tech.mjs      # полная стата для сайта (~3 минуты)
node data-pipeline/build-champion-tags.mjs  # теги механик (локально, мгновенно)
```

## Важно

- Имена чемпионов в `wr-stats.json` — на русском (словарь `RU` в `fetch-wr-stats.mjs`, дополнять при выходе новых).
- Даты у данных Tencent — в `index.json → sourceDates` ящика `data-hero-tech`.
