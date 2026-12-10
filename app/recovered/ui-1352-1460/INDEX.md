# ui-1352-1460 — recovered from bundle v43, lines 1352–1460

## Boundary with span-956-1352
Lines 1352–1353 hold `cw, dt, Ha, uw, ca, ma, Se, mw, Kp, hw, gw, qa, Ie, Zg, Aw (tile looks), Yu (draft slot "Выбирают…"/"Пик N")`.
These were already recovered by **span-956-1352** (`data/roles.ts`, `data/champions.ts`, `components/ChampionIcon.tsx`,
`RoleIcon.tsx`, `ChampAvatar.tsx`, `ChampLink.tsx`, `DraftPickSlot.tsx`, `lib/normalizeSearch.ts`, `lib/tileLooks.ts`), so they are
NOT duplicated here. This folder starts at `Xe` (SegmentedControl) and imports those modules by their sibling paths.

## Bundle map (what is where)
| Lines | Content | Recovered? |
|---|---|---|
| 1352–1353 | champion roster tail + Yu etc. | in span-956-1352 |
| 1353–1354 | Xe, ue/Zt/Zs, stat SVG icons, variant icon tables, $u | yes |
| 1355–1363 | **sonner** (npm lib; l3 = Toaster, da = toast store) | skipped (lib) |
| 1363–1401 | `d3` date + `p3` tier stats array → `_g` | DATA stub (`data/tierStats.ts`) |
| 1401–1410 | `c3` + `u3` previous snapshot rows → `m3` | DATA stub |
| 1410–1419 | `h3` + `g3` WR history rows → `A3` | DATA stub |
| 1419–1432 | `f3` base stats (Aatrox..Zyra) → `b3` | DATA stub (`data/baseStats.ts`) |
| 1432 | Cr, w3, $g, k3, a0, Dr, y3, ur, eA, _s, po, yr | yes (`data/winrates.ts`) |
| 1432–1434 | radix compose-refs / Slot ($s, gd, nA), cva (P3, tm, rm) | skipped (lib) |
| 1434–1435 | R3/Z Button, tA Input, Jt SearchField, Ad FilterChip | yes |
| 1435–1436 | radix primitives/Switch (_e, co, Jr, rA, sA, Nr, qp, ba, oA, lA…) | skipped (lib) |
| 1436 | L3 Switch wrapper | yes |
| 1436–1438 | radix Slider (AA, yA, vA, xA… → $p/ec/ac/nc) | skipped (lib) |
| 1438 | eo LevelSlider, Gi LabeledSlider | yes |
| 1438–1446 | radix DismissableLayer, floating-ui, Popper, Portal, Presence, VisuallyHidden | skipped (lib) |
| 1446–1448 | radix Tooltip (e5, C6, n5, t5, G6, r5, j6…) | skipped (lib) |
| 1448 | F6 TooltipProvider, Y6 TooltipContent, q Panel, wa SectionHeader, K6/Qt TierBadge, q6/Z6 RoleTag | yes |
| 1449 | Lt, _6, bm, Sd, $6 Rail, bl, ey, ay Toaster config | yes |
| 1449–1451 | ny stat catalog, ty, ry, mc, i5 | yes (full) |
| 1451 | cn StatIcon, sy, oy/hc RankIcon, iy/wm/gc, ly, dy, l5, Pd, py, d5, cy, Ac, p5, c5/uy/On/my/km/Bt/hy, si, u5, gy, Ay, ym, fy | yes |
| 1451–1458 | by/s0/wy site-map config, ky SiteMapPage, yy DeviceMock | yes |
| 1458 | Rd useLocalStorageString | yes |
| 1458–1460+ | vy (Aatrox), xy (Ahri), Sy (Akali)… champion detail objects (continue past 1460) | DATA stub (`data/championAbilities.ts`) |

