# Матчапы, связки, контры, анти-щит, архетипы (2026-12-20)

Данные для драфтера: `matchups-setups.json`. Здесь коротко, что внутри и чему верить.

| Раздел | Записей | Что подтверждено |
|---|---|---|
| matchups | 276 | 213 с источником, 63 вывод |
| setups | 96 | 31 с источником, 65 вывод |
| setupCounters | 13 | 12 по текстам умений, предметов и статьям; правило про Олафа вывод |
| antiShield | 9 предметов, 144 чемпиона по группам, 9 правил | предметы из нашего слепка; раскладка чемпионов в основном вывод |
| archetypes | 8 | кто кого бьёт: Dignitas, BoostRoom, Reddit; примеры чемпионов вывод |

**Как читать `basis`.** `sourced`: источник называет факт или направление. `inferred`: вывод из умений WR или общих знаний LoL. У большинства матчапов источник подтверждает только, КТО выигрывает; объяснение «почему» выведено из умений (`sourceCovers`). Важность 1–3 везде экспертная.

## Главное

1. **Олаф против контроля.** Иммунитет в WR длится 4 секунды и держится только попаданиями. Чем меньше враги опасны без контроля, тем он лучше. Nautilus + Nunu + Shen подходят идеально: урона мало, броня не спасает от чистого урона E. 1 на 2 реально; **1 на 3 источниками не подтверждено**. Зона Шена гасит автоатаки.
2. **Подбросы сильнее станов.** Живое серебро и Ятаган нельзя нажать в подбросе, Микаэль его не снимает. Поэтому Rell, Malphite, Alistar, Yasuo надёжнее против предметов, чем рут и стан.
3. **Анти-щита в WR два предмета:** Змеиный клык (AD) и Трезубец океанид (AP). Дешёвого компонента нет. Антихил есть у всех и начинается с 40% за компонент, поэтому щиты законтрить труднее, чем хил.
4. **Когда нужен анти-щит:** щит лежит на том, кого надо убить (Лулу + Джинкс). Ради одного танка не покупать.
5. **Ломают щиты без предмета:** Rell Q и Renekton W на ярости.
6. **Патч 8.0 (по PBE-обзору)** ослабляет Клык и Шипы: танк больше не вешает раны своим уроном. Хил и щиты подорожают в драфте.
7. **Круг архетипов:** вход бьёт поук, поук бьёт дизенгейдж, дизенгейдж бьёт вход. Отлов бьёт сплит, сплит бьёт поук.

## Где источники спорят

- **Камилла против Галио.** Пример из задания, но ПК-статистика около 50/50. Оставлено с важностью 1, жёстким контрпиком не считать.
- **Сетт и Клык.** talanwr считает его щитовым, Royal прямо говорит не покупать Клык против Сетта.
- **wildriftcounter.com** иногда указывает пару в обе стороны. Такие пары помечены `conflict`, важность снижена. Ещё 35 пар убраны совсем.
- **Релл + Владимир, Релл + Аатрокс:** статей про них не нашлось, основание только механика.

## Источники

**Wild Rift**
- talanwr, гайды по драфту: https://www.youtube.com/watch?v=67redejnpPA , https://www.youtube.com/watch?v=WIYuI8vEO0E
- Royal, все предметы: https://www.youtube.com/watch?v=kRfyuCKkF7A
- WCL, соло-очередь: https://www.youtube.com/watch?v=PktKgC6VQxs
- personazh, 9 правил лесника: https://www.youtube.com/watch?v=CyX46haeqp0
- Горыныч, механики и контроль: https://www.youtube.com/watch?v=Bw06YAtNCBk
- Ampersand-Amp, предметы 8.0 (PBE): https://www.youtube.com/watch?v=rQMb0drzp8o
- Reddit r/wildrift: составы https://reddit.com/r/wildrift/comments/16l4ve6/ , контрпики https://reddit.com/r/wildrift/comments/ut7xf1/ , против Влада https://reddit.com/r/wildrift/comments/1ybptv7/ , Клык на Сенне https://reddit.com/r/wildrift/comments/1nr8v9x/ , анти-щит https://reddit.com/r/wildrift/comments/1o4y5rg/ , предметы https://reddit.com/r/wildrift/comments/1paletk/ , дальние на топе https://reddit.com/r/wildrift/comments/1khifd4/ , антихил https://reddit.com/r/wildrift/comments/pffy10/
- Дуо и связки: https://www.pocketgamer.com/wild-rift/the-best-duo-champions-and-champion-synergies-in-league-of-legends-wild-rift , https://gamersdecide.com/articles/lol-wild-rift-best-duos
- Драфт: https://boostroom.com/blog/how-to-draft-in-wild-rift-team-comps-that-win-more-games
- Пары контрпиков (наш `counters.json`): https://wildriftcounter.com , https://www.wildriftfire.com

**ПК LoL, общие принципы**
- https://dignitas.gg/articles/the-five-team-compositions-of-league-of-legends
- https://dignitas.gg/articles/countering-engages-a-quick-guide-on-countering-engage-champions

**Наши данные:** `data-pipeline/abilities.json`, `abilities-en.json`, `patch-snapshot/items.json`.

**Только по выдаче поиска, страницы не открыты:** Lolalytics и Mobalytics (Камилла и Галио), Sportskeeda (Релл + Самира), Dunia Games (Алистар + Ясуо), GamingOnPhone (Амуму + Орианна).

## Чего не хватает

- Новых видео: YouTube отвечал 429, использованы только субтитры с диска. Caedrel, LS и Diamondprox разобраны в соседних файлах, здесь не использованы.
- Reddit: поиск по Олафу, саппортам и Моргане не ответил.
- wildriftcore.com закрыт проверкой на бота, не обходили.
- Связки и важность не сверены с нашей статистикой напарников и матчапов Tencent. Это лучший следующий шаг: она подтвердит или снимет пометку `inferred`.
