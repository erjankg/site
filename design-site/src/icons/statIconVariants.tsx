// Switchable glyph variants for hp / ms / ls / omni stat icons (lab picker leftovers),
// persisted choice in localStorage "wr-stat-variant3". Bundle line 1354.
import { SvgBase, solid, type IconProps } from "./SvgBase"; // min: ue, Zs

type Glyph = (p: IconProps) => JSX.Element;
export interface GlyphVariant {
  label: string;
  G: Glyph;
}

// ---- Movement speed (boots) ----
const BOOT_PATH = "M5 3h6v8.4c0 .6.4 1.1 1 1.3l5.7 1.9c1.5.5 2.5 1.9 2.5 3.4V19H5z"; // min: $l
const SNEAKER_PATH = "M3 17.2c0-2.2 1.3-3.9 3.2-4.6L10 11.2l2.4 1.9 2.1-1.1 5.2 3.3c1 .6 1.6 1.7 1.6 2.8V19H3z"; // min: Ku

// min: Bw
export const MS_VARIANTS: Record<string, GlyphVariant> = {
  boot: {
    label: "Сапог",
    G: (p) => (
      <SvgBase {...p}>
        <path d={BOOT_PATH} />
        <path d="M4 21h17" />
        <path d="M7.5 6.5h3M7.5 9h3" strokeWidth={1.5} />
      </SvgBase>
    ),
  },
  bootSolid: {
    label: "Сапог залитый",
    G: (p) => (
      <SvgBase {...solid(p)}>
        <path d={BOOT_PATH} />
        <rect x="4" y="20" width="17" height="2" rx="1" />
      </SvgBase>
    ),
  },
  winged: {
    label: "Крылатый",
    G: (p) => (
      <SvgBase {...solid(p)}>
        <path d="M9 4h5v7.2c0 .5.3.9.8 1.1l4.8 1.6c1.3.4 2.1 1.6 2.1 2.9V19H9z" />
        <rect x="8" y="20" width="14" height="2" rx="1" />
        <path d="M8.5 5.5C5.2 4.6 2.8 5.2 1.2 7.4c2.6.7 5 .7 7.3-.2zM8.5 8.6c-3.1-.5-5.4.3-6.8 2.4 2.4.4 4.7.2 6.8-.8zM8.5 11.7c-2.6-.3-4.5.5-5.6 2.2 2 .3 3.9 0 5.6-.9z" />
      </SvgBase>
    ),
  },
  greaves: {
    label: "Латы",
    G: (p) => (
      <SvgBase {...p}>
        <path d="M5.5 2.5h5.5l-.5 9 6.8 2.2c1.6.5 2.7 2 2.7 3.6V19H5z" />
        <path d="M5.5 6h5.3M5.4 9h5.2M11 13.5l-1.5 5.5" strokeWidth={1.5} />
        <path d="M4 21h17" />
      </SvgBase>
    ),
  },
  sneaker: {
    label: "Кроссовок",
    G: (p) => (
      <SvgBase {...p}>
        <path d={SNEAKER_PATH} />
        <path d="M2.5 21h19" />
        <path d="M7 16.4c3 .6 6.2 0 9.2-1.8" strokeWidth={1.5} />
      </SvgBase>
    ),
  },
  runner: {
    label: "Бег",
    G: (p) => (
      <SvgBase {...p}>
        <g transform="translate(2 0)">
          <path d={SNEAKER_PATH} fill="currentColor" stroke="none" />
          <rect x="3" y="20" width="19" height="2" rx="1" fill="currentColor" stroke="none" />
        </g>
        <path d="M.8 10.5h4M1.8 13.8H5M.8 17h3" strokeWidth={1.7} />
      </SvgBase>
    ),
  },
  chevrons: {
    label: "Сапог + рывок",
    G: (p) => (
      <SvgBase {...p}>
        <g transform="translate(3 0)">
          <path d={BOOT_PATH} />
          <path d="M4 21h17" />
        </g>
        <path d="M1 9l2.4 3L1 15M4.2 9l2.4 3-2.4 3" strokeWidth={1.6} />
      </SvgBase>
    ),
  },
  sandal: {
    label: "Сандалия Гермеса",
    G: (p) => (
      <SvgBase {...p}>
        <path d="M4 19.5h16c.8 0 1.5-.7 1.5-1.5s-.7-1.5-1.5-1.5H7.5" />
        <path d="M8 16.5 10 10M13 16.5 12 12M10 10h3" strokeWidth={1.6} />
        <path
          d="M9 7.5C6.3 6 3.6 6.3 1.5 8.3c2.4.9 4.9 1 7.4.3zM9.2 10.3c-2.5-.9-4.8-.4-6.5 1.4 2.1.6 4.3.5 6.4-.4z"
          fill="currentColor"
          stroke="none"
        />
      </SvgBase>
    ),
  },
};

