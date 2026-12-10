# app-1745-1758 — восстановленные модули

Источник: index.html v43, «строки» 1745–1762 (диапазон 1745–1758 + дочитан до конца модуля `yS`, который заканчивается в 1762).
Начало: первая чистая граница в 1745 — `const z5=fc,M9=...` (перед ней хвост портала чужого компонента — не наш).
Конец: после `yS` идёт `function vS()` (SVG `<defs>` с маркерами стрелок `ah-<color>`) — это уже следующий диапазон.

## calculator/ — «Калькулятор урона» (маршрут `calc`)
| Файл | Что | min |
|---|---|---|
| buildPresets.ts | GUIDES, ITEM_ID_BY_EN, `recommendedBuild` (финальная сборка из гайда → 7 слотов), SLOT_LABELS | z5, M9, Hd, Uo |
| BuildEditor.tsx | 3 пресета, редактируемое имя (≤28), 7 слотов, «Стоимость», «Рекомендуемое» | zm |
| runePresets.ts | KEYSTONES, treeRunes, treeRows (3 ряда «по порядку», демо), `recommendedRunes` (по гайду; дефолт Domination) | X5, jd, U5, Xm |
| RunePicker.tsx | выбор ключевой/основной/доп. ветки + плашка описания | Um |
| calcData.ts | CALC (Ld), CALC_BY_ID, CALC_IDS, подписи/цвета типов урона, ABILITY_LABEL, KEYSTONE_KEY_BY_EN, CALC_ITEM_BY_IMG, `fmt` | T9, Oa, J5, I9, Qi, C9, D9, zd, N9, G9, L9, to, re |
| DamageCalculator.tsx | страница: вкладки, «Кто бьёт», «По кому», модалка рун, пикер | H9 |
| TargetStat.tsx | плитка статов цели | m0 |
| TargetItemSlot.tsx | слот предмета цели с «Убрать» | j9 |
| ShortStats.tsx | короткая таблица 12 статов | z9 |
| ComboPanel.tsx | вкладка «Урон»: Комбо + «По умениям» (Крит, АА ×1–4, разбор частей) | X9 |
| StatTile.tsx | плитка показателя | St |
| AbilityIcon.tsx | иконка умения с фолбэком | U9 |
| AutoAttacksPanel.tsx | вкладка «Авто-атаки» | J9 |
| dpsSummary.ts | burst / perSec / aa DPS; бонусы сборки | Xd, Q9 |
| BuildCompare.tsx | вкладка «Сравнение» | V9 |
| ArenaDuel.tsx | вкладка «Арена» 1 на 1 | O9 |
| SoonTab.tsx | заглушка «Предметы» | W9 |
| CalcPicker.tsx | модалка выбора чемпиона/предмета/ботинок (первые 30) | F9 |

## nav/ — нижняя мобильная навигация
| Файл | Что | min |
|---|---|---|
| navConfig.ts | NAV_LEFT/NAV_TABLES/NAV_RIGHT, NAV_BAR_ROUTES, MORE_GROUPS, MORE_FOOTER; две функции-остатка лаба | Q5, Ud, V5, Y9, K9, q9, _9, $9 |
| MoreSheet.tsx | содержимое листа «Ещё» | Z9 |
| MobileTabBar.tsx | таб-бар; событие `wr-more-open`, Esc закрывает | eS |

## coach/ — «Коуч карта» (тактическая доска / страта, маршрут `coach`)
| Файл | Что | min |
|---|---|---|
| pathfinding.ts | растр 200×200, маска стен (раздута на 1), A* 8-соседей (≤6e4 итераций), сглаживание по видимости | te, zt, h0, Jm, O5, Vi, aS, Qm, Vm, nS, tS |
| routeTiming.ts | MAP_UNITS=12000, скорость чемпа (дефолт 345), время кэмпов, computeRoute, positionAt, mmss | W5, rS, sS, oS, iS, F5, lS, dS, pS, oi |
| RouteLines.tsx | SVG-слой маршрутов | cS |
| RoutePanel.tsx | панель «Маршрут» | uS |
| strataConfig.ts | цвета, ROLES, ROLE_LETTER, TOOLS (9 инструментов, горячие клавиши), стартовая расстановка, newBoard, ключ LS, shortId, clampPt | Wn, g0, mS, hS, Jo, A0, gS, ds, Om, AS, Wm, Fm, Qo, ps |
| boardShare.ts | encode/decode доски для ссылки (deflate-raw → "z…", фолбэк "j…") | fS, bS, Ym, wS |
| useBoardHistory.ts | undo/redo (хранит 81 прошлое состояние) | kS |
| StrataBoard.tsx | доска целиком | yS |

