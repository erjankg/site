// Base 24x24 stroke SVG + helpers for custom stat icons. Bundle line 1353–1354.
import * as React from "react";

export type IconProps = React.SVGProps<SVGSVGElement>;

// min: ue
export const SvgBase = ({ children, ...props }: IconProps) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    {...props}
  >
    {children}
  </svg>
);

// Wraps a lucide icon forcing strokeWidth=2. min: Zt
export const withStroke2 =
  (Icon: React.ComponentType<IconProps & { strokeWidth?: number }>) =>
  (props: IconProps) => <Icon {...props} strokeWidth={2} />;

// Props transform for filled (no-stroke) glyphs. min: Zs
export const solid = (props: IconProps): IconProps => ({ ...props, fill: "currentColor", stroke: "none" });
