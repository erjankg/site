# Восстановление v43 → рабочий проект

Источник: сборка v43 (артефакт `6f6ce8b3-…`, `index.html`, версия `1794866689-716e`) + восстановленные модули в `recovered/`.
Тулинг взят из старого проекта (Vite 5 + React 18 + TS 5.7 + Tailwind 3.4). Старые исходники перенесены в `_old-src/`
(не собираются, можно удалить).

```bash
npm install
npm run data      # пересобрать данные из ../data-pipeline (после еженедельного прогона пайплайна)
npm run build     # tsc -b + vite build — проходит без ошибок
npm run preview
```

## Что работает
- `npm run build` проходит (tsc strict + vite). В консоли браузера ошибок нет ни на одной странице (проверено Playwright,
  390×844 и 1440×900). Скриншоты: `shots/{m,d}-<route>.png`.
- Рендерятся все маршруты: `#winrate`, `#stats`, `#champions`, `#champion-<Id>[:tab]` (например `#champion-Ahri`), `#items`,
  `#item-<id>`, `#runes`, `#rune-<id>`, `#tiers`, `#patch`, `#calc`, `#map`, `#coach`, `#users`, а также `#draft`, `#drafts`,
  `#sitemap` и заглушки.
- CSS: `src/index.css` + `src/tokens.css` + `tailwind.config.js`. Это файлы из `css-boot`: пересборка по ним совпала с CSS из v43.

## Структура `src/`
`app/` (Shell, TopBar, страницы Чемпионы/Статы/Коуч/Пользователи, варианты, избранное) · `nav/` (Rail, нижний таб-бар,
лист «Ещё») · `components/` (UI, иконки, тир-листы, предметы) · `tables/` (винрейт, статы) · `champion/` (страница чемпиона
и вкладки) · `calc/` (калькулятор урона) · `coach/` (тактическая доска «Страта», взята версия из `app-1756-1765`: она
полная, в версии `app-1745-1758/coach` не было подкомпонентов) · `map/` (карта/экономика) · `pages/` · `sitemap/` ·
`data/` · `lib/` · `hooks/` · `icons/`.
Импорты сопоставлены по минифицированным именам из INDEX.md. Иконки lucide заменены на настоящие по `lucide-used.txt`
(например, `Ci` = Pause, `Fp` = RotateCcw, `I2` = ArrowLeftRight, `Uu` = ArrowLeft). Где у агентов было угадано другое
имя, локальное имя оставлено как алиас (`import { RotateCcw as Undo2 }`).

## Данные: генерируются из data-pipeline (`scripts/build-data.mjs` → `src/data/generated/*.json`)
| В v43 | Файл | Откуда |
|---|---|---|
| `p3/_g`, `u3/m3`, `g3/A3` (тир-статы: текущие, прошлые, история) | `tier-stats.json` | `wr-stats.json` + `wr-stats/ГГГГММДД.json` |
| `f3/b3` (базовые статы) | `base-stats.json` | `base-stats.json` |
| `xx/Sx/wl` (калькулятор) | `calc-champions.json` | логика `build-calc-data.mjs` (`parse-abilities.mjs`) |
| `fc` (данные чемпиона: lean/abilities/qual/tags/counters/guide) | `champion-details.json` | `champion-abilities.json`, `champion-qualities.json`, `champion-tags.json`, `counters.json`, `guides/*.json`, `src/data/raw/catalog.json` (RU-имена) |
| `Bg` (иконки умений) | `ability-icons.json` | `abilities.json` (Tencent SkillIcons URL) |

Формы проверены по записям из бандла: Aatrox/Ahri/Akali в калькуляторе (строка 1652), Aatrox в `fc` (1458),
текущие строки и `u3` (1401). Совпадают поле в поле. `u3["10027|apex|Jungle"] = ["B",58.2,3.6,18.7]` совпадает до числа
(снимок 20260726 есть в пайплайне).
Скрипт исправляет старую карту линий (Baron↔Mid, Jungle↔Dragon), как это делает `wr-stats/backfill.mjs`. Живой
`data-pipeline/wr-stats.json` (20260822) собран **старой картой**: в нём Амуму стоит как «Dragon». Это стоит починить
в самом пайплайне.

