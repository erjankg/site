/**
 * tailwind.config.recovered.js — inferred from the utilities in the compiled v43 CSS.
 * Tailwind v3.4 (preflight includes `-webkit-tap-highlight-color`, `size-*`, `:where([hidden]...)`).
 *
 * Evidence notes:
 *  - Colors defined as `rgb(var(--x) / <alpha-value>)` compile to `--tw-*-opacity` form
 *    (e.g. `.bg-accent{--tw-bg-opacity:1;background-color:rgb(var(--accent) / var(--tw-bg-opacity,1))}`).
 *  - Colors defined as `var(--c-*)` compile to a plain value (e.g. `.bg-surface-2{background-color:var(--c-surface-2)}`).
 *  - `.bg-blue-soft{background-color:rgb(var(--team-blue) / .14)}` → literal colour string.
 *  - `hover:` compiles to `@media (hover: hover) and (pointer: fine)` → future.hoverOnlyWhenSupported.
 *  - `.container` breakpoints are 600/840/1200/1600 only (no 2xl) → screens replaced, not extended.
 *  - `@[36rem]:` + `.@container` → @tailwindcss/container-queries.
 *  - `.animate-in`, `.fade-in-0`, `@keyframes enter/exit`, `.duration-*` also emitting animation-duration,
 *    `.paused` → tailwindcss-animate.
 *  - Default theme values remain (spacing, `rounded` = .25rem, `max-w-*`, opacity, z-index, …) → overrides go in `extend`.
 */

import animate from "tailwindcss-animate";
import containerQueries from "@tailwindcss/container-queries";

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"], // unknown — no `dark:` utilities in the bundle
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  future: {
    hoverOnlyWhenSupported: true,
  },
  theme: {
    screens: {
      sm: "600px",
      md: "840px",
      lg: "1200px",
      xl: "1600px",
      // order of variant blocks in output: sm, md, lg, xl, short, coarse, fine
      short: { raw: "(max-height: 480px) and (orientation: landscape)" },
      coarse: { raw: "(pointer: coarse)" },
      fine: { raw: "(hover: hover) and (pointer: fine)" },
    },
    extend: {
      colors: {
        /* plain (material-aware) colours — no opacity modifier support */
        bg: "var(--c-bg)",
        background: "var(--c-bg)",
        "surface-2": "var(--c-surface-2)",
        "surface-3": "var(--c-surface-3)",
        line: { DEFAULT: "var(--c-line)", strong: "var(--c-line-strong)" },
        border: "var(--c-line)",
        pop: "var(--c-pop)",

        /* shadcn-style aliases */
        card: "rgb(var(--surface-1) / <alpha-value>)",
        secondary: "rgb(var(--surface-3) / <alpha-value>)",
        foreground: "rgb(var(--txt) / <alpha-value>)",
        "muted-foreground": "rgb(var(--txt-2) / <alpha-value>)",
        ring: "rgb(var(--accent) / <alpha-value>)",

        /* text */
        txt: {
          DEFAULT: "rgb(var(--txt) / <alpha-value>)",
          2: "rgb(var(--txt-2) / <alpha-value>)",
          3: "rgb(var(--txt-3) / <alpha-value>)",
          inv: "rgb(var(--txt-inv) / <alpha-value>)",
        },

        accent: {
          DEFAULT: "rgb(var(--accent) / <alpha-value>)",
          foreground: "rgb(var(--accent-ink) / <alpha-value>)",
        },

        good: "rgb(var(--good) / <alpha-value>)",
        bad: "rgb(var(--bad) / <alpha-value>)",
        gold: "rgb(var(--gold) / <alpha-value>)",

        blue: {
          DEFAULT: "rgb(var(--team-blue) / <alpha-value>)",
          soft: "rgb(var(--team-blue) / .14)",
        },
        red: {
          DEFAULT: "rgb(var(--team-red) / <alpha-value>)",
          soft: "rgb(var(--team-red) / .14)",
        },

        tier: {
          splus: "rgb(var(--tier-splus) / <alpha-value>)",
          s: "rgb(var(--tier-s) / <alpha-value>)",
          a: "rgb(var(--tier-a) / <alpha-value>)",
          b: "rgb(var(--tier-b) / <alpha-value>)",
          c: "rgb(var(--tier-c) / <alpha-value>)",
          d: "rgb(var(--tier-d) / <alpha-value>)",
        },

        role: {
          top: "rgb(var(--role-top) / <alpha-value>)",
          jungle: "rgb(var(--role-jungle) / <alpha-value>)",
          mid: "rgb(var(--role-mid) / <alpha-value>)",
          adc: "rgb(var(--role-adc) / <alpha-value>)",
          support: "rgb(var(--role-support) / <alpha-value>)",
        },

        stat: {
          ad: "rgb(var(--stat-ad) / <alpha-value>)",
          ap: "rgb(var(--stat-ap) / <alpha-value>)",
          hp: "rgb(var(--stat-hp) / <alpha-value>)",
          armor: "rgb(var(--stat-armor) / <alpha-value>)",
          mr: "rgb(var(--stat-mr) / <alpha-value>)",
          as: "rgb(var(--stat-as) / <alpha-value>)",
          ah: "rgb(var(--stat-ah) / <alpha-value>)",
          crit: "rgb(var(--stat-crit) / <alpha-value>)",
          mana: "rgb(var(--stat-mana) / <alpha-value>)",
          ms: "rgb(var(--stat-ms) / <alpha-value>)",
          ls: "rgb(var(--stat-ls) / <alpha-value>)",
        },
        // Unverifiable (not used by any class in the bundle): neutral, dmg-*, surface-1, txt-inv variants etc.
      },

      fontFamily: {
        // preflight `html{font-family:var(--font-ui)}` → `sans` is replaced
        sans: ["var(--font-ui)"],
        display: ["var(--font-display)"],
      },

      fontSize: {
        xs: ["var(--fs-xs)", { lineHeight: "1.4" }],
        sm: ["var(--fs-sm)", { lineHeight: "1.45" }],
        base: ["var(--fs-base)", { lineHeight: "1.5" }],
        md: ["var(--fs-md)", { lineHeight: "1.45" }],
        lg: ["var(--fs-lg)", { lineHeight: "1.35" }],
        xl: ["var(--fs-xl)", { lineHeight: "1.3" }],
        "2xl": ["var(--fs-2xl)", { lineHeight: "1.2" }],
        "3xl": ["var(--fs-3xl)", { lineHeight: "1.1" }],
        "4xl": ["var(--fs-4xl)", { lineHeight: "1.05" }],
      },

      borderRadius: {
        // DEFAULT stays .25rem (`.rounded{border-radius:.25rem}`)
        sm: "var(--r-sm)",
        md: "var(--r-md)",
        lg: "var(--r-lg)",
        xl: "var(--r-xl)",
        "2xl": "var(--r-xl)",
        pill: "var(--r-pill)",
      },

      boxShadow: {
        raised: "var(--sh-raised)",
        soft: "var(--sh-raised)",
        pop: "var(--sh-pop)",
      },

      transitionDuration: {
        DEFAULT: "var(--dur-base)",
        fast: "var(--dur-fast)",
      },

      transitionTimingFunction: {
        DEFAULT: "var(--ease)",
        out: "var(--ease-out)",
      },
    },
  },
  plugins: [animate, containerQueries],
};
