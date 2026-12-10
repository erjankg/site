# app-1651-1715: recovered sources

Source: artifact 6f6ce8b3-…, `index.html` v43 (version 1794866689-716e), read_file tool-lines 1651–1714.

## Where the range starts and ends
- **1651 → 1652:** the end of `kx` (ItemPage), `yx` (RunesPage), `vx` (RunePage). Already recovered by items-1620-1665, so not repeated here.
- **Damage-calc data:** `const xx="20261019",Sx=[…]` starts in tool-line **1652**, right after `vx`. It ends in **1708** with `…Zyra…src:"real"}],wl={wrDate:xx,champs:Sx}`. Order is alphabetical by `dd`: Aatrox 10002 … Zyra 10063 (Vex is around 1700, Yunara/Yuumi around 1705, Zilean/Zoe/Zyra around 1707–1708). Not transcribed: there is a DATA stub plus types.
  Record shape: `{dd,id,ru,en,rng,roles[],ad_b,ad_g,hp_b,hp_g,ar_b,ar_g,mr_b,mr_g,mp_b,mp_g,res,hpr_b,hpr_g,mpr_b,mpr_g,as_b,as_g,ms,meta:{tier,wr,pr,role},abils:[{k,name,ru,dt,cd[],ranks:[{base,ad,bad,ap,thp,ohp,approx?,more?:[{dt,…}]}],ct?,mp?[],onHit?,fx?{msSlow,msBonus,asBonus,shield,critDmg,manaRestore,duration…},cc?{charm,stun,root…}}],src:"real"}`.
- **1708–1714:** app code, all of it recovered.
- **End:** line 1714 ends with `…,Yx={magic:"магический"`. `Yx` itself is completed in app-1715-1745 (`DMG_TYPE_LABELS`). The `Fx` just before it is here.

