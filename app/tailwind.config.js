import animate from "tailwindcss-animate";
import cq from "@tailwindcss/container-queries";

/* Tailwind читает ТОЛЬКО токены из src/styles/tokens.css. Своих цветов/чисел тут нет.
   Старые shadcn-имена (background, card, accent…) сохранены алиасами — компоненты драфтера
   перекрашиваются автоматически. */
const c = (v) => `rgb(var(${v}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    /* ЕДИНАЯ ШКАЛА (LAYOUT.md). Классы размеров окна Android/M3: 600 / 840 / 1200 / 1600.
       base <600 — телефон · sm — фолд/планшет портрет · md — планшет ландшафт/малый ноут · lg — ноут · xl — большой монитор.
       short — телефон боком (низкий экран). coarse/fine — палец/мышь (тач-зоны, ховеры). */
    screens: {
      sm: "600px",
      md: "840px",
      lg: "1200px",
      xl: "1600px",
      short: { raw: "(max-height: 480px) and (orientation: landscape)" },
      coarse: { raw: "(pointer: coarse)" },
      fine: { raw: "(hover: hover) and (pointer: fine)" },
    },
    extend: {
      colors: {
        // поверхности — готовые цвета (их подменяет материал); модификатор /alpha к ним не применять
        bg: "var(--c-bg)",
        "surface-1": "var(--c-surface-1)",
        "surface-2": "var(--c-surface-2)",
        "surface-3": "var(--c-surface-3)",
        line: "var(--c-line)",
        pop: "var(--c-pop)",
        "line-strong": "var(--c-line-strong)",
        txt: c("--txt"),
        "txt-2": c("--txt-2"),
        "txt-3": c("--txt-3"),
        "txt-inv": c("--txt-inv"),
        good: c("--good"),
        bad: c("--bad"),
        neutral: c("--neutral"),
        gold: c("--gold"),
        tier: { splus: c("--tier-splus"), s: c("--tier-s"), a: c("--tier-a"), b: c("--tier-b"), c: c("--tier-c"), d: c("--tier-d") },
        stat: { ad: c("--stat-ad"), ap: c("--stat-ap"), hp: c("--stat-hp"), armor: c("--stat-armor"), mr: c("--stat-mr"), as: c("--stat-as"), ah: c("--stat-ah"), crit: c("--stat-crit"), mana: c("--stat-mana"), ms: c("--stat-ms"), ls: c("--stat-ls") },
        role: { top: c("--role-top"), jungle: c("--role-jungle"), mid: c("--role-mid"), adc: c("--role-adc"), support: c("--role-support") },

        // алиасы shadcn → токены
        background: "var(--c-bg)",
        foreground: c("--txt"),
        card: { DEFAULT: c("--surface-1"), foreground: c("--txt") },
        popover: { DEFAULT: c("--surface-2"), foreground: c("--txt") },
        secondary: { DEFAULT: c("--surface-3"), foreground: c("--txt") },
        muted: { DEFAULT: c("--surface-2"), foreground: c("--txt-2") },
        accent: { DEFAULT: c("--accent"), foreground: c("--accent-ink") },
        border: "var(--c-line)",
        input: "var(--c-line-strong)",
        ring: c("--accent"),
        blue: { DEFAULT: c("--team-blue"), soft: "rgb(var(--team-blue) / 0.14)" },
        red: { DEFAULT: c("--team-red"), soft: "rgb(var(--team-red) / 0.14)" },
      },
      fontFamily: { sans: ["var(--font-ui)"], display: ["var(--font-display)"] },
      fontSize: {
        xs: ["var(--fs-xs)", "1.4"], sm: ["var(--fs-sm)", "1.45"], base: ["var(--fs-base)", "1.5"],
        md: ["var(--fs-md)", "1.45"], lg: ["var(--fs-lg)", "1.35"], xl: ["var(--fs-xl)", "1.3"],
        "2xl": ["var(--fs-2xl)", "1.2"], "3xl": ["var(--fs-3xl)", "1.1"], "4xl": ["var(--fs-4xl)", "1.05"],
      },
      borderRadius: { sm: "var(--r-sm)", md: "var(--r-md)", lg: "var(--r-lg)", xl: "var(--r-xl)", "2xl": "var(--r-xl)", "3xl": "var(--r-xl)", pill: "var(--r-pill)" },
      boxShadow: { soft: "var(--sh-raised)", raised: "var(--sh-raised)", pop: "var(--sh-pop)" },
      transitionTimingFunction: { DEFAULT: "var(--ease)", out: "var(--ease-out)" },
      transitionDuration: { DEFAULT: "var(--dur-base)", fast: "var(--dur-fast)", slow: "var(--dur-slow)" },
      maxWidth: { content: "var(--content-max)" },
    },
  },
  plugins: [animate, cq],
};
