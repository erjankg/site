# Механика драфта: правила для ИИ-коуча (Wild Rift)

Собрано 2026-12-20 из видео тренеров и бывших про-игроков и из статей. Ссылки на каждый источник есть в каждом правиле и в списке в конце.
**Как читать:** у каждого правила есть **что** (правило), **когда** (когда срабатывает), **оценка** (как ИИ превращает правило в число) и **источник**.
Числа в «оценке» — это **стартовые веса**, которые я предлагаю сам. В источниках их нет. Их надо подкручивать по лайкам и дизлайкам и по реальным играм (см. `project_draft_minigame`: «лайк/дизлайк тюнит веса»).

Условные обозначения слотов (турнирный порядок):
- **B1** — первый пик синих. **R1-R2** — два пика красных подряд. **B2-B3**, **R3** — конец первой фазы пиков.
- **R4**, **B4-B5**, **R5** — вторая фаза пиков. **R5** = последний пик всего драфта («ласт-пик»).

> ⚠️ Почти все видео — про ПК-LoL (так снимают Caedrel, LS, Coach Curtis). Драфт-логика на мобилку переносится почти 1-в-1. Где Wild Rift отличается, это помечено **[WR]**.

---

## 0. Порядок драфта (база, без неё правила не работают)

**Турнирный порядок (LoL, используется и в про-WR):**
| Фаза | Ходы |
|---|---|
| Баны 1 | 6 банов по очереди, начинают синие (по 3 на команду) |
| Пики 1 | B1 → R1, R2 → B2, B3 → R3 |
| Баны 2 | 4 бана по очереди, начинают **красные** (по 2 на команду) |
| Пики 2 | R4 → B4, B5 → R5 |

