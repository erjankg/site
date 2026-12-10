// Custom stat glyphs (non-variant ones). Bundle lines 1353–1354.
import { SvgBase, type IconProps } from "./SvgBase"; // min: ue

// Heal & shield power. min: fw
export const HealShieldPowerIcon = (p: IconProps) => (
  <SvgBase {...p}>
    <path d="M17.5 2.5v7M14 6h7" strokeWidth={2.2} opacity={0.5} />
    <path d="M10 7v14M3 14h14" strokeWidth={3.4} />
  </SvgBase>
);

// Magic resist. min: bw
export const MagicResistIcon = (p: IconProps) => (
  <SvgBase {...p}>
    <circle cx="12" cy="12" r="9" />
    <circle cx="12" cy="12" r="4.2" />
  </SvgBase>
);

// Attack speed (bow + arrow). min: ww
export const AttackSpeedIcon = (p: IconProps) => (
  <SvgBase {...p}>
    <path d="M6 2.5q2.2.2 3.4 2.2C13 9.5 13 14.5 9.4 19.3Q8.2 21.3 6 21.5" />
    <path d="M7.6 4v16" strokeWidth={1.3} />
    <path d="M3 12h17.5M17.5 9l3 3-3 3M3 12l-1.2-1.6M3 12l-1.2 1.6" />
  </SvgBase>
);

// Attack range (bow only). min: kw
export const RangeIcon = (p: IconProps) => (
  <SvgBase {...p}>
    <g transform="translate(3 0)">
      <path d="M6 2.5q2.2.2 3.4 2.2C13 9.5 13 14.5 9.4 19.3Q8.2 21.3 6 21.5" />
      <path d="M7.6 4v16" strokeWidth={1.3} />
    </g>
  </SvgBase>
);

// Crit chance (burst). min: yw
export const CritIcon = (p: IconProps) => (
  <SvgBase {...p} fill="currentColor" stroke="none">
    <path d="M22.0 8.9 L17.0 12.2 L19.9 15.3 L15.5 15.2 L17.2 22.1 L12.6 17.0 L9.9 21.2 L9.2 16.4 L4.8 17.5 L7.7 13.3 L1.5 11.5 L6.9 9.9 L5.8 6.3 L9.7 7.6 L10.8 2.1 L13.2 6.9 L17.0 4.2 L16.0 9.0Z" />
  </SvgBase>
);

// Crit damage (double burst). min: vw
export const CritDamageIcon = (p: IconProps) => (
  <SvgBase {...p} fill="currentColor" stroke="none">
    <path
      opacity={0.55}
      d="M22.0 8.5 L18.9 8.8 L18.6 11.1 L16.8 9.9 L14.5 11.3 L14.9 8.5 L12.4 7.7 L14.4 6.2 L13.6 3.9 L16.1 4.6 L17.4 1.3 L18.2 5.0 L21.3 4.1 L19.4 6.6Z"
    />
    <path d="M17.1 12.5 L13.2 14.7 L15.0 17.7 L11.5 17.0 L11.2 22.4 L8.8 17.7 L5.6 19.9 L6.2 16.2 L2.9 15.3 L6.1 13.3 L3.0 9.7 L7.2 10.5 L8.2 7.7 L10.2 10.3 L13.6 7.8 L12.8 11.8Z" />
  </SvgBase>
);

// Mana (drop). min: xw
export const ManaIcon = (p: IconProps) => (
  <SvgBase {...p}>
    <path d="M12 3s-6.5 7.2-6.5 11.5a6.5 6.5 0 0 0 13 0C18.5 10.2 12 3 12 3z" />
  </SvgBase>
);

// Mana regen (two drops). min: Sw
export const ManaRegenIcon = (p: IconProps) => (
  <SvgBase {...p}>
    <path d="M9.5 6s-5 5.6-5 9a5 5 0 0 0 10 0c0-3.4-5-9-5-9z" />
    <path d="M17 3s-3 3.4-3 5.4a3 3 0 0 0 6 0C20 6.4 17 3 17 3z" />
  </SvgBase>
);

// Tenacity (square in square). min: Pw
export const TenacityIcon = (p: IconProps) => (
  <SvgBase {...p}>
    <rect x="3.5" y="3.5" width="17" height="17" rx="3" />
    <rect x="8.5" y="8.5" width="7" height="7" rx="1.5" />
  </SvgBase>
);

// Energy (bolt). min: Rw
export const EnergyIcon = (p: IconProps) => (
  <SvgBase {...p} fill="currentColor" stroke="none">
    <path d="M13.5 2 4 13.5h6.5L9.5 22 20 9.5h-6.8L13.5 2z" />
  </SvgBase>
);

// Health regen (half heart + plus). min: Gw
export const HealthRegenIcon = (p: IconProps) => (
  <SvgBase {...p}>
    <path d="M11 19.5S3 14.5 3 8.8A4.6 4.6 0 0 1 11 6.5a4.6 4.6 0 0 1 7.5.8" />
    <path d="M18 11v8M14 15h8" strokeWidth={2.2} />
  </SvgBase>
);

// Gold (coin stack). min: Iw
export const GoldIcon = (p: IconProps) => (
  <SvgBase {...p}>
    <ellipse cx="12" cy="6" rx="7" ry="2.8" />
    <path d="M5 6v4c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8V6" />
    <path d="M5 10v4c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8v-4" />
    <path d="M5 14v4c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8v-4" />
  </SvgBase>
);
