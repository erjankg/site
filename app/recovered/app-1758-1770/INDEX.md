# app-1758-1770 — восстановление из сборки v43

Фактическое начало: `const Y5=[…]` (демо-пользователи), ~строка 1765 по счёту read_file.
Всё между 1758 и Y5 — хвост модуля тактической доски (тело board-компонента, `vS`, `Km`, `qm`, `xS`, `SS`, `PS`, `Zm`);
его заканчивает предыдущий агент. Конец: `…render(…QS…)` и `</script>` (строка 1771), дальше CSS (не трогал).

## Файлы

| Файл | Что | Мин. имена |
|---|---|---|
| mockUsers.ts | демо-игроки, подписи линий, лента событий лобби | Y5, RS, f0 |
| CoachLobby.tsx | страница «Коуч карта» (#coach): лобби WR-7K3F, «Кто рисует», «Все смотрят за мной», микрофон, лента 4 с, затем доска | BS |
| UsersPage.tsx | страница «Пользователи» (#users): поиск, фильтр Все/Друзья/Онлайн/Команда, приглашения, «Мои лобби» | ES, _m |
| variants.ts | дизайн-варианты, localStorage `wr-variants-v3`, атрибуты `<html>` data-material/accent/press/haptic/ripple, хук | $m, MS, TS, gn, e1, IS, Rc |
| BackgroundArt.tsx | сплэш-арт фоном на весь сайт + затемнение; стабильная высота вьюпорта | DS, CS |
| AdSlot.tsx | заглушка рекламного слота (top/feed/side/sticky); слот «в ленте» | ii, q5 |
| favorites.ts | избранные чемпы, localStorage `wr-fav` | K5, Jd, $t, GS, LS |
| useHashRoute.ts | маршрут из хэша (по умолчанию `winrate`), go() + scrollTo(0,0) | HS |
| useRailMode.ts | useMediaQuery; режим rail mini/expanded/compact | Vo, zS |
| TopBar.tsx | верхняя панель: глобальный поиск (Ctrl K, "/"), 5 чемпов/4 предмета/3 руны; «Патч 7.3f · данные Dr · карта сайта», «черновики» | XS |
| ChampionsPage.tsx | список чемпионов + RoleChips (по умолчанию top), WR Алмаз+ в иконке (≥52 good, <48 bad) | US, NS |
| StatsPage.tsx | «Винрейт»/«Статы» с кнопкой «★ Мои» | a1 |
| Placeholder.tsx | «Макет · раздел в работе» | Is |
| DraftPage.tsx | заглушка «Драфт» + 2 DraftSlot | JS |
| Shell.tsx | каркас + хэш-роутинг (+ history.replaceState для `#meta` и `#map:strata`) | jS |
| main.tsx | корень App и render | QS, вызов S4(), Pg(...).render |

## Зависимости вне диапазона (используются, но определены раньше)

- UI: `E` (cn), `Z` (Button), `q` (Card: title/subtitle/inset), `Xe` (Segmented), `Jt` (SearchInput, forwardRef, shortcut), `ey` (Skeleton), `wa` (PageHeader: title/subtitle/meta/actions), `ya` (toast, sonner-подобный: ya(), .success, .error), `F6` (TooltipProvider), `ay` (Toaster)
- Иконки/картинки: `Ie` (ChampIcon), `Kp` (ChampPortrait), `be` (GameIcon kind/name/size/round), `hc` (RankBadge), `Ac` (RoleChips), lucide-иконки `Qg pl G2 Fg Qp F2 W2 Ka Ni` (названия в коде — догадки по смыслу)
- Данные: `ma` (чемпионы), `va` (предметы), `on` (руны), `ca` (нормализация поиска), `po(rank)` (строки винрейта), `Zl` (сплэш-арты), `Dr` (дата данных)
- Страницы/фичи: `yS` (тактическая доска — модуль предыдущего агента), `cy`/`Ay` (таблицы винрейта/статов), `Yu` (DraftSlot), `$6` (Rail), `eS` (PhoneNav), `ky` (Sitemap), `u9` (черновики), `kx`/`vx`/`jx` (страницы предмета/руны/чемпиона), `sx` (тиры), `fx` (предметы), `yx` (руны), `H9` (калькулятор), `d9` (карта), `f9` (патч)
- Настройки: `_9` (→ `data-ctl`), `$9` (→ `data-density`) — хуки вида `[value, set]`
- Прочее: `S4` (вызов перед render), `Pg` (createRoot), `b` (React), `ra` (ReactDOM, только в доске)

## Неясно / не найдено в диапазоне

- **PhoneNav (5 слотов, капсула Винрейт|Статы, MoreContent Игра/Карта/Вместе), BackBtn, useLS, настройки плотности/материала** в строках 1758–1771 НЕ определены: тут есть только вызовы `eS` (PhoneNav) и `_9`/`$9`. Они где-то раньше в бандле — искать по `MoreContent`-текстам «Игра», «Вместе», `data-density`, `wr-` ключам.
- `gn` (варианты) объявлен через `let`, подписчики `e1`, но сеттера/рассылки в диапазоне нет; если панель вариантов существует, она в другом месте (или вообще отсутствует, и `e1` никогда не дёргается).
- «App root QS with providers F6/jS/ay»: на деле QS = `F6(delayDuration 250)` → [`jS` (каркас), `ay`]; jS — не провайдер, а Shell.
- Пути импортов (`@/components/...`, `@/features/...`) придуманы по смыслу; в сборке путей нет.
- `S4` — назначение не видно (вероятно регистрация SW/инициализация).