## Files
- `src/components/SegmentedControl.tsx` — **Xe** radiogroup with sliding pill, arrow-key nav.
- `src/icons/SvgBase.tsx` — **ue** base svg, **Zt** (lucide with strokeWidth 2), **Zs** (solid props).
- `src/icons/statIcons.tsx` — **fw** hsp, **bw** mr, **ww** as, **kw** range, **yw** crit, **vw** critdmg, **xw** mana, **Sw** manaregen, **Pw** tenacity, **Rw** energy, **Gw** hpregen, **Iw** gold.
- `src/icons/statIconVariants.tsx` — variant glyph tables **Bw** (ms), **Ew** (hp), **Mw** (ls), **Tw** (omni); path consts **$l, Ku, e0, Ps, md**, **ls** drop path fn; **qu**, **Cw** = `"wr-stat-variant3"`, **Zu** defaults, **Dw** current, **_u/Nw** listeners/subscribe, **No** variant icon factory.
- `src/icons/statIconMap.ts` — **$u** stat key → icon.
- `src/data/tierStats.ts` — **d3, p3(DATA), _g, c3, u3(DATA), m3, h3, g3(DATA), A3** + `TierStatRow` shape.
- `src/data/baseStats.ts` — **f3(DATA), b3** + `BaseStatsRecord` shape.
- `src/data/winrates.ts` — **Cr** ranks, **w3, $g, k3, a0, Dr, y3, ur, eA, _s, po** (getWinrateRows), **yr** = 0.5.
- `src/components/ui/button.tsx` — **R3** buttonVariants, **Z** Button.
- `src/components/ui/input.tsx` — **tA** Input.
- `src/components/SearchField.tsx` — **Jt** ("Очистить поиск", `/` kbd).
- `src/components/FilterChip.tsx` — **Ad**.
- `src/components/ui/switch.tsx` — **L3**.
- `src/components/LevelSlider.tsx` — **eo** (1..15, ticks). `src/components/LabeledSlider.tsx` — **Gi**.
- `src/components/ui/tooltip.tsx` — **F6** Provider, **Y6** Content.
- `src/components/Panel.tsx` — **q**. `SectionHeader.tsx` — **wa**. `TierBadge.tsx` — **K6, Qt**. `RoleTag.tsx` — **q6, Z6**.
- `src/components/WinRateValue.tsx` — **Lt**. `TrendDelta.tsx` — **_6**. `RatioBar.tsx` — **bm**.
- `src/nav/sections.ts` — **Sd**. `src/nav/Rail.tsx` — **$6** (expanded/compact/mini).
- `src/components/EmptyState.tsx` — **bl**. `Skeleton.tsx` — **ey**. `AppToaster.tsx` — **ay**.
- `src/data/statCatalog.ts` — **ny** (full), **ty, ry, mc, i5**.
- `src/components/StatIcon.tsx` — **cn** (component!). `StatLine.tsx` — **sy**.
- `src/components/RankIcon.tsx` — **oy, hc**. `rankOption.tsx` — **iy, wm, gc**.
- `src/tables/winrateTableConfig.ts` — **ly, dy, l5, Pd**. `WinrateRow.tsx` — **py**. `WinrateTable.tsx` — **cy**.
- `src/tables/usePinnedRow.ts` — **d5**. `RoleFilter.tsx` — **Ac**. `FilterBar.tsx` — **p5**.
- `src/data/champBaseStats.ts` — **c5, uy, On, my, km, Bt, hy**.
- `src/tables/statsTableConfig.ts` — **si, u5**. `StatsRow.tsx` — **gy**. `StatsTable.tsx` — **Ay**. `SortHeaderButton.tsx` — **ym**. `GrowthTip.tsx` — **fy**.
- `src/sitemap/siteMapConfig.ts` — **by, s0, wy**. `SiteMapPage.tsx` — **ky**. `DeviceMock.tsx` — **yy**.
- `src/hooks/useLocalStorageString.ts` — **Rd**.
- `src/data/championAbilities.ts` — **vy, xy, Sy…** (DATA) + `ChampionDetail` shape.

## External dependencies (min names used here, defined outside 1352–1460)
- `E` → `cn` from `@/lib/utils` (clsx+tailwind-merge; `Tg` = clsx used by cva).
- `b` React, `r` react/jsx-runtime, `ra`/`Sg` react-dom.
- From span-956-1352: `Se` CHAMPION_BY_ID, `ma` CHAMPIONS, `dt` ROLES, `Ha` ROLE_LABEL, `qa` RoleIcon, `Zg` ChampLink, `Kp`, `Ie`.
- Lucide (per span-956-1352/lucide-used.txt): `Wu` Sword, `Dt` Sparkles, `aw` Shield, `U2` Hourglass, `$2` Search, `In` X,
  `dl` ArrowUp, `ll` ArrowDown, `Op` Minus, `jg` ChevronsUpDown, `Hg` ArrowRight, `yt` Users, `Yg` Percent, `Jp` ChartColumn,
  `Vg` ListOrdered, `Wp` Package, `Jg` Hexagon, `Up` Calculator, `Ka` Swords, `Og` Map, `Ni` Radio, `Yp` ScrollText,
  `Kg` Trophy, `pl` UserPlus, `cd` CircleUser, `Ou` Settings, `tw` Smartphone, `ow` Tablet, `K2` Monitor.
- `Hp` — haptic tick on slider change (imported as `@/lib/haptic` → `haptic`; location unknown).
- `B4` — rank icon URL map (imported as `@/data/rankIcons` → `RANK_ICON_URLS`).
- `l3` — sonner Toaster (lib, lines 1355–1363).
- Radix: `$s` Slot, Switch Root/Thumb (`pA`/`G3`), Slider (`$p, ec, ac, nc`), Tooltip (`O6`, `W6` Portal, `o5` Content).

## Unclear / notes
- `Dw` (current stat-glyph variants) is `let` but never reassigned inside this range; the setter / picker UI (if any) is elsewhere or was dead lab code. `_u` listeners are therefore never fired from here.
- `cn` StatIcon has an unused `useState(0)` pair; kept as a bare `useState(0)` call to preserve hook order.
- `winrates.ts`: `eA.dates.map(...)` is a discarded expression in the bundle — kept. `_s` (prev snapshot "DD.MM") is exported but unused in this range.
- `StatsTable` (`Ay`) reads `h.current` (level ref) as a no-op inside the tip handler — kept as a comment-marked no-op.
- Sort-icon semantics: active desc → ArrowDown, active asc → ArrowUp, inactive → ChevronsUpDown 40% opacity.
- SiteMapPage `go()` is the mock navigator; "champion" always maps to `"champion-Thresh"`.
- Lines 1439–1448 were read in full and are library code only (radix DismissableLayer, floating-ui core/dom/react, Popper, Portal, Presence, VisuallyHidden, Tooltip), apart from the app wrappers at the end of 1448.
- Sonner lines 1356–1361 were not read (library). Lines 1363–1432 were sampled only at the edges (1363, 1400–1402, 1405, 1410, 1416, 1419–1421, 1432) to find where each data block starts and ends.