// ---- Health (heart) ----
const HEART_PATH = "M12 20.5S3 15 3 8.8A4.8 4.8 0 0 1 12 6.2a4.8 4.8 0 0 1 9 2.6C21 15 12 20.5 12 20.5z"; // min: e0

// min: Ew
export const HP_VARIANTS: Record<string, GlyphVariant> = {
  solid: {
    label: "Литое сердце",
    G: (p) => (
      <SvgBase {...solid(p)}>
        <path d={HEART_PATH} />
      </SvgBase>
    ),
  },
  outline: {
    label: "Контур",
    G: (p) => (
      <SvgBase {...p}>
        <path d={HEART_PATH} />
      </SvgBase>
    ),
  },
  plus: {
    label: "Плюс",
    G: (p) => (
      <SvgBase {...p} strokeWidth={3}>
        <path d="M12 4.5v15M4.5 12h15" />
      </SvgBase>
    ),
  },
  heartplus: {
    label: "Сердце + плюс",
    G: (p) => (
      <SvgBase {...p}>
        <path d={HEART_PATH} />
        <path d="M12 9.5v6M9 12.5h6" strokeWidth={2.4} />
      </SvgBase>
    ),
  },
};

// ---- Life steal / omnivamp (jaws) ----
const UPPER_JAW = "M3 5h18M5 5l1.5 5L8 5M10 5l2 7 2-7M16 5l1.5 5L19 5"; // min: Ps
const LOWER_JAW = "M3 19h18M7 19l1.5-4 1.5 4M14 19l1.5-4 1.5 4"; // min: md
// Drop path at (x,y) scaled by s. min: ls
const dropPath = (x: number, y: number, s = 1) =>
  `M${x} ${y}s-${2 * s} ${2.2 * s}-${2 * s} ${3.4 * s}a${2 * s} ${2 * s} 0 0 0 ${4 * s} 0c0-${1.2 * s}-${2 * s}-${3.4 * s}-${2 * s}-${3.4 * s}z`;

// min: Mw
export const LS_VARIANTS: Record<string, GlyphVariant> = {
  jaws: {
    label: "Пасть",
    G: (p) => (
      <SvgBase {...p}>
        <path d={UPPER_JAW} strokeWidth={1.7} />
        <path d={LOWER_JAW} strokeWidth={1.7} />
      </SvgBase>
    ),
  },
  jawsBold: {
    label: "Пасть жирная",
    G: (p) => (
      <SvgBase {...p} strokeWidth={2.4}>
        <path d={UPPER_JAW} />
        <path d={LOWER_JAW} />
      </SvgBase>
    ),
  },
  fangs: {
    label: "Два клыка",
    G: (p) => (
      <SvgBase {...p}>
        <path d="M3 5h18M3 19h18" />
        <path d="M6.5 5l2 9 2-9M13.5 5l2 9 2-9" strokeWidth={1.7} />
        <path d="M9 19l1-3 1 3M13 19l1-3 1 3" strokeWidth={1.4} />
      </SvgBase>
    ),
  },
  jawsSolid: {
    label: "Пасть залитая",
    G: (p) => (
      <SvgBase {...solid(p)}>
        <path d="M2.5 3.5h19V6h-1.8L18 10.5 16.3 6h-2.2L12 12.5 9.9 6H7.7L6 10.5 4.3 6H2.5z" />
        <path d="M2.5 20.5h19V18h-4.2l-1.8-4-1.8 4h-3.4l-1.8-4-1.8 4H2.5z" />
      </SvgBase>
    ),
  },
  jawsRing: {
    label: "Пасть в круге",
    G: (p) => (
      <SvgBase {...p}>
        <circle cx="12" cy="12" r="10" />
        <path
          d="M5 8h14M7 8l1.2 4L9.4 8M10.8 8 12 13l1.2-5M14.6 8l1.2 4L17 8M6 16.5h12M9 16.5l1-2.5 1 2.5M13 16.5l1-2.5 1 2.5"
          strokeWidth={1.4}
        />
      </SvgBase>
    ),
  },
};

