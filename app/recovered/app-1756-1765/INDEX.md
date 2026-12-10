# app-1756-1765 — тактическая доска «Страта» (coach)

Диапазон бандла: с `const te=200` (хвост строки ~1754, сразу после мобильного таб-бара) до `const Y5=` (строка ~1762, mock users — уже восстановлено в app-1758-1770).
Весь модуль доски целиком. Папка app-1745-1758/coach на момент работы была пустой — пересечений с соседом нет (но если сосед потом положит туда pathfinding, это дубль navGrid.ts/routeSim.ts).

## Файлы

| Файл | Что | Мин. имена |
|---|---|---|
| navGrid.ts | Сетка проходимости 200×200 (стены + `playable`, раздутие на 1 клетку), A* 8-направлений без срезания углов, сглаживание по прямой видимости | te, zt, h0, Jm, O5, Vi, aS, Qm, Vm, nS, tS |
| routeSim.ts | Скорость чемпа (база из wl.champs[].ms, дефолт 345, + ботинки, × бонус%), карта = 12000 ед., время зачистки кэмпов, расчёт маршрута, позиция во времени, формат m:ss | W5, rS, sS, oS, iS, F5, lS, dS, pS, oi |
| RouteOverlay.tsx | SVG-слой маршрутов (пунктир цвета команды, метки прибытия «m:ss +Nс») | cS |
| RoutePanel.tsx | Карточка «Маршрут»: Пуск всех/Стоп, сброс, скорость ×1/2/5/10, ботинки Без/+25/+45/+60, бонус %, список точек с ожиданием ±2с | uS |
| boardConfig.ts | Типы Board/Phase/Shape/Token, цвета рисования, 9 инструментов (горячие клавиши V R M A P Z W T E), дефолтная расстановка 10 фишек (b1..b5, r1..r5), ключ LS, uid, clamp | Wn, g0, mS, hS, Jo, A0, gS, ds, Om, AS, Wm, Fm, Qo, ps |
| shareCodec.ts | Доска ↔ строка для ссылки: `z`+base64url(deflate-raw) или `j`+base64url(JSON) | fS, bS, Ym, wS |
| useBoardHistory.ts | undo/redo (до 80 шагов) | kS |
| BoardDefs.tsx | SVG defs: маркер-стрелка `ah-<color>`, штриховка `hatch-<color>`, `tok-clip` | vS |
| ShapeView.tsx | Рисунки: вард (радиус 7), текст, зона (штриховка), стрелка/путь (+ сглаживание Km) | Km, qm |
| BoardToken.tsx | Фишка игрока (иконка чемпа или буква роли Т/Л/М/А/С) | xS |
| BoardTextInput.tsx | Плавающее поле ввода текста на карте (max 60) | SS |
| RosterPanel.tsx | Карточка «Составы» (5 ролей × синие/красные, выбрать чемпа, скрыть фишку) | PS |
| ChampPickerModal.tsx | Модалка выбора чемпиона (роль по умолчанию, поиск, max 30, занятые disabled) | Zm |
| TacticsBoard.tsx | Главный компонент доски (экспорт `TacticsBoard`, как импортирует app-1758-1770/CoachLobby.tsx) | yS |

## localStorage / URL
- `wr-strata-v1` — вся доска (JSON Board), пишется на каждый commit.
- `wr-strata-layout` — `"top" | "bottom"` (панель инструментов сверху/снизу на мобиле).
- Ссылка: `${origin}${pathname}#coach?b=<code>`; при загрузке ищется `[?&]b=` в hash → тост «Открыта доска из ссылки».
- PNG-экспорт: 1600×1600, подпись «pro-wildrift.com · страта[ · title]», файл `strata-<N>.png`.

## Тайминги
- Долгое нажатие для мультивыбора 480 мс (+ vibrate 15); порог начала драга 0.8 ед.
- Проигрывание фаз: переход 1300 мс (easeInOutQuad), пауза 450 мс.
- Перо: новая точка при сдвиге > 0.4; упрощение RDP 0.3 (зона 0.5); стрелка короче 1.5 — не сохраняется.

## Внешние зависимости (определены вне диапазона)
- `ze` MAP (walls, playable, camps, structures), `Ia` toPoints, `Hr` round1, `Dd` simplify — app-1715-1745/src/map/mapModel.ts
- `jt` TEAM_COLORS — app-1715-1745/src/map/MapBase.tsx
- `C5` MapCanvas (+ MapHandle: toClient, svg) — app-1715-1745/src/map/MapCanvas.tsx
- `I5` usePhonePortrait — app-1715-1745/src/hooks/usePhonePortrait.ts
- `wl` winrateData, `Se` CHAMPION_BY_ID, `ma` CHAMPIONS, `dt` ROLES, `Rg` CHAMPION_ICON_OVERRIDES, `Nd` CAMP_NAMES (camp type → RU)
- UI: `q` Card, `Z` Button, `Xe` SegmentedControl, `Gi` NumberSlider, `Jt` SearchField, `Ie` ChampIcon, `qa` RoleIcon, `ca` normalizeSearch, `E` cn, `ya` toast (sonner), `ra` react-dom
- Иконки (lucide, имена угаданы по смыслу): Ci Square, Di Play, Fp RotateCcw, Xg Route, Op Minus, qs Plus, ud Trash2, X2 MousePointer2, rw BoxSelect, q2 MoveUpRight, Z2 Pencil, lw TriangleAlert, Qp Eye, dw Type, H2 Eraser, Fu Undo2, Qu Redo2, yt Users, zg Copy, In X, Vu RotateCw, Y2 Minimize2, Ju Maximize2, ew Share2, J2 ImageDown, j2 EyeOff.

## Неясно
- Точные имена lucide-иконок (см. выше) и путь модуля `Nd` (`@/data/camps` — выдуман).
- Пути импортов у разных агентов расходятся (`@/components/ui/Card` vs `@/components/Card` и т.п.) — при сборке унифицировать.
- ChampPickerModal использует `surface` + `bg-black/50`, а не стекло — так в сборке v43 (по правилам CLAUDE.md это кандидат на переделку под стекло, но здесь оставлено дословно).
