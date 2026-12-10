# app-1715-1745: recovered sources

Source: artifact 6f6ce8b3-…, `index.html`, tool lines 1715–1744 (the next agent starts at 1745).

## Where the range starts and ends
- **Start (1715):** there is no damage-calc champion data `{dd,id,ru,en,…,src:"real"}` in this range. It ends before line 1714.
  Line 1714 already holds champion-page app code (runes/spells card, `zo` item row, `Ox`/`Wx` skill order, `Fx` CC labels).
  Line 1715 opens in the middle of `Yx` (dmg type labels): `,physical:"физический",true:"чистый"}`. The head `Yx={magic:"магический"` is at the end of line 1714.
- **Cut (end of 1744):** inside `E9` (ItemPickerModal), right after the footer:
  `…e&&r.jsx(Z,{size:"sm",variant:"ghost",onClick:()=>a(null),children:"Освободить слот"})]})]`
  What is still missing: the closers of the dialog `div`, the overlay `div`, and the 2nd argument of `ra.createPortal(…)` (I assumed `document.body`). These are at the start of 1745.

## Files (`src/…`)
| File | What it holds | Min names |
|---|---|---|
| champion/AbilitiesTab.tsx | «Умения» tab: level/rank/AP/bonus-AD sliders, ability cards, icon fallback, formula line | Yx (completed), Kx, qx, Zx, _x, $x, Mm |
| champion/StatsTab.tsx | «Статы» tab: in-game stat sheet, comparison with role average, Riot 1–3 profile + tags | e8, a8, n8 |
| champion/CountersTab.tsx | «Контры» tab: matchup winrates, wildriftcounter editorial | t8, Tm, Im |
| champion/shared.tsx | Footnote, EmptyCard, ISO date → DD.MM.YYYY | E5, Lr, M5 |
| data/map-geometry.json.ts | Contents of `data/map-geometry.json`. Everything is transcribed except **walls** (DATA marker) | r8 s8 o8(DATA) i8 l8 d8 p8 c8 u8 m8 h8 g8 A8 f8 b8 w8 |
| map/mapModel.ts | glob import of the geometry, mirror `gs`, fallback schema `T5`, normalize `v8`, `ze`, polyline helpers | k8 y8 gs T5 v8 ze x8 Cm Ia Dd S8 Hr |
| hooks/usePhonePortrait.ts | `(max-width: 599px) and (orientation: portrait)` hook, drives the map's lite mode | I5 |
| map/MapCanvas.tsx | Zoom/pan/pinch SVG map, `toMap`/`toClient` handle, onDown/onMove/onUp/onCancel, lite mode, +/-/«Вся карта» buttons | i0 l0 C5 d0 |
| map/MapBase.tsx | Base SVG layers (gradients `wr-ground/wr-river/wr-rock/wr-grain`, lanes, river, bases, walls, pits, fountains, plants, windZones, lane labels), team colours, structures, hexagon, camp colours, camp marker | Bs jt P8 D5 R8 B8 N5 |
| data/structures.json | Verified turret/nexus/inhib/deathTimer/minions/camps/epic data, patch 7.3f (**T8 transcribed in full**) | X8 = {E8 patch, M8 patchNote, T8 turrets, I8 nexusTurrets, C8 inhibitor, D8 nexus, N8 deathTimer, G8 minions, L8 camps, H8 epic, j8 sources, z8 notes} |
| data/map-economy.json | Demo economy data (camps/minions/epics/sources). The filename is my guess; in the bundle it is a direct import, not a glob | O8 = {U8, J8, Q8, V8} |
| map/economyModel.ts | Value/demo helpers, camp/epic/turret/inhib/nexus/death-timer models, waves, timeline marks, labels | W8 Sa yl Ve F8 $e Y8 Nd vl xt yc Gd K8 q8 Dm _t ln p0 Qe vc Z8 G5 _8 Es $8 Nm De Ms Ts L5 mr |
| map/EconomyMap.tsx | Map «Экономика» page: time bar (play, ×0.5/×1/×10/×30, marks), SVG layer (waves, plates, camps, pits, timers, rings), legend, «демо» badge, object panel with «Убит/Разрушена сейчас ↔ Вернуть», «Сейчас на карте», death-timer table | e9 a9 n9 Gm xc Sc t9 Lm c0 Xo r9 s9 H5 we qe o9 i9 l9 |
| pages/MapPage.tsx | Route `#map`, header + «Коуч карта →» (`location.hash="coach"`) | d9 |
| pages/ScreenDraftsPage.tsx | «Черновики экранов»: the full config of 12 screens, phone/PC wireframes | p9 c9 u9 m9 |
| pages/PatchPage.tsx | Patch page: type tiles, section filter, ★ filter, system card, expandable rows with PatchLine, «Сравнить до и после», links `#champion-X:patches`, `#item-X`, `#rune-X` | bn Hm jm h9 g9 A9 u0 f9 |
| components/TabBar.tsx | Generic role=tablist bar with a «в работе» dot (probably used by the calculator in 1745+) | b9 |
| calc/calcCatalog.ts | Calculator catalog: items/boots/keystones/dummies **in full**, lookup by img, price/stats | w9 k9 y9 v9 Ld x9 j5 Pc S9 |
| calc/ItemPickerModal.tsx | Item picker modal (portal z-80) + shop categories. **Cut at 1745** (see above) | P9 R9 B9 E9 |

