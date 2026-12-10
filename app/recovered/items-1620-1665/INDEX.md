# items-1620-1665 — recovered from index.html v43, lines ~1620–1651

## Edges
- **Start (1620–1628):** tail of the per-champion detail records (…Yunara `Yv`, Yuumi `Kv`, Zed `qv`, Zeri `Zv`, Ziggs `_v`, Zilean `$v`, Zoe `ex`, Zyra `ax`). Not transcribed. The range ends with the map `fc={Aatrox:vy,…,Zyra:ax}` (in the tier code it is aliased `g5=fc`). Stub: `src/data/championDetails.ts`.
- **End (line 1651, mid-chunk):** damage-calc data starts at `const xx="20261019",Sx=[{dd:"Aatrox",id:"10002",ru:"Аатрокс",…,ad_b:62,…}]`. I stopped right before `xx`.
- Note: the item array is minified as **`nx`** and runes as **`tx`**. `va` is the *sorted* item list derived from them (`m5={items:nx,runes:tx}`).
- The code between the data and the edge is mostly the **tier-lists page** (sx…Pm), then items/runes pages. All of it is recovered.

## Data
| File | What | Min names |
|---|---|---|
| `src/data/raw/catalog.json` | **Full transcription**: `{"items":[213],"runes":[55]}`, in source order, all fields incl. `cat`/`catInferred` (manual recategorisation). Checked: parses, ids are unique, `!0/!1/3e3` converted to JSON. | `nx`, `tx` |
| `src/data/catalog.ts` | Types + `catalog`, `items` (sorted by usedN desc, then `ru` with localeCompare "ru"), `runes`, `itemsById`, `runesById`, `BUILDS_TOTAL=140` | `m5`, `va`, `on`, `Mn`, `Bd`, `vm` |
| `src/data/itemCategories.ts` | Category tabs (label/short) + category labels for the item page | `rx`, `xm` |
| `src/data/statFormatters.ts` | Stat key → {stat icon id, formatter} | `vt` |
| `src/data/runeTrees.ts` | Rune trees ru/colors | `at` |
| `src/data/tiers.ts` | `TIERS` list, `tierDelta` | `Ht`, `h5` |
| `src/data/championDetails.ts` | Type stub + note for the `fc` map | `fc`/`g5` |
| `_raw/p01..p04.txt` | Exact source slices used to build catalog.json (for provenance; can be deleted) | — |

## Code
| File | What | Min |
|---|---|---|
| `src/pages/TierListsPage.tsx` | #tiers page, modes meta/mine/items/runes, view in localStorage `wr-tier-view` | `sx` |
| `src/components/tiers/MetaTierList.tsx` | Meta tiers by role/rank, sticky "selected champ" bar, grid/list | `ix` |
| `src/components/tiers/BuildPreview.tsx` | First rune + 3 core items | `lx` |
| `src/components/tiers/TierListRow.tsx` | List-view row (+ spell names map) | `dx`, `ox` |
| `src/components/tiers/TierDeltaBadge.tsx` | ▲/▼/NEW badge | `Ed` |
| `src/components/tiers/TierRows.tsx` | Tier rows container + row | `bc`, `wc` |
| `src/components/tiers/MyTierList.tsx` | Your own tier list: per-role boards, localStorage `wr-my-tier-roles`, share link `#tiers?t=<btoa(encodeURIComponent(JSON{r,b}))>`, portal drop rail + drag ghost | `ux` |
| `src/components/tiers/DraggableChamp.tsx` | Draggable champ chip (memo) | `Sm` |
| `src/components/tiers/TierPickerSheet.tsx` | Tap → pick-a-tier dialog (Esc closes) | `mx` |
| `src/components/tiers/CatalogTierList.tsx` | Items/runes "tiers" by usedN (25/15/8/4/2) | `Pm` |
| `src/hooks/useDragToTier.ts` | Pointer/touch DnD to `[data-drop]`, 100 ms hold, auto-scroll at the edges | `cx` |
| `src/lib/myTierStorage.ts` | Key `wr-my-tier` + initial load (URL `t` param beats storage) | `A5`, `px` |
| `src/components/StatText.tsx` | Highlights stat phrases with icons | `b5`, `f5`, `hx`, `gx` |
| `src/lib/historyDepth.ts` | `history.state.wr` depth + hashchange listener (side effect at module load) | `xr` |
| `src/components/BackLink.tsx` | "Назад"/fallback button (icon variant + sticky glass pill) | `kc` |
| `src/pages/ItemsPage.tsx` | #items grid with category tabs, hover tooltip, footnote | `fx` |
| `src/components/items/ItemCell.tsx` | Grid cell (memo) | `bx` |
| `src/components/items/ItemTooltip.tsx` | Tooltip rendered in a portal, ref API show/hide, width 260 | `wx` |
| `src/components/items/ItemStat.tsx` | Stat line (small / StatRow) | `w5` |
| `src/pages/ItemPage.tsx` | #item-<id> page; `Ax=false` flag rendered as `{Ax}` | `kx`, `Ax` |
| `src/pages/RunesPage.tsx` | #runes page (keystones + trees, select bar) | `yx` |
| `src/pages/RunePage.tsx` | #rune-<id> page | `vx` |

Routes used by `go()`: `item-<id>`, `rune-<id>`, `items`, `runes`, `calc`.

## External dependencies (defined OUTSIDE this range)
`r` (jsx runtime), `b` (React), `ra` (ReactDOM.createPortal), `E` (cn), `q` (Card: props title/subtitle/actions/inset), `Z` (Button: variant primary/secondary/ghost, size icon-sm), `bl` (EmptyState: title/hint/action), `be` (GameIcon: kind items|runes, name=en, size, round, patch), `wa` (PageHeader: title/subtitle/meta/actions), `Xe` (Segmented: label/size/fullWidth/value/onChange/options{value,label,ariaLabel}), `Ad` (chip/tab button with `active`), `Jt` (SearchInput: label/placeholder/value/onValueChange), `cn` (StatIcon: stat,size — note that `cn` is the **minified StatIcon**, not the classnames util), `sy` (StatRow: stat,value), `Ie` (ChampIcon id,size), `Qt` (TierBadge tier,size), `Lt` (WinRate value), `qa` (RoleIcon role), `Rd` (useLocalStorageState), `ca` (search normalize), `ma` (champion list with `.roles`, `.search`), `Se` (champions by id), `dt` (roles {key,label}), `Cr` (ranks), `gc` (rank → option), `po` (tier rows by rank: {id,ru,role,tier,prevTier,wr,pr,br}), `Dr` (data snapshot date), `_s` (previous snapshot date), `yr` (low pick-rate threshold), `ya` (toast, `ya.success`), icons `Q2`, `O2`, `zg`, `Fp`, `In`, `Vp`, `Uu`. `fc` is defined at the start of the range (line 1628).

## Unclear
- Exact lucide icons behind `Q2/O2/zg/Fp/In/Vp/Uu`: my guesses are LayoutGrid/List/Share2/Trash2/X/Info/ChevronLeft. Check the icon definitions.
- Import paths for the external components are placeholders (`@/components/...`, `@/data/tierData`, etc.).
- `ItemsPage`: the search constant `t=""` is hard-coded in the build (search UI removed), so the search code path is dead but kept.
- `RunesPage` (`yx(e)`) takes props but doesn't use them.
- `stats.sv` (Gluttonous Greaves) has no formatter in `vt`, so the UI doesn't show it (as in the build).
- In the source, `used[]` is cut at 24 champions, while `usedN` is the full count. It's stored as is.