// min: Tw
export const OMNI_VARIANTS: Record<string, GlyphVariant> = {
  jawsDrop: {
    label: "Пасть + капля",
    G: (p) => (
      <SvgBase {...p}>
        <path d={UPPER_JAW} strokeWidth={1.7} />
        <path d="M3 19h18" strokeWidth={1.7} />
        <path d={dropPath(12, 13.2, 0.8)} fill="currentColor" stroke="none" />
      </SvgBase>
    ),
  },
  jawsTwoDrops: {
    label: "Пасть + 2 капли",
    G: (p) => (
      <SvgBase {...p}>
        <path d={UPPER_JAW} strokeWidth={1.7} />
        <path d="M3 19h18" strokeWidth={1.7} />
        <path d={dropPath(8.5, 11.5, 0.7) + dropPath(15.5, 12.5, 0.7)} fill="currentColor" stroke="none" />
      </SvgBase>
    ),
  },
  solidDrop: {
    label: "Залитая + капля",
    G: (p) => (
      <SvgBase {...solid(p)}>
        <path d="M2.5 3.5h19V6h-1.8L18 10.5 16.3 6h-2.2L12 12.5 9.9 6H7.7L6 10.5 4.3 6H2.5z" />
        <path d={dropPath(12, 14, 0.75)} />
        <rect x="2.5" y="19" width="19" height="2" rx="1" />
      </SvgBase>
    ),
  },
  drips: {
    label: "Пасть с подтёками",
    G: (p) => (
      <SvgBase {...p}>
        <path d={UPPER_JAW} strokeWidth={1.7} />
        <path d={LOWER_JAW} strokeWidth={1.7} />
        <path d="M6.5 11.5v1.6M12 13.5v1.4M17.5 11.5v2.2" strokeWidth={2.2} />
      </SvgBase>
    ),
  },
  cycleDrop: {
    label: "Пасть + круговорот",
    G: (p) => (
      <SvgBase {...p}>
        <path d="M6 7h12M7.5 7l1 3.2 1-3.2M11 7l1 4 1-4M14.5 7l1 3.2 1-3.2" strokeWidth={1.5} />
        <path d={dropPath(12, 13, 0.6)} fill="currentColor" stroke="none" />
        <path d="M21 12a9 9 0 1 1-2.6-6.4" />
        <path d="M19 2.2v3.6h-3.6" />
      </SvgBase>
    ),
  },
};

export type VariantStat = "hp" | "ms" | "ls" | "omni";

// min: qu
export const STAT_VARIANTS: Record<VariantStat, Record<string, GlyphVariant>> = {
  hp: HP_VARIANTS,
  ms: MS_VARIANTS,
  ls: LS_VARIANTS,
  omni: OMNI_VARIANTS,
};

export const STAT_VARIANT_KEY = "wr-stat-variant3"; // min: Cw

// min: Zu
export const DEFAULT_STAT_VARIANTS: Record<VariantStat, string> = {
  hp: "solid",
  ms: "bootSolid",
  ls: "jaws",
  omni: "jawsDrop",
};

// Current choice, read once at module load. `let` in the bundle, but no reassignment
// is visible inside lines 1352–1460 (setter likely lived in a removed lab picker). min: Dw
// eslint-disable-next-line prefer-const
let currentVariants: Record<VariantStat, string> = (() => {
  try {
    return { ...DEFAULT_STAT_VARIANTS, ...JSON.parse(localStorage.getItem(STAT_VARIANT_KEY) || "{}") };
  } catch {
    return { ...DEFAULT_STAT_VARIANTS };
  }
})();

// Change listeners (StatIcon subscribes to re-render). min: _u
const listeners = new Set<() => void>();

// min: Nw
export function subscribeStatVariant(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

// Icon component that renders whichever variant is currently chosen. min: No
export const variantIcon =
  (stat: VariantStat) =>
  (p: IconProps) =>
    (STAT_VARIANTS[stat][currentVariants[stat]] ?? Object.values(STAT_VARIANTS[stat])[0]).G(p);