## Отличия от v43
- **Данные свежее и старее одновременно.** В v43 стоял снимок **20261019**, а в репозитории пайплайна последний снимок
  **20260822**. Поэтому WR/тиры/даты другие: «данные 22.08.2026», история `[20260609, 20260726, 20260822]`. Базовые статы
  тоже местами отличаются (например, Aatrox `ar_g` 4.5 против 5 в v43), как и гайды (патч 7.3g против 7.3b) и теги
  (у Aatrox в v43 был тег «страх»). Как только пайплайн догонит, `npm run data` подтянет свежее.
- `descEn` (EN-описание умения) пустой: в пайплайне нет `abilities-en.json`. Абзац описания на вкладке «Умения» не
  показывается. Если `abilities-en.json` появится, EN-названия калькулятор возьмёт из него сам. Описания для `fc` скрипт
  сейчас оттуда не читает: это надо будет добавить в `build-data.mjs`.
- Компоненты умений в `fc`: оставлены поля `kind, base, dmgType, adRatio, bonusAdRatio, apRatio, flags`, как в бандле
  (у Aatrox P в v43 нет `targetMaxHpPct`).
- Матчапы гайда: только ранг `diamond_plus`. Id оппонента: буквенное совпадение с ключом ростера, иначе slug.
  Так же в v43: `"wukong"`, `"nunu-and-willump"`.
- **Сплэши (`Zl`)**: в v43 был зашит base64 только для части чемпионов, точный список ключей не восстановлен. Сейчас
  карта URL Data Dragon (`…/splash/<Key>_0.jpg`) есть для всех чемпионов ростера. На странице чемпиона без своего арта в v43
  мог стоять Thresh, а здесь будет его собственный сплэш.
- **Портреты (`Rg`)**: в v43 был base64 для всех. Здесь `CHAMPION_ICON_OVERRIDES = {}`, и цепочка такая: URL Data Dragon
  14.24.1 из ростера → communitydragon → `./champions/Norra.png` → инициалы. У новых чемпионов (Mel, Yunara и т. п.) на
  ddragon 14.24.1 картинки нет, они уходят в communitydragon.
- `index.html`: title «Оболочка PRO-WILDRIFT», как в v43. Google Fonts (Manrope/Onest) подключены, как в старом проекте.
- В CSS v43 есть ~150 утилит, которых нет в нашей сборке (`.right-0`, `.w-12`, `.animate-spin`…). Почти все появляются,
  если добавить в Tailwind content старые исходники (`_old-src`): в репозитории v43, видимо, лежали неиспользуемые файлы
  дизайн-системы. На вид это не влияет, потому что восстановленные компоненты эти классы не используют.

## Картинки (вместо base64)
| Что | Источник сейчас |
|---|---|
| Предметы, руны (`P4`) | `https://www.wildriftfire.com/images/{items,runes}/<slug>.png`, тот же CDN, что у старого сайта (`items/`, `runes/`). Aftershock в v43 был `.webp`, здесь `.png`, как на старом сайте |
| Умения (`Bg`) | `game.gtimg.cn/.../SkillIcons/…` из `abilities.json` |
| Роли (`R4`) | `../image/role_*.webp` → `public/icons/roles/<role>.webp` |
| Ранги (`B4`) | `../web.p/*.webp` → `public/icons/ranks/` (Diamond, Master, Challenger, Sovereign, Grandmaster) |
| Чемпионы, сплэши | Data Dragon (см. выше) |
| **Заклинания (Flash, Ignite…)** | **НЕТ источника** (на старом сайте их нет). Путь `/icons/spells/<slug>.png` оставлен, файлов нет, поэтому `GameIcon` показывает инициалы. Нужно положить 14 иконок в `public/icons/spells/` |

В этой песочнице внешние хосты закрыты, поэтому на скриншотах вместо внешних картинок инициалы. Слева вверху на
мобильных скриншотах виден значок битой картинки: это недогрузившийся сплэш фона.

## Открытые вопросы
1. Какие сплэши были в `Zl`: оставить полную карту или ограничить список?
2. Пайплайн: починить карту линий в `fetch-wr-stats.mjs` (живой файл собран старой картой) и вернуть `abilities-en.json`.
3. Иконки заклинаний: откуда брать?
4. `_old-src/` и `recovered/`: удалить после проверки или оставить как архив?
5. Портреты новых чемпионов: стоит ли поднять ddragon-версию в ростере? Сейчас там 14.24.1, оставлено дословно.

