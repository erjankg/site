// SVG overlay of all routes on the board (dashed team-coloured polylines + arrival labels per leg).
// min: cS. Bundle line ~1754.
import { TEAM_COLORS } from "@/map/MapBase"; // min: jt
import { toPoints } from "@/map/mapModel"; // min: Ia
import { fmtTime, type RouteCalc } from "./routeSim"; // min: oi

export type BoardRoute = { id: string; team: "blue" | "red"; c: RouteCalc };

export function RouteOverlay({ routes, active }: { routes: BoardRoute[]; active: string | null }) {
  return (
    <g style={{ pointerEvents: "none" }}>
      {routes.map(({ id, team, c }) => {
        const color = TEAM_COLORS[team],
          isActive = id === active;
        return (
          <g key={id} opacity={active && !isActive ? 0.45 : 1}>
            <polyline points={toPoints(c.path)} fill="none" stroke="rgb(0 0 0 / 0.6)" strokeWidth="1.1" strokeLinejoin="round" strokeLinecap="round" />
            <polyline points={toPoints(c.path)} fill="none" stroke={color} strokeWidth="0.55" strokeDasharray="1.2 0.7" strokeLinejoin="round" strokeLinecap="round" />
            {c.legs.map((l, d) => (
              <g key={d}>
                <circle cx={l.at[0]} cy={l.at[1]} r="0.9" fill={color} stroke="black" strokeWidth="0.2" />
                <g transform={`translate(${l.at[0]} ${l.at[1] - 2.2})`}>
                  <rect x="-3.4" y="-1.3" width="6.8" height="2.2" rx="0.6" fill="rgb(0 0 0 / 0.75)" />
                  <text y="0.35" fontSize="1.5" fontWeight="700" fill="white" textAnchor="middle">
                    {fmtTime(l.arrive)}
                    {l.leave > l.arrive ? ` +${Math.round(l.leave - l.arrive)}с` : ""}
                  </text>
                </g>
              </g>
            ))}
          </g>
        );
      })}
    </g>
  );
}