## Dependencies outside the range (min name → my import name)
- Shared UI: `E` cn, `q` Card, `Z` Button, `wa` PageHeader, `Xe` Segmented, `eo` LevelSlider, `Gi` NumberSlider, `Jt` SearchInput, `Ie` ChampAvatar, `be` GameIcon, `cn` **StatIcon** (the min name collides with the usual `cn`, but here it is the stat icon component), `b5` RichText, `Cd` StatSheet, `ra` ReactDOM (createPortal).
- Radix slider: `$p` Root, `ec` Track, `ac` Range, `nc` Thumb. `Hp` is the tick/haptic called when the minute changes.
- Icons (lucide, exact names not established): `Vp`, `qs`, `Op`, `_2`, `Ci`, `Di`, `nw`, `N2`, `Fp`, `Ka`, `iw`, `D2`, `In`, `V2`, `Wg`.
- Data: `On`/`Bt` (base stats + stat at level), `Dx`, `kl`, `na` (full in-game stats), `Bg` (ability icons), `Fx` (CC labels, line 1714), `Ha` (role labels), `Em` (lane normalisation), `Se` (champ meta), `ma` (champion list), `va` (items), `on` (runes), `Mn` (item by id), `vt`/`mc` (stat keys/meta), `Ca` (patch-changes data), `Ks` (change type labels), `Ir` (change type icon).
- **Patch page:** `R5` (PatchLine, colours a detail line) and `B5` (before/after modal) are *used* in `f9` but *defined outside* this range. By the min-naming order (…b5, R5, B5, E5, M5, T5…) they come just before `E5`, so they are in line 1714 or earlier (the previous agent's range). "colorize" is presumably there too.

## What is unclear / not done
- `walls` (44 polygons `w1…w44`, min `o8`, lines ~1715–1720) are left as a DATA marker. To get identical rendering they must be transferred verbatim into `data/map-geometry.json`.
- The demo data filename (`O8`) is unknown. I named it `map-economy.json`.
- `MapCanvas`: inside `useImperativeHandle` the `svg` field is taken as `h.current` (verbatim). Pinch keeps the no-op `- 0 * _` terms exactly as in the build.
- Two dead expressions survive in the build verbatim (the result of `$e(ln.startingGold)` and the sources `filter/map`). I kept them in economyModel.ts.
- The `ra.createPortal` target in `E9` comes after the cut.