Ключи localStorage: `wr-strata-v1`, `wr-strata-layout`. Хэш: `#coach?b=<код>`. Событие: `wr-more-open`.
Тайминги: долгое нажатие 480 мс, переход фазы 1300 мс + пауза 450 мс, vibrate 15, revokeObjectURL через 2000 мс.

## Внешние зависимости (определены вне диапазона; пути импорта условные)
- Общие: `b` (React), `r` (jsx-runtime), `ra` (ReactDOM), `E` (cn), `Z` Button, `q` Card, `Xe` Segmented, `Gi` RangeSlider, `Jt` SearchField, `ya` toast (sonner-подобный: `ya()`, `.success`, `.error`, опция `action`).
- Калькулятор: `fc` гайды, `va` список предметов, `Mn` предметы по id, `Pc` цена предмета, `on` руны, `at` ветки рун, `Bd` руны по id, `wl` данные винрейта/чемпов (`champs`, `wrDate`), `Ld` данные калькулятора (ITEMS/BOOTS/KEYSTONES/DUMMY), `ma` список чемпов, `Se` мета чемпов (ru/search), `ca` нормализация поиска; формулы `Xi` sumItemStats, `kl` computeStats, `na` statAtLevel, `y5` rankAtLevel, `v5` abilityUnlocked, `k5` cdWithHaste, `Td` abilityDamage, `Id` autoAttackHit, `x5` autoAttackAvg; компоненты `wa` PageHeader, `b9` PageTabs, `eo` LevelSlider, `Cd` FullStats, `Ie` ChampIcon, `be` GameIcon, `E9` ItemShopModal; `Bg` карта URL иконок умений.
- Коуч карта: `ze` геометрия карты (walls/playable/camps/structures), `jt` цвета команд, `Nd` названия кэмпов, `Ia` точки→строка, `Hr` округление, `Dd` упрощение пути, `dt` список ролей {key,label}, `I5` хук «тач/мобилка», `C5` MapCanvas (ref: svg, toClient), `qm` ShapeView, `xS` TokenView, `SS` TextEntry, `Zm` пикер чемпа для фишки, `PS` ростер фишек, `vS` MarkerDefs (сразу после диапазона).
- Иконки (минифицированные, lucide-подобные): Fg, I2, Dt, In, qs, Ka, Ug, qg, L2, yt, Wp, Vg, Yg, Jp, Jg, Up, Yp, Og, Ni, pl, Kg, cd, z2, Wg, Ci, Di, Fp, Xg, Op, ud, X2, rw, q2, Z2, lw, Qp, dw, H2, Fu, Qu, zg, Vu, Y2, Ju, ew, J2. Имена в импортах даны по смыслу — точные lucide-имена надо сверить по их определениям.

## Неясно / заметки
- В этом диапазоне НЕТ: страницы чемпиона (tabs, Metric, RunesSpells, RanksPanel), тир-листов (MetaTier, MyTier, useChampDrag), таблиц винрейта/статов — они в других диапазонах. `LevelSlider` (eo) и `FullStats` (Cd) здесь только используются.
- `_9`/`$9` возвращают `["rich"]`/`["compact"]` и в диапазоне не вызываются — похоже на остатки вариантов из лаба.
- `hS` (буквы ролей) объявлен здесь, используется, видимо, в `xS` (TokenView).
- В `DamageCalculator` пикер для `kind:"boots"` в коде не открывается (есть только champ/tchamp/item) — ветка boots в `F9`/`j9` не используется.
- Долгое нажатие в `onDown` добавляет `Y` в выделение, хотя он уже там — так в сборке, перенесено как есть.
- Типы (`any`) подставлены там, где структура данных задаётся вне диапазона.
