// SVG <defs> for the board: arrowhead marker + hatch pattern per colour, rounded clip for champ icons.
// min: vS. Bundle line ~1762.
import { DRAW_COLORS, type ShapeColor } from "./boardConfig"; // min: Wn

export function BoardDefs() {
  return (
    <defs>
      {(Object.keys(DRAW_COLORS) as ShapeColor[]).map((e) => (
        <g key={e}>
          <marker id={`ah-${e}`} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.2" markerHeight="4.2" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" fill={DRAW_COLORS[e]} />
          </marker>
          <pattern id={`hatch-${e}`} width="1.6" height="1.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="1.6" stroke={DRAW_COLORS[e]} strokeWidth="0.45" strokeOpacity="0.55" />
          </pattern>
        </g>
      ))}
      <clipPath id="tok-clip" clipPathUnits="objectBoundingBox">
        <rect width="1" height="1" rx="0.22" />
      </clipPath>
    </defs>
  );
}