## Навигация ПК: Дизайн-полоса (улучшения Claude №1–4)
Только ≥600px (телефон не затронут, проверено diff скриншотов 390×844 для `#winrate`, `#champion-Ahri`). Реестр: `src/lib/mine.ts`
(номер, что, где, как откатить). Зелёные значки `.wr-mine[data-mine=N]` скрываются тумблером «Значки Claude» в полосе.
- **Дизайн-полоса** (`src/app/lab.tsx`) сверху страницы, сворачивается («Свернуть настройки»). Видна при `?lab` в хэше
  (`#winrate?lab`) или пока `localStorage["wr-lab"] !== "0"` (по умолчанию включена). Выключить: `localStorage["wr-lab"]="0"`.
  Настройки в localStorage: `wr-lab-nav` (top|rail|two), `wr-lab-tabs` (underline|segments), `wr-lab-width` (1200|1440|full),
  `wr-lab-mine`, `wr-lab-rail`, `wr-lab-min`. Shell ставит их атрибутами на `<html>` (`data-wr-nav/tabs/width/mine/rail`).
- **Навигация** (№1): `top` — `src/nav/TopNav.tsx` (логотип, 6 ссылок, «Ещё ▾» = стеклянный поповер, поиск из `TopBar` через
  `useSiteSearch`, Ctrl K и `/`); `two` — то же + вторая строка «Инструменты»; `rail` — `src/nav/RailLabeled.tsx` (240px,
  сворачивается до 76px) + прежняя `TopBar`. `--sticky-top`: top 64px, two 108px, rail 76px (как раньше).
- **Вкладки** (№2): атрибут `data-tabs-var` (`TabBar`, вкладки чемпиона, `SegmentedControl tabs` — режим тир-листов); стиль в `src/lab.css`.
- **Ширина** (№3): `data-shell` на обёртке Shell + `--wr-cw` (1200/1440/без лимита). Стили лаба: `src/lab.css`.
- Скриншоты: `shots/nav/<variant>_<route>_<width>.png` (1280/1440/1920). Откат всего: удалить `TopNav.tsx`, `RailLabeled.tsx`,
  `lab.tsx`, `MineBadge.tsx`, `lab.css`, `lib/mine.ts` и правки в Shell/TabBar/SegmentedControl/ChampionPage/TierListsPage/TopBar.
- Винрейт|Статы как вкладок на ПК нет (это разделы навигации; на телефоне — сдвоенная кнопка нижнего бара), отдельных вкладок не добавлялось.

## Сборка-артефакт с локальными картинками (VITE_LOCAL_IMG=1)
Артефакт грузит только свои файлы по относительному URL, внешние картинки заблокированы. Боевой сайт по-прежнему берёт удалённые URL.
- `node scripts/fetch-images.mjs` → `public-img/img/*` (webp ≤96px, ~395 файлов) + `public-img/manifest.json {remoteUrl: "img/<file>"}`.
  Чемпионы: ddragon 14.24.1 → communitydragon → Tencent `avatar` (Norra); в манифесте оба URL чемпиона ведут на один файл. Предметы/руны: wildriftfire.
  Заклинания: `wildriftfire.com/images/summoners/<slug>.png`; нет у них clarity/dash/mark/hexflash → фолбэки (ddragon SummonerMana / SummonerSnowball×2 / flash).
  Постер Thresh: Tencent `Posters/Thresh_0.jpg` (heroId 10130, 1024×568, WR). Умения и сплэши чемпионов не качаются (инициалы/фолбэк).
  ~30 новых предметов/рун отдают 404 и на wildriftfire (в приложении там тоже инициалы); список печатает скрипт.
- `src/lib/resolveImg.ts`: `resolveImg(url)`; манифест приходит через виртуальный модуль `virtual:img-manifest` (vite.config.ts) — пустой, если нет VITE_LOCAL_IMG=1, поэтому в обычную сборку не попадает. Нет в манифесте → `data:,` (onError → инициалы).
  Применено в ChampionIcon, GameIcon, AbilityIcon, AbilitiesTab, BoardToken, BackgroundArt.
- Фон по умолчанию: `SPLASH_ART.Thresh` = постер Thresh (Tencent), `src/styles/splash-thresh.jpg` = та же картинка как запасная (раньше там было PC-арт).
- Сборка: `VITE_LOCAL_IMG=1 npx vite build --mode single --outDir dist-single && cp -r public-img/img dist-single/img`, затем `<title>PRO-WILDRIFT: сайт</title>` + `meta claude:search`.
  `dist-single/PUBLISH_FILES.json` — список для publish_files. Проверка: `shots/img/` (по http из подпапки; по file:// иконки ролей через CSS-mask блокируются CORS — это особенность file://).