Источник: [LoL Wiki — Tournament draft](https://wiki.leagueoflegends.com/en-us/Tournament_draft).

**[WR] Рейтинг в Wild Rift.** По данным Riot на 2021 год: **3 бана на команду, баны одновременные (не по очереди)**, банят последние трое по порядку пиков. Riot тогда обещал поднять число банов до 5. Гайд Boostroom пишет, что «5 банов поддерживается», но число «может меняться по региону». Ховер (наведение на чемпа) враг видит только в твой ход ([Riot Support](https://support.riotgames.com/en-us/wild-rift/gameplay/champ-select), [Comicbook 2021](https://comicbook.com/gaming/news/league-of-legends-wild-rift-champion-bans), [Boostroom](https://boostroom.com/blog/how-to-draft-in-wild-rift-team-comps-that-win-more-games)).
→ **Для ИИ:** число банов и их порядок держать **параметром режима** (`bans: 3|5`, `banMode: simultaneous|alternating`), а не зашивать в код. **Точный формат WRL (про-лиги WR) я подтвердить НЕ смог.**

---

## 1. Фазы и порядок пиков

### П1. B1 = самый сильный ДОСТУПНЫЙ чемп, лучше флекс
- **Что:** первым пиком синие берут сильнейшего чемпа из оставшихся. Лучше всего флекс-чемпа (играется на 2+ ролях) или «сломанного» по патчу.
- **Когда:** всегда на B1.
- **Оценка:** `score_B1 = power_tier*0.5 + flex_roles_count*0.2 + blindability*0.3`.
- **Источник:** [quach — The Art of Drafting](https://www.youtube.com/watch?v=chy1-iWqoUQ) («blue side should be taking the strongest available champion… generally a flex pick… or a generally broken champion»). [Coach Curtis — Drafting Fundamentals](https://www.youtube.com/watch?v=l0cEU0W8DD8) (первый пик — флекс или «очень разносторонний», либо заранее просчитанный под пул врага).

### П2. Ранние пики = «слепые» и универсальные, поздние = узкие контрпики
- **Что:** в начале драфта бери чемпов, которых трудно законтрить, с «нагруженным» китом, полезных в любом составе (Jarvan, Lee Sin, Gragas, Syndra, Nautilus). Узких чемпов (Fiora, Vlad, Jax, Ahri, Katarina) в первой половине **не бери**: законтрят — и они больше ничего не дают команде.
- **Когда:** пики 1–3 каждой команды.
- **Оценка:** у каждого чемпа есть `blindability` 0..1 (см. П3). Штраф за узкого чемпа рано: `penalty = (1 - blindability) * (pick_index <= 3 ? 1.0 : 0.2)`.
- **Источник:** [Coach Curtis](https://www.youtube.com/watch?v=l0cEU0W8DD8) («we don't see champions like Vlad, Fiora, Jax, Ahri… drafted in the first half… very one-dimensional»). [MachineLoLing — Who should pick first](https://www.youtube.com/watch?v=j7tOMY-HAsk) («picking the low spread champions early and the high spread champions as the draft goes on… If you're picking Ahri on R5, you're probably doing something wrong»).

### П3. «Слепой ли пик» зависит от ЧЕМПА, а не от РОЛИ (с цифрами)
- **Что:** правило «первыми пикают лес и бот» верно лишь в среднем. Между ролями разница в риске получить контрпик около 16%, а внутри одной роли она огромная. Пример: Nami (саппорт) «слепее», чем Nocturne (лесник).
- **Как считать:** для каждого чемпа берём **разброс** винрейтов по матчапам (`spread` = стандартное отклонение WR против всех врагов за вычетом шума выборки). Маленький разброс = безопасно пикать вслепую. Большой = хорош как контрпик, но опасен вслепую.
  - `true_spread² = measured_spread² − noise²`, где шум ≈ `0.5/√N` (N — число игр матчапа).
  - Вероятность, что чемп НЕ будет законтрен = **произведение** по 5 вражеским ролям: `П(1 − p_counter_role)`. В видео у Kai'Sa ≈ 68% шанс встретить контру.
- **Важно про данные:** чтобы уверенно сказать «±1% WR», матчапу нужно **~10 000 игр**. При 1 000 игр погрешность ±3,1%. **Не верь отдельным матчапам с малой выборкой.** Считай разброс по всем матчапам сразу и сжимай к среднему (shrinkage).
- **Оценка:** `blindability = 1 − P(countered)`. Для отдельного матчапа `weight = N/(N+2000)`, итог `wr_adj = 50 + (wr−50)*weight`.
- **Источник:** [MachineLoLing — The math behind who should pick first](https://www.youtube.com/watch?v=j7tOMY-HAsk) (data-scientist, 6,7 млн игр).

### П4. R1-R2: красные забирают два сильных чемпа, если сильных много
- **Что:** чем больше в мете OP-чемпов (условно 5+), тем выгоднее красная сторона: один B1 всех не заберёт, а R1-R2 возьмут два.
- **Когда:** выбор стороны и первая ротация красных.
- **Оценка:** `side_value_red += 0.05 * max(0, op_count − 4)`. При 1–2 OP-чемпах выгоднее синяя сторона (см. П7).
- **Источник:** [quach](https://www.youtube.com/watch?v=chy1-iWqoUQ). [Coach Curtis](https://www.youtube.com/watch?v=l0cEU0W8DD8) (синяя лучше в мете с явными OP, красная — в сбалансированной).

### П5. R3 = «мягкий контрпик» или рискованный пик под прикрытием двух банов
- **Что:** R3 — последний пик первой фазы, и сразу после него у красных баны. Можно взять чемпа, которого боишься брать вслепую, и **сразу забанить его 2 главные контры** (пример: R3 Camille → бан Jax + Renekton).
- **Когда:** у ИИ R3, а в пуле есть сильный, но законтриваемый чемп.
- **Оценка:** `score_R3(champ) = power − counter_risk + 0.7*counter_risk_if_top2_counters_banned`. То есть риск снижается, если обе главные контры можно забанить.
- **Источник:** [quach](https://www.youtube.com/watch?v=chy1-iWqoUQ).

### П6. R5 = настоящий контрпик. Береги его для роли, где матчап решает больше всего
- **Что:** последний пик видит все 9 чемпов. Отдай его роли, которую сильнее всего контрят в линии (в LoL это чаще топ, у MachineLoLing топ — самая «зависимая от матчапа» роль). Либо чемпу, который контрит **весь состав** врага (Vayne против 4 танков-мили, знаменитый «Corki?! — нет, Vayne» у Caps).
- **Когда:** R5 у ИИ. Ровно наоборот — на B4-B5 ИИ должен **хеджировать** (подстраховываться) против R5 врага.
- **Оценка:** `score_R5 = matchup_delta(champ, enemy_laner)*0.6 + comp_counter(champ, enemy_comp)*0.4`. Разброс у этого чемпа может быть большим — это даже плюс.
- **Источник:** [quach](https://www.youtube.com/watch?v=chy1-iWqoUQ), [MachineLoLing](https://www.youtube.com/watch?v=j7tOMY-HAsk) («if any role has a case for always picking last, it's probably top»), [Coach Rogue](https://www.youtube.com/watch?v=X9CUp5a-uIM).

### П7. Синяя сторона задаёт темп, красная реагирует
- **Что:** синие владеют лучшим пиком и задают направление драфта. Красные «реактивные»: у них R3 и R5 для контрпиков. Значит красным выгоднее банить флексы и раздражающие B1-пики, чтобы потом использовать контрпики.
- **Оценка:** на красной стороне в первых банах `ban_value(flex) *= 1.3`.
- **Источник:** [Coach Curtis](https://www.youtube.com/watch?v=l0cEU0W8DD8) («on red side it's a lot more valuable to ban flex picks»).

### П8. Проактивно, а не реактивно: не «рукопожатие» без причины
- **Что:** «рукопожатие» (handshake) — это когда ты отвечаешь зеркально: враг взял ADC, ты тоже сразу берёшь ADC. Так ты не задаёшь темп и раскрываешь роль. Лучше взять свой сильный пик, который ничего не выдаёт. Тогда врагу непонятно, что банить, и он «банит жадно и бесполезно».
- **Исключение:** «рукопожатие» оправдано, если на кону два OP-чемпа и ты не хочешь отдать оба (см. П12).
- **Оценка:** `penalty_reactive = 0.1`, если ИИ берёт ту же роль, что враг только что показал, И у ИИ есть сопоставимый по силе флекс/универсальный вариант.
- **Источник:** [Coach Curtis](https://www.youtube.com/watch?v=l0cEU0W8DD8) (разбор G2 vs FNC: «they didn't just handshake… they set the pace»).

### П9. Последний пик синих (B4-B5) раскрывает всё — страхуйся
- **Что:** на B4-B5 синие открывают состав целиком, а у красных остаётся R5. Поэтому B4-B5 — это чемпы, у которых **нет жёсткой контры среди оставшихся**, либо их контры уже в бане (ты их выбил банами второй фазы).
- **Оценка:** `score_B4B5 -= max_counter_available(champ) * 0.5`, где `max_counter_available` = сила худшего для тебя матчапа среди НЕзабаненных и невзятых чемпов.
- **Источник:** [quach](https://www.youtube.com/watch?v=chy1-iWqoUQ), [Coach Curtis](https://www.youtube.com/watch?v=l0cEU0W8DD8).

---

## 2. Флекс-пики

### П10. Флекс прячет роль и личность состава
- **Что:** флекс (чемп на 2+ ролях) даёт **не раскрывать**, куда он пойдёт, пока не увидишь больше пиков врага. Это открывает больше контрпиков дальше. Флексы — самые раздражающие чемпы для драфта, поэтому их часто банят первыми.
- **Как читать флекс врага:** пока флекс врага не «привязан» к роли, ИИ считает его угрозой для **всех** его ролей. Роль определяется по следующим пикам (если потом взят второй мидер — флекс уходит в другую роль).
- **Оценка:** `flex_value = 0.15 * (roles_viable − 1)`. Для прогноза врага: `P(role | flex) ∝ pick_rate_in_role * P(role still free)`.
- **Источник:** [Coach Curtis](https://www.youtube.com/watch?v=l0cEU0W8DD8), [quach](https://www.youtube.com/watch?v=chy1-iWqoUQ), [Caedrel — T1 vs JDG](https://www.youtube.com/watch?v=uvr0LnZ7i_E) (T1 могут флексить Varus/Ashe/Senna между ADC и саппортом: «that's the problem with T1»).

### П11. «Серый»/универсальный пик, пока ждёшь информацию
- **Что:** когда рано открывать направление, возьми «серого» чемпа: стандартный, играется против многого и подходит к уже взятым. LS называет это «наложить ещё один слой торта».
- **Оценка:** как П2: высокий `blindability` + бонус `synergy_with_locked >= 0`.
- **Источник:** [LS — How I analyze drafts](https://www.youtube.com/watch?v=asA77GBD7NY) («a gray champion… standard… plays against a wide range of things… while waiting for more development»).

---

## 3. Баны

### П12. Пары OP: когда открыто два OP-чемпа, один не банят
- **Что:** если открыто **два** OP-чемпа, банить один из них бессмысленно: враг возьмёт второй первым пиком. Правильно — либо забанить оба, либо оставить оба и банить другое («2-3 бан»), принимая обмен «одного OP на одного OP».
- **Оценка:** если `open_OP == 2` и ИИ банит, то `ban_value(one_OP) *= 0.4`, если вторым баном ты не закрываешь второго OP.
- **Источник:** [Caedrel — How teams draft (Worlds 2023)](https://www.youtube.com/watch?v=RDi3NC6mhrw) («When there's two OPs up, you never ban one OP… why are you giving them a first pick OP and not trading?»).

### П13. «Матч-бан» и «форс-бан»: баны, которые заставляют врага ответить
- **Что:**
  - **Матч-бан:** забанил важного чемпа врага в роли → враг банит важного чемпа тебе в той же роли (обмен).
  - **Форс-бан:** банишь так, чтобы у врага остался один логичный ответ. Пример: забанил контры к своему желаемому чемпу → враг вынужден забанить сам чемп, и ты получаешь другого OP. «Либо так, либо так — win-win».
  - **Форс-пик:** забанил контру к своему топу → взял топа первым → враг «обязан матчить» топа, иначе выбьешь ему ещё двух топов во второй фазе.
- **Оценка:** ИИ на 1 ход вперёд прогоняет «если забаню X — что вероятнее всего ответит враг» и сравнивает итоговую силу. Это минимакс глубины 2: `value(ban) = E[best_my_pick | ban, enemy_best_response]`.
- **Источник:** [Caedrel](https://www.youtube.com/watch?v=RDi3NC6mhrw), [Coach Curtis](https://www.youtube.com/watch?v=l0cEU0W8DD8) («you can make it really obvious that you want a specific champion and force them to ban it»).

### П14. Таргет-бан по пулу игрока, а не по мете (то, что просил Эржан)
- **Что:** банить стоит то, на чём **этот конкретный** враг силён и комфортен (сигнатурный чемп, OTP). Если в пуле вражеского топа нет Атрокса, банить Атрокса бесполезно, даже если он OP по мете. Обратная сторона: если у тебя есть свой «уникальный» чемп (OTP), враг тратит на него бан из первой тройки, и тебе проходят мета-OP.
- **Пример из видео:** Faker → бан Orianna. Gumayusi → бан Caitlyn (85% WR за всё время). Zeus → бан Rumble.
- **Оценка:** `ban_value(X) = P(enemy picks X) * (enemy_wr_on_X − enemy_baseline_wr) * importance_role`, где `P(enemy picks X)` = доля X в пуле игрока × «X ещё доступен». **Если `P(enemy picks X) ≈ 0`, бан ≈ 0, какой бы X ни был OP.**
- **Источник:** [Caedrel — T1 vs JDG](https://www.youtube.com/watch?v=uvr0LnZ7i_E), [Coach Curtis](https://www.youtube.com/watch?v=l0cEU0W8DD8) (Viper's Riven, Victor one-trick), [quach](https://www.youtube.com/watch?v=chy1-iWqoUQ), [Boostroom WR](https://boostroom.com/blog/how-to-draft-in-wild-rift-team-comps-that-win-more-games) («known enemy comfort picks»).

### П15. Баны под свою ротацию (защитные баны)
- **Что:** бан №… из первой тройки — под **свои** первые пики: выбей то, что ломает твою идею (хард-контры к твоему B1 или к стилю). Но делай это незаметно, иначе враг поймёт и забанит сам твой пик.
- **Оценка:** `ban_value_protect(X) = Σ_over_my_planned_picks max(0, −matchup(my_pick, X)) * P(enemy can pick X)`.
- **Источник:** [Coach Curtis](https://www.youtube.com/watch?v=l0cEU0W8DD8), [Boostroom WR](https://boostroom.com/blog/how-to-draft-in-wild-rift-team-comps-that-win-more-games) («Don't scatter ban… ban what threatens your comp's plan»).

### П16. Баны второй фазы — узкие и под конкретную ситуацию
- **Что:**
  - **Красные:** защищают свой R4/R5 и выбивают «слепые» варианты синих на B4-B5.
  - **Синие:** выбивают хард-контры своему составу, чтобы спокойно сделать «слепой» B4-B5.
  - Если ты раньше времени раскрыл стиль, баны второй фазы — «аварийный выход»: бань контры к своему составу.
- **Важно:** баны часто **выдают** следующий пик врага. Пример LS: бан Kayle → почти наверняка дальше идёт Ornn.
- **Оценка:** для прогноза врага: `P(enemy next pick = Y | enemy banned X) ↑`, если X — главная контра или конкурент Y.
- **Источник:** [Coach Curtis](https://www.youtube.com/watch?v=l0cEU0W8DD8), [LS](https://www.youtube.com/watch?v=asA77GBD7NY) («bans often signify a lot about the champion that is likely coming… you can deduce with very high accuracy»).

### П17. «Сколько банов стоит один пик» (спросить игрока)
- **Что:** хочешь Jarvan на R3? Спроси лесника: «можешь играть Jarvan вслепую?». Ответ «нет, если у них Poppy/Lee Sin» = нужно потратить 2 бана в лес. Тогда не останется банов на саппорта, которому ты хотел дать контрпик. Каждый пик имеет **цену в банах**.
- **Оценка:** `pick_cost(champ) = число банов, нужных, чтобы его худший оставшийся матчап был ≥ порога`. Итог `score −= 0.1 * pick_cost`.
- **Источник:** [Caedrel — How Drafting & Meta Works](https://www.youtube.com/watch?v=Dadq90GL9r4).

---

## 4. Состав (архетипы) и что кого бьёт

### П18. Архетипы и таблица «камень-ножницы-бумага»
| Архетип | Цель | Сильно против | Слабо против |
|---|---|---|---|
| **Энгейдж / тимфайт** (hard engage) | Врываться и выигрывать 5v5 | Поук, Сплит | Дизенгейдж |
| **Дизенгейдж / кайт** | Срывать врыв, контратаковать | Энгейдж, Пик | Поук, Сплит |
| **Поук / осада** | Расстрелять издалека до файта | Дизенгейдж, Пик | Энгейдж |
| **Пик (ловля)** | Ловить одиночек | Сплит, Энгейдж | Дизенгейдж, Поук |
| **Сплит-пуш** (1-3-1 / 1-4) | Давить на две линии сразу | Поук, Дизенгейдж, Фронт-ту-бэк | Пик, Энгейдж |
| **Защита кэрри** (protect) | 4 человека берегут гиперкэрри | Дайв без контроля | Сплит, Поук |
| **Зона контроля** | Драться на подготовленной местности | Прямой энгейдж в узком месте | Поук, фланг, AoE |
| **Дайв** | 2+ ныряльщика по бэклайну | Иммобильные кэрри | Пил, дизенгейдж |

- **Предупреждение из источников:** таблицы у разных авторов **расходятся** (например, Kite > Engage > Poke > Kite в WR-гайде против схемы Dignitas). Значит веса нельзя ставить жёстко, ±0.1 максимум.
- **Оценка:** каждому составу по тегам чемпов считаем вектор архетипа (доля каждого 0..1). Дальше `comp_matchup = Σ_i Σ_j my[i]*enemy[j]*M[i][j]`, где `M` = +1/−1/0 из таблицы × 0.1.
- **Источник:** [Dignitas — Five Team Compositions](https://dignitas.gg/articles/the-five-team-compositions-of-league-of-legends), [Izento — All Team Compositions](https://www.youtube.com/watch?v=6Zi69XoGwN0), [Boostroom WR](https://boostroom.com/blog/how-to-draft-in-wild-rift-team-comps-that-win-more-games), [Yahoo/Wild Rift comps](https://malaysia.news.yahoo.com/wild-rift-understanding-team-compositions-035506984.html).

### П19. «Направление» состава: вперёд или назад (цвета LS)
- **Что:**
  - **Состав «вперёд»:** энгейдж и дайв, хочет врываться.
  - **Состав «назад»:** поук, фронт-ту-бэк, хочет, чтобы враг пришёл к нему.
  - Худшая ошибка — смешать в одном составе чемпов, которые хотят **противоположного**. Пример: Orianna (хочет медленную игру от обороны) в составе Elise + Renekton (ранние дайвы). Другой пример: сплит-пушер в составе, который весь построен на 5v5.
  - LS описывает это «цветами» как в Magic: The Gathering. Синий = поздняя игра. Зелёный = энчантеры, усиливают союзников. Белый = разносторонний, решает режим в драфте (Gragas). Красный = агрессия, удар с неожиданного угла.
- **Оценка:** у каждого чемпа тег `direction ∈ {forward, backward, neutral}`. Штраф: `incoherence = 0.08 * min(count_forward, count_backward)`, если ни один чемп не «neutral».
- **Источник:** [Coach Curtis](https://www.youtube.com/watch?v=l0cEU0W8DD8) («one of the biggest draft problems… champions directly opposed to each other from a macro standpoint»), [quach](https://www.youtube.com/watch?v=chy1-iWqoUQ) (forward/backward comp), [GameHaus — LS color theory](https://thegamehaus.com/league-of-legends/cloud9/a-quick-explanation-of-ls-color-theory-in-league-of-legends-drafts/2022/02/10/).

### П20. «Кто здесь бьёт первым» (Who's the beatdown)
- **Что:** состав надо **играть** так, как он задуман: пик-состав играет от ловли, а не от честного 5v5. Чтобы ИИ мог объяснить ход, ему нужно для своего состава вывести **план победы** одной фразой (пример: «ловля через ульту Sejuani + невидимость Twitch»).
- **Оценка:** не число, а обязательное поле `win_condition` в объяснении хода. Если архетип не определяется (все доли < 0.3), это красный флаг «нет плана» (см. П33).
- **Источник:** [LS](https://www.youtube.com/watch?v=asA77GBD7NY) (отсылает к статье Michael Flores «Who's the Beatdown»).

### П21. Непрямые контры: контри ПЛАН врага, а не чемпа
- **Что:** против раннего Vi не обязательно искать лесника, который «бьёт Vi». Возьми ровный матчап в лесу, а остальной состав набери с дизенгейджем и пилом, чтобы каждый её врыв не конвертировался. Против хард-энгейджа или поука — тоже не зеркало, а дизенгейдж.
- **Оценка:** `indirect_counter = Σ_my_champs tag_strength(champ, counter_tag_of(enemy_archetype))`, вес 0.6 от прямого матчапа.
- **Источник:** [Medica — Fearless Draft, How, What, and Why](https://www.youtube.com/watch?v=ae3L1Hf6Qng) (тренер PCS: «You're not countering a champion. You're countering their win condition»).

---

## 5. Базовая «гигиена» состава (из WR-источников)

### П22. Смешанный урон AP/AD
- **Что:** нужны и AP, и AD, иначе враг соберёт одну защиту. Особенно важно, **если у врага есть танки**. Меньше важно, если у тебя много чистого урона или у врага нет фронтлайна. Если урон один, лучше **full AD, чем full AP**: AD-урон стабилен через автоатаки, а AP — это бурст, который глушится магрезистом.
- **Оценка:** `ap_share` по составу (у каждого чемпа доля AP 0..1, true-damage учитывать отдельно). Штраф ступенькой: `ap_share < 0.15` → −0.08 (−0.12, если у врага ≥2 танков); `ap_share > 0.85` → −0.12 (−0.16 против танков); `true_dmg_share > 0.25` → штраф ×0.5.
- **Источник:** [talanwr — How To Draft In Wild Rift (Challenger)](https://www.youtube.com/watch?v=67redejnpPA), [talanwr — Does Draft Matter in WR](https://www.youtube.com/watch?v=WIYuI8vEO0E), [Boostroom WR](https://boostroom.com/blog/how-to-draft-in-wild-rift-team-comps-that-win-more-games).

### П23. Хотя бы один фронтлайн с контролем
- **Что:** нужен минимум один танк или брузер с контролем, чтобы начинать файты. Не обязательно чистый танк: Darius или Wukong тоже подходят. Без танка можно жить, только если это чистый поук (Ezreal + Jayce + Karma) и вы первые на объектах. **Не перебарщивай:** «слишком много танков — нечем добивать».
- **Оценка:** `frontline_count` (танк = 1, брузер с CC = 0.6). `0` → −0.12 (кроме poke ≥ 0.6). `≥1` → 0. `≥2` → +0.03 (легче форсить объекты). Если `≥4` и `dmg_carries < 2` → −0.1.
- **Источник:** [talanwr ×2](https://www.youtube.com/watch?v=67redejnpPA), [Boostroom WR](https://boostroom.com/blog/how-to-draft-in-wild-rift-team-comps-that-win-more-games).

### П24. Энгейдж + пил + стабильный урон + вейвклир
- **Что:** чек-лист WR-гайда. У состава есть: способ начать файт, пил/дизенгейдж для кэрри, стабильный DPS (обычно ADC), вейвклир или давление на боковой линии, план на объекты.
- **Оценка:** 5 флажков по тегам. Каждый отсутствующий → −0.05.
- **Источник:** [Boostroom WR](https://boostroom.com/blog/how-to-draft-in-wild-rift-team-comps-that-win-more-games).

### П25. Ранние и поздние чемпы вперемешку
- **Что:** пять «ранних» чемпов проиграют на поздней стадии, пять «поздних» снесут в начале. Нужен хотя бы один «стабилизатор» ранней игры.
- **Оценка:** у каждого чемпа `power_curve = [early, mid, late]`. Сумма по составу. `if late_sum − early_sum > порог и early_max < 0.5 → −0.08`, и зеркально.
- **Источник:** [talanwr](https://www.youtube.com/watch?v=67redejnpPA), [Boostroom WR](https://boostroom.com/blog/how-to-draft-in-wild-rift-team-comps-that-win-more-games).

### П26. Ситуативные правила пиков (talanwr, WR Challenger)
- Поук хорош, когда у врага **мало хила**. Хилер (Nami, Soraka) — ответ на поук.
- Против **true damage и «убийц танков»** (Vayne, Camille) — меньше танков.
- **Танк** хорош против бурста и слабого DPS.
- **Чемп на щитах** (Sett, Lux) хуже против врагов, которые собирают анти-щит (AD-летальщики: Zed, Talon).
- **Ассасины** — против составов из сквишей, не против танков.
- **Саппорт под урон врага:** против почти full-AD врага бери Thresh с Frozen Heart / стаками брони.
- **Оценка:** каждое правило = модификатор ±0.03..0.06 к чемпу по тегам врага.
- **Источник:** [talanwr — Does Draft Matter](https://www.youtube.com/watch?v=WIYuI8vEO0E), [talanwr — How To Draft](https://www.youtube.com/watch?v=67redejnpPA).

---

## 6. Синергии

### П27. Лес и саппорт (и лес и мид) — самая важная пара
- **Что:**
  - Ганку нужны **урон + контроль**. Лесник без контроля (Lee Sin ранний, Karthus) требует контроля от линий.
  - Karthus играют с энгейдж-саппортами (Nautilus, Leona). Lulu — с Olaf/Xin Zhao, которым нужна скорость атаки и щиты.
  - Rumble хочет союзные ульты, которые держат врага в его огне (Nautilus, Jarvan).
  - Caitlyn — только с поук-саппортом. Samira — только с энгейджем.
  - Viego — с тем, кто даёт ему килл на сброс. Nocturne + Orianna — двойная ульта.
- **Оценка:** таблица `synergy[a][b]` (−1..+1) по тегам. Пример: `needs_cc(jungler) && !has_cc(lane)` → −0.05 за каждую «негангабельную» линию. `ult_combo(a,b)` → +0.04.
- **Источник:** [Coach Rogue — Champion Select Secrets](https://www.youtube.com/watch?v=X9CUp5a-uIM) (бывший про, 7 лет), [Coach Curtis](https://www.youtube.com/watch?v=l0cEU0W8DD8) (слои «торта»: 1v1 → mid-jungle 2v2 → бот 3v3 → можно ли использовать давление), [Diamondprox — FNC vs G2 (RU)](https://www.youtube.com/watch?v=8gnz20LWNkQ) («без Ari/подходящего мида Volibear становится грустным медведем в лесу»).

### П28. «Нейтральный» чемп — лучший слепой пик в рейтинге
- **Что:** в соло-очереди тебя «контрят» не только враги, но и **свои** (ты взял Samira, а саппорт — Soraka). Поэтому вслепую бери нейтральных: Jinx/Aphelios (играют с любым саппортом), Jarvan (сам даёт сетап), Syndra (урон + контроль).
- **Оценка:** `neutrality = 1 − max_dependency(champ)` (насколько чемп требует определённого партнёра). На ранних пиках в режиме «рейтинг» `score += 0.1*neutrality`.
- **Источник:** [Coach Rogue](https://www.youtube.com/watch?v=X9CUp5a-uIM).

### П29. Сильная и слабая сторона карты
- **Что:** почти никогда не выйдет «выиграть все линии». Две пушащие линии (Jayce топ + Caitlyn/Lux бот) — проблема: лесник один. Слабой стороне дают чемпа, которого трудно дайвить (Renekton, K'Sante, Gnar, Ornn), а сильной стороной играют.
- **Оценка:** `push_lanes = число линий с тегом needs_push/lane_bully`. `>=2` и ни у одной нет `anti_dive` → −0.05.
- **Источник:** [Caedrel — How Drafting & Meta Works](https://www.youtube.com/watch?v=Dadq90GL9r4), [quach](https://www.youtube.com/watch?v=chy1-iWqoUQ) (strong side / weak side).

### П30. Мета — это круги контр (и «слои»)
- **Что:** контрпики образуют круги: Jarvan < Lee Sin < Trundle/Graves < Nidalee < Lee Sin… Поэтому «самый безопасный» чемп — тот, чья контра сама легко контрится тем, что у тебя ещё есть. Плюс «слои»: Caitlyn+Lux кажутся слепыми, но если врагу доступна линия Varus+Ashe — уже нет. Если враг может ответить Kalista+Caitlyn — следующий слой.
- **Оценка:** поиск на 2 хода: `risk(champ) = max over enemy_counter c [ matchup(c, champ) − max over my_answer a matchup(a, c) * P(a доступен) ]`.
- **Источник:** [Caedrel — T1 vs JDG](https://www.youtube.com/watch?v=uvr0LnZ7i_E), [Caedrel — How Drafting & Meta Works](https://www.youtube.com/watch?v=Dadq90GL9r4).

---

## 7. Комфорт и пул игрока

### П31. Комфорт > мета (в разумных пределах)
- **Что:** на комфортном чемпе игрок выигрывает 50/50 и даже 60/40 матчапы, лучше в тимфайтах и в макро. Матчап «хороший/плохой» — во многом мнение самого игрока: если он говорит «играбельно», бан не нужен. «Отличный план, плохо исполненный, хуже плохого плана, исполненного хорошо».
- **[WR] talanwr (Challenger WR):** в соло-очереди исход решают линия и решения игроков, а не состав. Драфт важен прежде всего в **соло-линиях** (бывают «невозможные» матчапы).
- **Оценка:** `score = 0.55*champ_strength_in_comp + 0.45*player_mastery`, где `mastery` берётся из истории игрока (игры + WR на чемпе с shrinkage). Для соло-линий вес матчапа ×1.3, для леса ×0.7 (лесник меньше всех зависит от прямого матчапа: ~70% его «разброса» приходится на другие роли — MachineLoLing).
- **Источник:** [Coach Curtis](https://www.youtube.com/watch?v=l0cEU0W8DD8), [Caedrel](https://www.youtube.com/watch?v=Dadq90GL9r4), [talanwr](https://www.youtube.com/watch?v=WIYuI8vEO0E), [MachineLoLing](https://www.youtube.com/watch?v=j7tOMY-HAsk).

### П32. Предсказание пиков врага по его пулу
- **Что:** профессионалы перед игрой выписывают пул каждого врага (Faker: Azir, Orianna, Nico, Sylas, Jace, может Akali) и строят «5–8 веток драфта». Ход «что сыграет враг» = пул × доступность × мета.
- **Оценка:** `P(enemy_player picks c) = softmax(β1*mastery(c) + β2*meta_power(c) + β3*fits_their_comp(c))`, с учётом уже забаненных и взятых чемпов.
- **Источник:** [Caedrel — How teams draft](https://www.youtube.com/watch?v=RDi3NC6mhrw) («coach will have seven, eight different iterations of draft»), [Caedrel — T1 vs JDG](https://www.youtube.com/watch?v=uvr0LnZ7i_E).

---

## 8. Красные флаги (типичные ошибки драфта) — штрафы

### П33. Список «нельзя»
| Флаг | Штраф (старт) | Источник |
|---|---|---|
| Нет фронтлайна и нет энгейджа (и это не поук) | −0.12 | [Boostroom WR](https://boostroom.com/blog/how-to-draft-in-wild-rift-team-comps-that-win-more-games), [talanwr](https://www.youtube.com/watch?v=WIYuI8vEO0E) |
| Весь урон одного типа (особенно против танков) | −0.08..−0.16 | [talanwr](https://www.youtube.com/watch?v=67redejnpPA) |
| Гиперкэрри без пила | −0.08 | [Boostroom WR](https://boostroom.com/blog/how-to-draft-in-wild-rift-team-comps-that-win-more-games) |
| «Дайв» с одним ныряльщиком | −0.06 | там же |
| Поук без дизенгейджа | −0.06 | там же, [Izento](https://www.youtube.com/watch?v=6Zi69XoGwN0) |
| Пять чемпов с разными планами / противоположные направления | −0.08 | [Coach Curtis](https://www.youtube.com/watch?v=l0cEU0W8DD8), [Boostroom WR](https://boostroom.com/blog/how-to-draft-in-wild-rift-team-comps-that-win-more-games) |
| Контрпик в линии, который ломает состав (нет фронта/урона) | −0.06 | [Boostroom WR](https://boostroom.com/blog/how-to-draft-in-wild-rift-team-comps-that-win-more-games) («lane counter is useless if your comp cannot function») |
| «Слишком теоретичный» драфт: «проиграем линии, зато выиграем файты» | −0.05 за каждую заведомо проигранную линию сверх 1 | [Coach Curtis](https://www.youtube.com/watch?v=l0cEU0W8DD8) |
| Думать только 1v1 и забыть 2v2 мид-лес / 3v3 бот | (учитывается П27) | [Coach Curtis](https://www.youtube.com/watch?v=l0cEU0W8DD8) |
| Копировать драфты про-лиг без понимания своего уровня/региона | (в объяснениях) | [Coach Curtis](https://www.youtube.com/watch?v=l0cEU0W8DD8) |
| Узкий (высокий spread) чемп на первых пиках / «слепой» чемп на R5 | см. П2 | [MachineLoLing](https://www.youtube.com/watch?v=j7tOMY-HAsk) |
| Пятеро «поздних» без раннего стабилизатора | −0.08 | [Boostroom WR](https://boostroom.com/blog/how-to-draft-in-wild-rift-team-comps-that-win-more-games) |
| Бан чемпа, которого нет в пуле врага (когда пул известен) | ценность бана ≈ 0 | П14 |

---

## 9. Fearless-серии (BO3/BO5, чемп выбывает после использования)

Варианты правил ([LoL Wiki](https://wiki.leagueoflegends.com/en-us/Tournament_draft), [The Spike](https://www.thespike.gg/league-of-legends/beginner-guides/fearless-draft-guide)):
- **Hard Fearless:** взятого кем угодно чемпа больше не берёт никто. Сейчас это стандарт про-LoL.
- **Soft Fearless:** нельзя взять чемпа, которого уже брала **своя** команда.

### П34. Пул чемпов = бюджет на всю серию
- **Что:** каждый OP-чемп — «дорогая покупка». Взял пять OP в игре 1 — сжёг ресурс и к играм 4–5 останешься с худшими вариантами. Три вопроса на каждый ход:
  1. Выиграем ли эту игру?
  2. Отнимем ли лучший чемп у соперника?
  3. Сохраним ли свои лучшие/флекс-чемпы на потом?
- **Оценка:** `fearless_value(c) = win_now(c) + λ*deny_value(c) − μ*future_value(c)`, где `future_value` = насколько этот чемп нужен тебе в оставшихся играх (флексы и универсалы ценнее). `λ, μ` растут, когда до конца серии ещё много игр.
- **Источник:** [Medica — Fearless Draft](https://www.youtube.com/watch?v=ae3L1Hf6Qng).

### П35. «Сжечь» сигнатурку врага, взяв её себе
- **Что:** в Hard Fearless можно взять **себе** лучшего чемпа врага (Azir у Kiin, 60% WR), даже если у тебя он не лучший. Чемп выбывает на всю серию — выиграл ты или проиграл. Иногда это ценнее идеального контрпика.
- **Оценка:** `deny_value(c) = Σ_enemy_players P(player picks c later) * (wr_player_on_c − baseline)`.
- **Источник:** [Medica](https://www.youtube.com/watch?v=ae3L1Hf6Qng).

### П36. Банить, чтобы сохранить (в ранних играх)
- **Что:** в играх 1–2 банят OP-чемпов, чтобы **никто** их не потратил. Потом, в нужной игре, берут их себе. Пример BLG: бан Rumble и Fiora в игре 1 → взяли их позже.
- **Оценка:** в игре k из N: `ban_value_preserve(c) = my_future_value(c) * (N−k)/N`.
- **Источник:** [Medica](https://www.youtube.com/watch?v=ae3L1Hf6Qng), [The Spike](https://www.thespike.gg/league-of-legends/beginner-guides/fearless-draft-guide) («keep that champion hidden and force the opponent to reveal more of their pool first»).

### П37. Флексы и глубина пула решают серию; карманный пик — на игру 5
- **Что:** во Fearless флексы ещё ценнее: показал чемпа один раз — а он закрывал две роли. Топ на трёх танках к игре 3 «кончится». Редкий контрпик мидера держат до игры 5.
- **Статистика доверия:** WR во Fearless обманчив. Он отражает, **в какой игре серии** брали чемпа, а не силу (тренер G2). Разброс пиков вырос: самый частый чемп MSI 2024 — 49 игр (K'Sante), MSI 2025 — 16 (Aurora).
- **Оценка:** `flex_value` из П10 ×1.5 в режиме Fearless. Для WR-данных из Fearless-матчей вес ×0.5.
- **Источник:** [The Spike](https://www.thespike.gg/league-of-legends/beginner-guides/fearless-draft-guide), выдержки из [Dotesports — coaches from five regions](https://dotesports.com/league-of-legends/news/coaches-from-five-regions-explain-how-fearless-draft-transformed-lol-esports) (страница отдала 403; цитаты взяты из поисковой выдачи).

### П38. Между играми: план работает — держись, не работает — меняй
- **Что:** игра 1 — проверка плана (например, «сможем ли сыграть Rumble против Jax»). Сработало — продолжай. Нет — меняй всё. Команды при счёте 2-0 часто меняют стратегию, чтобы соперник не успел подстроиться: «лучше то, чего они не видели, чем то, против чего они уже сыграли дважды».
- **Оценка:** в серии у ИИ есть память: `novelty_bonus(strategy) = 0.03`, если соперник её ещё не видел; `−0.03`, если эта стратегия проиграла в этой серии.
- **Источник:** [Caedrel — How teams draft](https://www.youtube.com/watch?v=RDi3NC6mhrw).

### П39. Выбор стороны — тоже ход драфта
- **Что:** JDG выбрали красную сторону, чтобы **отнять** красную у T1 (T1 любят красную под рейндж-саппортов), а не потому что им самим так удобнее. Сторону выбирают по: числу OP в мете (П4), кому нужен ласт-пик, что любит соперник.
- **Оценка:** `side_value = base_side(op_count) + deny(opponent_pref_side)*0.5`.
- **Источник:** [Caedrel — T1 vs JDG](https://www.youtube.com/watch?v=uvr0LnZ7i_E).

---

## 10. Специфика Wild Rift [WR]

- **Тайминги объектов (справка внутриигрового Rift Guide, октябрь 2026, по wr-meta.com):** Герольд и первый дракон 6:00, Барон 11:00, Дракон Старейшина 19:00, «Enchanted Gates» 7:30, щит нексуса 15:00. Значит **окно ранней силы короче**, чем в ПК-LoL (там Барон на 20:00). Чемпы с пиком силы «до 2 предметов» и составы под первый Барон ценнее. ([wr-meta.com timing map](https://wr-meta.com/timing-map/), [riftpatchnotes — Baron 12:00→11:00](https://www.riftpatchnotes.com/unit/baron-nashor)). Респаун объектов и среднюю длину игры **не подтвердил**.
  → **Эвристика (моя, не из источника):** веса `power_curve` для WR сдвинуть к ранней/средней игре, например `[early 0.35, mid 0.40, late 0.25]` вместо ПК-шных `[0.3, 0.35, 0.35]`. Проверить на данных.
- **Роли WR:** Барон-лайн (= топ), Лес, Мид, Дракон-лайн (= ADC), Саппорт. Все правила про «топ» относятся к Барон-лайну, про «бот» — к Дракон-лайну.
- **Рейтинг ≠ турнир:** в рейтинге WR баны **одновременные** (по данным 2021 года), нет фаз «бан-2». Правила П13/П16 там работают только частично: «форс-бан» невозможен, а таргет-бан по пулу (П14) работает, если пул известен.
- **talanwr (rank-5 Sovereign WR):** в соло-очереди драфт решает меньше, чем игра. ИИ в режиме «рейтинг» должен **не драматизировать** («драфт проигран» — плохой совет). Лучше сказать: «состав сложнее, вот план».
- **Thresh и Frozen Heart против full-AD, Nami против поука** — конкретные WR-примеры (talanwr).

---

## 11. Теги механик для чемпов (что должно быть в базе, чтобы правила считались)

### 11.1 Виды контроля в WR и чем снимаются (Горыныч, «Гайд по механикам и контролю в Wild Rift»)
Источник: [Горыныч — ГАЙД ПО МЕХАНИКАМ, ПРЕДМЕТАМ, КОНТРОЛЮ В ВАЙЛД РИФТ](https://www.youtube.com/watch?v=Bw06YAtNCBk) (Эржан оценил игрока как «среднего», но механику он описывает по описаниям игры).

| Тег | Что делает | Smite жмётся? | QSS (Живое серебро) | Cleanse (Очищение) |
|---|---|---|---|---|
| `root` обездвиживание | нельзя двигаться и делать рывки, можно бить и кастовать | да | снимает | снимает |
| `stun` оглушение | ничего нельзя | да | снимает | снимает |
| `airborne` подброс/отброс (в т.ч. хуки и любое насильное перемещение) | ничего нельзя | можно | **не снимает** | **не снимает** |
| `charm` очарование | идёшь к источнику | да | снимает | снимает |
| `taunt` провокация | идёшь к источнику и бьёшь его | да | снимает | снимает |
| `grounded` паралич | нельзя рывки/перемещения умениями | да | снимает | снимает |
| `silence` молчание | нельзя умения, можно автоатаки | да | снимает | снимает |
| `blind` ослепление | автоатаки не наносят урон | да | снимает | снимает |
| `polymorph` превращение | можно только ходить | да | снимает | снимает |
| `fear` страх | бежишь от источника | да | снимает | снимает |
| `suppression` подавление | ничего, даже Smite | **нет** | снимает | **не снимает** |
| особые | ульта Ambessa (подброс + подавление, QSS не помогает), клетка Camille (ландшафт), ульта Mordekaiser (не снимается, но блокируется банши/щитом Morgana/ультой Olaf или QSS/Cleanse **до** каста), дым Graves (ограничение обзора) | | | |

Защита от контроля «до попадания»: эффект банши (Корона королевы — маги, Грань ночи — AD, зачарование сапог — саппорт на союзника), Чёрный щит Morgana.
→ **Для ИИ:** `hard_cc_count` (stun/airborne/suppression/charm/taunt/fear), `cc_reliability` (point-and-click > skillshot), `cc_cleansable` (airborne и suppression — «надёжный» контроль против QSS-кэрри). Против кэрри с QSS ценятся `airborne`/`suppression`.

### 11.2 Урон
Три типа: физический (броня), магический (магрез), **чистый** (игнорирует защиту и даже Exhaust). Теги: `dmg_ap`, `dmg_ad`, `dmg_true`, `dmg_percent_hp`, профиль `burst | sustained | poke`.
**Нюанс WR:** у AP нет отдельного предмета на % пробития магреза — пик силы мага против магреза только при полном билде (Горыныч). Это аргумент к П22: «full AP против магреза хуже, чем full AD против брони».

### 11.3 Минимальный набор тегов на чемпа (чтобы работали правила П18–П33)
`roles[]`, `flex_roles[]`, `blindability`, `power_curve[3]`, `direction`, `archetype_weights{engage,disengage,poke,pick,split,protect,dive,zone}`, `frontline (0/0.6/1)`, `engage_tool`, `peel`, `disengage`, `waveclear`, `side_lane_1v1`, `cc_types[]`, `hard_cc_count`, `cc_reliability`, `dmg_ap/ad/true`, `dmg_profile`, `mobility`, `range (melee/short/long)`, `self_heal / team_heal`, `shields`, `anti_heal_need`, `tank_shred`, `needs_partner_cc`, `neutrality`, `needs_push`, `anti_dive`, `ult_combo_tags[]`.
Теги «вход в бой» (`engage`), «отбрасывание» (`airborne`/`displacement`), «контроль» (`cc_types`) из просьбы Эржана — это и есть эти поля.

---

## 12. Как собрать всё в одну формулу (предложение)

```
pick_score(c) =
    0.30 * meta_power(c)                    // твой новый тир-лист, не сайтовый
  + 0.20 * player_mastery(c)                // П31
  + 0.15 * lane_matchup(c)                  // с shrinkage (П3), вес по роли (П31)
  + 0.15 * comp_fit(c)                      // гигиена П22–П25 + синергии П27
  + 0.10 * comp_vs_enemy(c)                 // архетипы П18, непрямые контры П21
  + 0.10 * draft_position_fit(c)            // П1–П9 (слепость рано, контрпик поздно)
  − red_flag_penalties                      // П33
  [Fearless: + λ*deny − μ*future]           // П34–П36

ban_score(x) =
    P(enemy picks x)  * threat(x)           // П14 — 0, если x нет в пуле врага
  + protect_value(x)                        // П15
  − (open_OP == 2 && один из них) штраф     // П12
```
Каждое слагаемое = одна строка в объяснении «почему» («+0.12: у врага 3 танка, а у нас пока только AD → нужен AP»).

---

## 13. Чего я НЕ смог получить (честно)
- **Diamondprox:** по Wild Rift видео не нашёл (память проекта говорит то же). Нашёл только его русский ко-стрим LEC FNC vs G2. Автосубтитры там очень плохие, взял одну мысль (Volibear без мида с контролем). Его остальные видео не смотрел.
- **Caedrel:** 3 видео (клипы со стримов), полноценного «гайда по драфту» у него нет — это разборы на стримах.
- **YouTube ограничил скачивание** (HTTP 429) на части видео: quach «The Art of Fearless Draft» (AlHiRUPu1Bc), LS «MTG colors» (T5MFmezx5ow), Coach Curtis «Teamcomps» (Kz2XSYBpFYY, 84 мин) — **не прочитаны**. Coach Curtis «Drafting Fundamentals» прочитан **частично** (субтитры обрезались примерно на 2/3).
- **Reddit** напрямую не открывал: поиск выдал не Reddit, а гайды. Dotesports (статья с цитатами тренеров про Fearless) отдал 403 — использованы только выдержки из поиска.
- **Формат WRL (про-лиги WR):** число банов и Fearless — **не подтвердил**. Текущее число банов в рейтинге WR (3 или 5) — **не подтвердил**: свежего официального источника нет.
- **Средняя длина игры WR, респауны драконов** — не нашёл.
- Таблицы «архетип бьёт архетип» у разных авторов **противоречат друг другу**, поэтому веса в П18 должны быть маленькими и подкручиваться.
- Все числовые веса — **мои предложения**, не из источников.

---

## 14. Источники

### Видео (прочитаны субтитры)
1. Caedrel Clips — *Caedrel's In-Depth Explanation On How Teams Draft In Pro Play (Worlds 2023)* — https://www.youtube.com/watch?v=RDi3NC6mhrw
2. Caedrel Clips — *Caedrel In-Depth Explanation On How Drafting & Meta Works ft. Paint* — https://www.youtube.com/watch?v=Dadq90GL9r4
3. Caedrel Clips — *Caedrel's Detailed Draft Analysis & Mock Drafts For T1 VS JDG* — https://www.youtube.com/watch?v=uvr0LnZ7i_E
4. LS — *How I Analyze Drafts | Full Draft Analysis | C9 vs EG* — https://www.youtube.com/watch?v=asA77GBD7NY
5. Coach Curtis — *DRAFTING FUNDAMENTALS – Everything On Drafting For All Levels* (частично) — https://www.youtube.com/watch?v=l0cEU0W8DD8
6. quach — *League of Legends – The Art of Drafting (Competitive Guide)* — https://www.youtube.com/watch?v=chy1-iWqoUQ
7. MachineLoLing — *The math behind who should pick first in draft* — https://www.youtube.com/watch?v=j7tOMY-HAsk
8. Medica (тренер PCS) — *Fearless Draft, How, What, and Why!* — https://www.youtube.com/watch?v=ae3L1Hf6Qng
9. Coach Rogue (экс-про, 7 лет) — *The Champion Select Secrets ONLY PRO Players Know!* — https://www.youtube.com/watch?v=X9CUp5a-uIM
10. Izento — *All LoL Team Compositions Explained* — https://www.youtube.com/watch?v=6Zi69XoGwN0
11. **[WR]** talanwr — *How To Draft In Wild Rift: Challenger guide* — https://www.youtube.com/watch?v=67redejnpPA
12. **[WR]** talanwr — *Does Draft Matter in Wild Rift plus Draft Guide* — https://www.youtube.com/watch?v=WIYuI8vEO0E
13. **[WR, RU]** Горыныч — *ГАЙД ПО МЕХАНИКАМ, ПРЕДМЕТАМ, КОНТРОЛЮ В ВАЙЛД РИФТ* — https://www.youtube.com/watch?v=Bw06YAtNCBk
14. **[RU]** Diamondprox — ко-стрим LEC FNC vs G2 (слабые автосубтитры) — https://www.youtube.com/watch?v=8gnz20LWNkQ

Субтитры 11–13 уже лежали в `d:\Flutter ERjanKG\research\youtube\txt\` (их отобрали раньше). 1–10 и 14 скачаны сейчас через yt-dlp.

### Найдены, но НЕ прочитаны (429 / слишком длинные)
- quach — *The Art of Fearless Draft* — https://www.youtube.com/watch?v=AlHiRUPu1Bc
- LS — *MTG Colors and Draft Identities + Mock Draft* — https://www.youtube.com/watch?v=T5MFmezx5ow
- Coach Curtis — *Understand Teamcomps Better Than 99% Of People (DRAFT GAP)* — https://www.youtube.com/watch?v=Kz2XSYBpFYY
- Zernos — *Coaching How to Draft for Competitive/Clash* — https://www.youtube.com/watch?v=oIqpm7kdirw
- LS — *Draft Kingdom* (серия) — https://www.youtube.com/watch?v=bLRPjFacrf8

### Статьи
- LoL Wiki — Tournament draft (порядок, Fearless hard/soft) — https://wiki.leagueoflegends.com/en-us/Tournament_draft
- Dignitas — The Five Team Compositions — https://dignitas.gg/articles/the-five-team-compositions-of-league-of-legends
- Boostroom — How to Draft in Wild Rift — https://boostroom.com/blog/how-to-draft-in-wild-rift-team-comps-that-win-more-games
- The Spike — Fearless Draft guide — https://www.thespike.gg/league-of-legends/beginner-guides/fearless-draft-guide
- Dotesports — Coaches from five regions on Fearless (403, только выдержки) — https://dotesports.com/league-of-legends/news/coaches-from-five-regions-explain-how-fearless-draft-transformed-lol-esports
- LoL Esports — Fearless draft takes over 2025 — https://lolesports.com/news/fearless-draft-takes-over-2025
- GameHaus — LS color theory — https://thegamehaus.com/league-of-legends/cloud9/a-quick-explanation-of-ls-color-theory-in-league-of-legends-drafts/2022/02/10/
- Riot Support — Wild Rift champ select — https://support.riotgames.com/en-us/wild-rift/gameplay/champ-select
- Comicbook (2021) — Wild Rift bans — https://comicbook.com/gaming/news/league-of-legends-wild-rift-champion-bans
- wr-meta.com — Wild Rift timing map — https://wr-meta.com/timing-map/
- riftpatchnotes — Baron Nashor (WR) — https://www.riftpatchnotes.com/unit/baron-nashor
- Yahoo — How to Wild Rift: team compositions — https://malaysia.news.yahoo.com/wild-rift-understanding-team-compositions-035506984.html
