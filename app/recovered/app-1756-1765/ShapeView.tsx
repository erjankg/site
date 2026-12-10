// Drawn shapes on the board: ward, text, zone, arrow / pen path. Plus smooth-path helper.
// Bundle line ~1762.
import { toPoints } from "@/map/mapModel"; // min: Ia
import { DRAW_COLORS, type Shape } from "./boardConfig"; // min: Wn
import type { Pt } from "./navGrid";

// min: Km — quadratic-smoothed path through points (midpoint technique); <3 pts → plain polyline
export const smoothPath = (e: Pt[]) => {
  if (e.length < 3) return `M${e.map((n) => n.join(" ")).join("L")}`;
  let a = `M${e[0][0]} ${e[0][1]}`;
  for (let n = 1; n < e.length - 1; n++) {
    const t = [(e[n][0] + e[n + 1][0]) / 2, (e[n][1] + e[n + 1][1]) / 2];
    a += `Q${e[n][0]} ${e[n][1]} ${t[0]} ${t[1]}`;
  }
  return a + `L${e[e.length - 1][0]} ${e[e.length - 1][1]}`;
};

// min: qm
export function ShapeView({ s: e, sel, draft }: { s: Shape; sel?: boolean; draft?: boolean }) {
  const color = DRAW_COLORS[e.color];
  const hit = { "data-shape": draft ? undefined : e.id, style: { cursor: "pointer" } };
  const selRing = sel ? (
    <g pointerEvents="none" opacity="0.9">
      {e.kind === "ward" || e.kind === "text" ? (
        <circle
          cx={e.pts[0][0]}
          cy={e.pts[0][1]}
          r={e.kind === "ward" ? 1.6 : 2.4}
          fill="none"
          stroke="white"
          strokeWidth="0.3"
          strokeDasharray="0.8 0.5"
        />
      ) : (
        <path d={smoothPath(e.pts)} fill="none" stroke="white" strokeWidth="1.4" strokeOpacity="0.25" />
      )}
    </g>
  ) : null;

  if (e.kind === "ward") {
    const [d, p] = e.pts[0];
    return (
      <g {...hit}>
        <circle cx={d} cy={p} r="7" fill={color} fillOpacity="0.08" stroke={color} strokeOpacity="0.55" strokeWidth="0.25" strokeDasharray="1 0.7" pointerEvents="none" />
        <rect x={d - 0.9} y={p - 0.9} width="1.8" height="1.8" transform={`rotate(45 ${d} ${p})`} fill={color} stroke="black" strokeWidth="0.2" />
        <circle cx={d} cy={p} r="1.8" fill="transparent" />
        {selRing}
      </g>
    );
  }
  if (e.kind === "text") {
    const [d, p] = e.pts[0];
    return (
      <g {...hit}>
        <text
          x={d}
          y={p}
          fontSize="2.4"
          fontWeight="700"
          fill={color}
          textAnchor="middle"
          dominantBaseline="middle"
          stroke="rgb(0 0 0 / 0.8)"
          strokeWidth="0.5"
          paintOrder="stroke"
        >
          {e.text}
        </text>
        {selRing}
      </g>
    );
  }
  if (e.kind === "zone") {
    const d = toPoints(e.pts);
    return (
      <g {...hit}>
        <polygon points={d} fill={color} fillOpacity="0.14" />
        <polygon points={d} fill={`url(#hatch-${e.color})`} stroke={color} strokeWidth="0.3" strokeOpacity="0.8" strokeLinejoin="round" />
        {selRing}
      </g>
    );
  }
  const d =
    e.kind === "arrow" ? `M${e.pts[0][0]} ${e.pts[0][1]}L${e.pts[1][0]} ${e.pts[1][1]}` : smoothPath(e.pts);
  const withHead = e.kind === "arrow" || e.head;
  return (
    <g {...hit}>
      {selRing}
      <path d={d} fill="none" stroke="rgb(0 0 0 / 0.55)" strokeWidth="1.05" strokeLinecap="round" strokeLinejoin="round" pointerEvents="none" />
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth="0.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={e.dash ? "1.6 1.1" : undefined}
        markerEnd={withHead ? `url(#ah-${e.color})` : undefined}
      />
      {/* wide invisible hit area */}
      <path d={d} fill="none" stroke="transparent" strokeWidth="3" />
    </g>
  );
}
