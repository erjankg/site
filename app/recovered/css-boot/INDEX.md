# css-boot — index

Source: artifact 6f6ce8b3…, index.html v43. Task A = `<style>` block (tool lines 1771–1790, one physical line, 77 801 chars). Task B = line 82 after react-dom.

| File | Contents | Min names |
|---|---|---|
| `compiled.css` | `<style>` content VERBATIM (text between `<style rel="stylesheet" crossorigin>` and `</style>`), 882 top-level rules | — |
| `tokens.css` | `:root` tokens, `--c-*` resolved colours, `data-material=glass-dark/grey/light`, `data-accent=sand`, reduced-motion durations (rules #0–#7; unlayered, before `@tailwind base`) | — |
| `custom.css` | `@layer base` (#49–57), `@layer components` (#63–119: veils, `data-art`, `.surface`, `.press` + ripples/keyframes, `data-press`, `.sticky-head`, `data-sorthl` sort highlights, `.growth-tip`, `data-hcol`, `.glass-ctl/.glass-inset`, role=row/cell), `@layer utilities` (#785–795: scrollbars, cv-auto, pb-safe, tnum, caps), unlayered tail (#801–818: appear/soft-pulse/zoom-pop, `data-ctl` tints, `data-density=compact` phone rules, nested-glass) | — |
| `index.css` | Ready-to-use `src/index.css`: `@import "./tokens.css"` + `@tailwind base/components/utilities` + custom.css | — |
| `tailwind.config.recovered.js` | screens sm600/md840/lg1200/xl1600 + short/coarse/fine (raw), colors→CSS vars, fontFamily sans/display, fontSize xs…4xl (+md) with line-heights, borderRadius, boxShadow raised/soft/pop, transition duration/easing, `future.hoverOnlyWhenSupported`, plugins tailwindcss-animate + @tailwindcss/container-queries | — |
| `press-fx.ts` | → `src/lib/press-fx.ts`: `installPressFx()` (ripple/haptics/pulse/`[data-zoom]` pop), `hapticTick()` | `S4`, `Hp`, `Hu`, `ju` |

## Verification
Rebuilt `index.css` + config with tailwindcss 3.4.x + autoprefixer + esbuild minify, content = all class names from compiled.css:
output matches compiled.css rule-for-rule; only differences are esbuild version formatting (`@media(` spacing) and
the newer esbuild merging the two consecutive `.press:active` rules (kept separate in source, as in the bundle).

## External deps (defined outside this range)
- `x1`, `c1`, `Ba`, `ra`, `Sg`, `Pg` (= react-dom / createRoot) — react-dom bundle glue just before `S4`.
- Callers of `S4` (installPressFx) and `Hp` (hapticTick) are in the app code later in the bundle.
- `Rg` (champion icon base64 map) starts immediately after `Hp` — not recovered here.

## Unclear
- Exact Tailwind 3.4 patch version / `darkMode` (no `dark:` classes used); colours never used by a class
  (`neutral`, `dmg-*`, `surface-1` as plain) may or may not be in config.
- The original probably wrote alpha colours as `rgb(... / a)`; the minifier converted them to 8-digit hex — kept hex.
- `blue.soft` / `red.soft` alpha written as `.14` (could be `0.14` in source; identical output).
- Whether `:root[data-material^=glass] :is(...)` sort-highlight lists were hand-expanded or generated (e.g. by a loop/plugin) — written expanded.
