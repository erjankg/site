# PRO-WILDRIFT — дизайн-система (черновик на выбор)

```bash
npm install
npm run dev            # http://localhost:5173
npm run build:single   # один index.html (dist-single/)
```

- `src/styles/tokens.css` — ВСЕ токены: поверхности, текст, акцент, цвета данных (WR, тиры, роли, команды),
  шрифты, отступы, радиусы, тени, движение. Три материала: графит (по умолчанию), тёмное стекло, светлое стекло
  (`html[data-material]`), два акцента (`html[data-accent]`).
- `src/components/ui/` — библиотека: button, input/SearchField, segmented, chip, switch, slider, tooltip,
  panel/SectionHeader, data (TierBadge, RoleTag, WinRate, Delta, Sparkline, MiniBar, Kpi), champ (ChampAvatar,
  ChampCell, ChampTile, PickSlotView), rail, feedback (EmptyState, Spinner, Skeleton, Toaster, Kbd).
- `src/pages/DesignSystem.tsx` — живая витрина; `src/pages/WinRateTable.tsx` — таблица на реальных данных.
- Данные (копии из erjankg/site/data-pipeline): `src/data/raw/` — drafter-champions, wr-stats, base-stats.
- Драфтер (src/draft, src/components/*Grid/TeamColumn/StatusBar/ConfirmBar) лежит здесь же — переедет в оболочку.

## Иконки статов
`node tools/fetch-stat-icons.mjs` — скачает иконки (riftgg + LoL Wiki) в `public/icons/stats/` и сделает
`public/icons/stats/compare.html` для выбора стиля. Стиль переключается `ICON_SET` в `src/components/ui/stat.tsx`.
Сайт берёт ЛОКАЛЬНЫЕ копии; чужой CDN — только запасной вариант.

## Нажатие кнопок
Без scale (он мылит текст и даёт рывок). Варианты — `html[data-press]`: края (по умолчанию) / still / nudge. См. `.press` в `src/index.css`.
