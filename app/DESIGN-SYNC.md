# DESIGN-SYNC — что изменилось на живом сайте (читать Claude Design ПЕРЕД работой)

Живой сайт = ветка `new-site` репозитория `erjankg/site`, папка `app/`. Его правят Claude Code (данные, сервер,
выкладка) и Claude Design (вид). Этот файл — общий журнал, чтобы макет не отставал от сайта и не затирал чужие правки.

## Правила
1. **Design перед началом работы**: взять свежую `new-site` (или прочитать этот файл) и работать поверх неё,
   а не поверх своей старой копии.
2. **Design, отдавая новую версию**: перечислить, какие файлы менял. Claude Code вливает её поверх живой
   `new-site` и сверяется с этим журналом, чтобы не потерять правки ниже.
3. **Claude Code после каждой правки**: дописывает сюда строку (дата · что · файлы · видно ли на экране).
4. Вид сайта (цвета, кнопки, раскладка) меняется только с «да» Эржана — см. CLAUDE.md, правило №1.

## Журнал (новое сверху)

| дата | что изменилось | файлы | на экране |
|---|---|---|---|
| 2026-12-19 | Фон один у всех — живой Гекарим; выбора фона в «Настройках» нет, остальные фоны удалены (заменяет запись про 12 фонов). Своя версия для ПК, телефона и планшета | `src/data/bgVideos.ts`, `src/app/BackgroundArt.tsx`, `src/app/SettingsPage.tsx`, `src/app/variants.ts`, `src/data/splashArt.ts`, `public/bg/rec6-*` | да |
| 2026-12-19 | Страница чемпиона → «Обзор» → блок «Умения»: вместо заглушки — 5 строк (буква P/Q/W/E/R, название, описание ru/en). Иконки Tencent битые → буква | `src/live/HeroPage.tsx` (Abilities, SkillIcon), `src/live/spellTexts.ts` | да, выложено 2026-12-19 |
| 2026-12-19 | Предметы и руны из живых данных Tencent: цены, статы, описания ru/en, блок «Сборка» (из чего собирается / во что входит), руны по реальным рядам | `scripts/gen-catalog.mjs`, `src/data/catalog.ts`, `src/data/runeTrees.ts`, `src/lib/icons.ts`, `src/components/DescText.tsx`, `src/components/StatText.tsx`, `src/pages/ItemPage.tsx`, `RunePage.tsx`, `RunesPage.tsx`, `ItemsPage.tsx`, `src/components/compare/CompareHost.tsx`, `src/components/items/ItemTooltip.tsx`, `src/calc/RunePicker.tsx`, `src/calc/runePresets.ts` | да |
| 2026-12-19 | Фоны: 12 живых видео-фонов в высоком качестве, отдельная вертикальная версия для телефона, кнопка «Посмотреть фон» | `src/app/…` настройки фона, `public/` видео | да |
| 2026-12-19 | Телефон: в «Ещё» добавлен ряд «Сайт» → Настройки | nav | да |
| 2026-12-19 | Скрыты сырые разделы (Сравнение, Золото, Карта, Коуч карта) — видны с `?edit=1` | `src/nav/hidden.ts` | да |

## Данные (откуда сайт берёт цифры)
- `/data/patches/<патч>/texts.json` — описания предметов, рун и умений на ru/en (обновляются каждую ночь).
- `/data/patches/<патч>/items.json`, `runes.json`, `champions.json`, `stats.json`; `/data/index.json`, `ratings.json`, `builds.json`.
- Каталог предметов/рун пересобирается при выкладке: `node scripts/gen-catalog.mjs`.
