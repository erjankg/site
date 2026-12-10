# span 956–1352 (bundle v43)

## What's here
- Lines 956–~1351: lucide-react v0.468.0 — internals (E2, Lg, M2, T2, V) + 75 icon definitions. Not recovered (package code). List: `lucide-used.txt` (IconName minName).
- Line ~1352 (one long line, continues into 1353+): roster + app modules below.
- No app code was found hidden between icons.

## Files
| File | Contents | min |
|---|---|---|
| lucide-used.txt | lucide icons used by the app, with min names | ll, I2, Uu, … qg |
| src/data/roster.ts | full champion roster (142 entries) + `championsData` wrapper | pw, cw |
| src/data/roles.ts | ROLES (Топ/Лес/Мид/АДК/Саппорт), ROLE_LABEL, roster-role → role key | dt, Ha, uw |
| src/lib/normalizeSearch.ts | search normalizer | ca |
| src/data/champions.ts | normalized CHAMPIONS list + CHAMPION_BY_ID | ma, Se |
| src/components/ChampionIcon.tsx | portrait with fallback chain (override → ddragon → communitydragon / ./champions/Norra.png) → initials | Kp, mw, hw |
| src/components/RoleIcon.tsx | role icon via CSS mask | qa, gw |
| src/components/ChampAvatar.tsx | avatar + optional patch badge | Ie |
| src/components/ChampLink.tsx | avatar + name + sub row, optional link | Zg |
| src/lib/tileLooks.ts | localStorage `wr-tile-looks` reader (IIFE, result discarded in bundle) | Aw |
| src/components/DraftPickSlot.tsx | draft pick slot ("Выбирают…", "Пик N", "не подтверждён") | Yu |

## Boundary
- Line 1353 starts mid-`Yu` (`{children:[...o.name...`). Yu recovered here in full; the next span should skip it.
- Everything after Yu (`Xe` segmented control, `ue` svg base, stat icons `$u`, `wr-stat-variant3`, sonner toasts…) is line 1353+ → NOT recovered here.

## External deps (defined outside this span)
- `b` = React, `r` = react/jsx-runtime, `E` = cn (@/lib/utils)
- `Rg` — champId → icon override URL map (used in ChampionIcon)
- `R4` — role → icon URL map (used in RoleIcon)
- `zp` — patch change lookup `(kind, id) => {type, patch} | null` (ChampAvatar)
- `Ir` — patch badge component (ChampAvatar)
- Import paths for those (`@/data/championIconOverrides`, `@/data/roleIcons`, `@/lib/patchChanges`, `@/components/PatchBadge`) are guesses — align with whoever recovers them.

## Notes / unclear
- Roster: icons all `https://ddragon.leagueoflegends.com/cdn/14.24.1/img/champion/<key>.png` (verified programmatically). Untranslated `ru` kept verbatim: Chogath, Hwei, Nilah, Skarner, Yunara. Short display names: "Au. Sol", "Fiddle", "Heimer", "Jarvan", "M.Fortune", "Morde", "Mundo", "Seraph", "Trynda", "Tw. Fate".
- ChampionIcon: `rounded="xl"` maps to `rounded-md` (verbatim, not a typo of mine).
- DraftPickSlot `state` values seen: active / preview / filled / (else empty).
