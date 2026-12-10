# data-914-956 — index.html строки ~912–956 (+ ключи P4 из 488–~658)

## Файлы
| Файл | Что | Мин. имена |
|---|---|---|
| `src/data/raw/patch-7.3.json` | Лог патчей 7.3–7.3f, переписан полностью. Форма как у `L4` в сборке: `{patch, range, fetched, champions[85], items[88], runes[8], system[18], notes[11]}` | E4, M4, T4, I4, C4, D4, N4, G4 |
| `src/data/patch73.ts` | Типы (`PatchChange`, `SystemChange`, `PatchLog`) + импорт JSON | L4, il, Ca |
| `src/lib/patchLookup.ts` | Нормализация имени, индексы по чемпам/предметам/рунам, алиасы id, `getPatchChange`, подписи типов | Eg, jp, H4, j4, z4, X4, zp, Ks |
| `src/lib/utils.ts` | `cn` = twMerge(clsx), флаг `?debug` и `window.__renders` | E, b2, w2, k2 (Mg/Tg = clsx, U4…f2/$4 = tailwind-merge — библиотеки, не переписаны) |
| `src/components/PatchBadge.tsx` | Круглый бейдж типа изменения (N / стрелки / цикл) | y2, Ir |
| `src/data/raw/icon-paths.json` | Имя → путь иконки, переписано полностью: items (213), runes (55; Aftershock = .webp), spells (14) | v2, x2, S2 (P2/ti) |
| `src/lib/icons.ts` | Поиск иконки: точное имя → lowercase → подмена на data-URI из P4 | P2, ti, R2, B2 |
| `src/data/inlineIcons.ts` | Заглушка DATA для P4 (base64, строки 488–~658) | P4 |
| `src/data/rankEmblems.ts` | Заглушка DATA эмблем рангов, ключи: diamond_plus, master_plus, challenger, apex, grandmaster | B4 |
| `src/components/GameIcon.tsx` | Иконка предмета/руны/спела + бейдж патча + фолбэк-инициалы | be |
| `icon-keys.txt` | Ключи P4 (`/icons/...`), 282 шт. | P4 |

## Внешние зависимости (определены вне диапазона)
- `r` (react/jsx-runtime), `b` (React: memo, useState).
- `Bg` — карта base64-иконок умений (`Champion_q/w/e/r/passive`): в диапазоне только её хвост (ключи Gnar_passive, XinZhao_w, Ambessa_passive, Brand_e, Talon_r, Pyke_q, Nautilus_w — последний). Начало раньше, в районе ~658–911 (на 670 видно Mel_w, Khazix_e, Nilah_e).
- Tailwind-токены темы: `rounded-pill`, `border-line`, `bg-surface-3`, `text-txt-2`, `font-display`.

## Примечания и неясности
- Требовалось `{"changes":[...],"system":[...]}`, но JSON оставлен в исходной форме `L4` (champions/items/runes/system/notes + patch/range/fetched): по ней работают `il.champions`, `il.items`, `il.runes`. Если нужно `changes` — это champions+items+runes подряд.
- Строки в JSON переписаны дословно; длинные URL источников собраны из общего префикса `https://wildrift.leagueoflegends.com/en-us/news/game-updates/wild-rift-patch-notes-` + `7-3[a-f]`.
- Описание Diadem of Songs в сборке разорвано на границе чанка («0.8% м» + «акс. маны/с») — склеено в «0.8% макс. маны/с».
- Пути в icon-paths.json сгенерированы правилом slug (нижний регистр, без `'` и `:`, пробелы → `-`); каждый ключ сверен с прочитанной сборкой глазами, все соответствуют правилу; единственное исключение по расширению — `Aftershock` (.webp).
- icon-keys.txt: порядок/набор P4 проверен выборочно (488: abyssal-mask первым; 600: statikk-shiv, steraks-gage; 635: runes/fleet-footwork, font-of-life; 652: spells/chilling-smite). Остальные выведены из v2/x2/S2, а не прочитаны по одному. Где точно заканчивается P4 (~653–669), не уточнялось.
- В `be` хуки (`useState`) вызываются после раннего return (ветка с бейджем) — так в сборке, оставлено как есть.
- Тип `k2` (`__renders`) — пустой объект, что в нём хранится, определяется где-то ещё.