## Files (`src/…`)
| File | What it holds | Min names |
|---|---|---|
| data/calcChampions.ts | Types + DATA stub for the calc champion array, `calcData` wrapper | xx, Sx (DATA), wl |
| lib/calcFormulas.ts | statAtLevel, cdWithHaste, effective resist / multiplier, crit mult, AS cap 3, heal (ls/sv/omni, aoe ÷3), `computeStats`, amp product, `rankAtLevel`, `abilityUnlocked`, component damage (labels "База умения", "от силы атаки"…, on-hit "Он-хит", named on-hits keep the max), `abilityDamage` (with `more` → "N-е попадание · …"), `autoAttackHit`, `autoAttackAvg`, `sumItemStats` (pen%/tenacity multiplicative) | na, k5, Rm, Bm, Px, Rx, Bx, kl, Ex, y5, v5, Md, Td, Id, x5, Xi |
| components/FullStats.tsx | 21-row stat sheet (list or `cells` grid), resource labels | Cd, Mx |
| components/PatchLine.tsx | stat-word colouring, `splitChange` ("7.3a: Label 60 → 70", inverted for КД/cost/cast time), DirIcon (ArrowUp/Down/Right), PatchLine | Tx, Ix, Ui, Cx, Ji, S5, P5, R5 |
| components/BeforeAfterModal.tsx | "…: до и после" portal modal, Esc closes, Δ% by first number, "Посчитать комбо в калькуляторе" | B5 |
| data/calcLookups.ts | calc champ by normalised dd, item by EN, `fc` alias, lane normalisation, RU role → key | Dx, Nx, Gx, Lx, Em, Hx |
| champion/ChampionPage.tsx | Champion page: header (fav star, patch link, tags), sticky tab bar with icon BackLink, 6 tabs, Role/Rank segmented controls, 4 metrics with ▲▼ deltas, TierMove, tab position/style toggles, patches tab, aside | jx, zx, o0, jo (Metric), Xx (TierMove) |
| champion/RanksPanel.tsx | "По рангам" aside with Calculator / Users / Swords icon buttons | Ux |
| champion/BuildTab.tsx | "Сборка" tab: guide footnote, item rows (Старт/Ядро/Ботинки/Полная сборка), runes & spells, skill order grid | Jx, Rs, Qx, Vx, zo, Ox, Wx |
| champion/ccLabels.ts | CC labels (app-1715-1745's AbilitiesTab already imports `./ccLabels`) | Fx |

All files pass an esbuild TSX syntax check. Types are loose (`any` is used where the source data has no type).

## Brief vs. reality
- The tabs are **Сборка / Умения / Статы / Контры / Гайды / Патчи**, with values `build, abilities, overview, counters, guides, patches`. The default is `build`. There is no "Обзор"/"Контрпики" tab.
- Tab icons: Package, Sparkles, ChartColumn, Swords, BookOpen, ScrollText.
- localStorage: `wr-ctab-pos` (`top` = "Под именем" | `below` = "Под цифрами") and `wr-ctab-style` (`icons` | `text`), both through `Rd`.
- The back button is `kc` (BackLink, which reads `history.state.wr` through `xr`). Both are **already recovered** in items-1620-1665 (`src/components/BackLink.tsx`, `src/lib/historyDepth.ts`). No separate BackBtn is defined in this range.
- The Stats tab (`n8`), sticky LevelSlider (`eo`), AbilitiesTab (`qx`) and CountersTab (`t8`) are defined in app-1715-1745 / ui-1352-1460. Only `Cd` (FullStats) is defined here.
- Rank default is `"diamond_plus"`.

## External deps (defined outside this range)
`r`/`b` (React), `ra` (createPortal), `E` (cn), `Z` Button, `q` Panel/Card, `bl` EmptyState, `Xe` SegmentedControl, `Qt` TierBadge, `Lt` WinRate, `qa` RoleIcon, `hc` RankIcon, `Ie` ChampAvatar, `be` GameIcon, `Ir` PatchBadge, `kc` BackLink, `gc` rank option, `Rd` useLocalStorageString, `cn` StatIcon, `Se` champions by id, `Ha` role labels, `Cr` ranks, `po` tier rows by rank, `_s` previous snapshot date, `Ca` patch log (`range`), `zp` getPatchChange, `Ks` change type labels, `fc` champion details, `va` sorted items, `E5`/`Lr`/`M5` (app-1715-1745 `champion/shared.tsx`), `qx`/`n8`/`t8` (app-1715-1745). Icons: dl ArrowUp, ll ArrowDown, Hg ArrowRight, In X, Wp Package, Dt Sparkles, Jp ChartColumn, Ka Swords, C2 BookOpen, Yp ScrollText, sw Star, Up Calculator, yt Users.

## Import-path mismatches to align
- app-1715-1745 `StatsTab` imports `{On, Bt, Dx, kl, na}` from `@/data/champStats`. Here `Dx` lives in `data/calcLookups.ts` (as `CALC_BY_KEY`), and `kl`/`na` live in `lib/calcFormulas.ts` (`computeStats`/`statAtLevel`). It also imports `StatSheet` from `@/components/StatSheet`; here that is `FullStats`.
- app-1715-1745 `CountersTab` imports `normalizeLane` (Em) from `@/data/roles`. Here it is in `data/calcLookups.ts`.
- app-1758-1770 `Shell` imports `ChampionPage` from `@/features/champion/ChampionPage`. Here the file is `src/champion/ChampionPage.tsx`.
- app-1745-1758 uses `Xi, kl, na, y5, v5, k5, Td, Id, x5, Cd, wl`. They are all here, under their readable names.

## Unclear
- The `tcur`, `tmiss`, `flat`, `applyOnHit`, `canCrit` and `aoe` fields are read by the formulas but did not show up in the sampled data rows. They may appear in rows I did not read.
- The `tierRows` row fields `prevWr`/`prevPr`/`prevBr`/`prevTier` are inferred from usage.
