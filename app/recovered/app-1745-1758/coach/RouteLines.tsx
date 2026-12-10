// min: cS — SVG-слой маршрутов (тень + пунктир цвета команды, точки с подписью «м:сс +Nс»)
import { TEAM_COLORS } from "@/data/mapGeometry"; // min: jt — { blue, red }
import { toPoints } from "@/lib/svg"; // min: Ia — Pt[] → "x,y x,y"
import { mmss, type RouteCalc } from "./routeTiming"; // min: oi

export function RouteLines({
  routes,
  active,
}: {
  routes: { id: string; team: "blue" | "red"; c: RouteCalc }[];
  active: string | null;
}) {
  return (
    <g style={{ pointerEvents: "none" }}>
      {routes.map(({ id, team, c }) => {
        const color = TEAM_COLORS[team];
        const on = id === active;
        return (
          <g key={id} opacity={active && !on ? 0.45 : 1}>
            <polyline
              points={toPoints(c.path)}
              fill="none"
              stroke="rgb(0 0 0 / 0.6)"
              strokeWidth="1.1"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            <polyline
              points={toPoints(c.path)}
              fill="none"
              stroke={color}
              strokeWidth="0.55"
              strokeDasharray="1.2 0.7"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            {c.legs.map((l, d) => (
              <g key={d}>
                <circle cx={l.at[0]} cy={l.at[1]} r="0.9" fill={color} stroke="black" strokeWidth="0.2" />
                <g transform={`translate(${l.at[0]} ${l.at[1] - 2.2})`}>
                  <rect x="-3.4" y="-1.3" width="6.8" height="2.2" rx="0.6" fill="rgb(0 0 0 / 0.75)" />
                  <text y="0.35" fontSize="1.5" fontWeight="700" fill="white" textAnchor="middle">
                    {mmss(l.arrive)}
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
