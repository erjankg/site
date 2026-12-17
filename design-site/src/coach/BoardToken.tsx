// Player token on the board: team-coloured rounded square with champ icon or role letter.
// min: xS. Bundle line ~1762.
import { TEAM_COLORS } from "@/map/MapBase"; // min: jt
import { CHAMPION_ICON_OVERRIDES } from "@/data/championIconOverrides"; // min: Rg
import { CHAMPION_BY_ID } from "@/data/champions"; // min: Se
import { resolveImg } from "@/lib/resolveImg";
import { ROLES } from "@/data/roles"; // min: dt
import { ROLE_LETTER, type Token } from "./boardConfig"; // min: hS
import { type Pt } from "./navGrid";

export function BoardToken({ t: e, p: a, sel }: { t: Token; p: Pt | undefined; sel: boolean }) {
  if (!a) return null;
  const size = 4.4,
    [x, y] = [a[0] - size / 2, a[1] - size / 2],
    color = TEAM_COLORS[e.team],
    icon = e.champ ? CHAMPION_ICON_OVERRIDES[e.champ] ?? CHAMPION_BY_ID[e.champ]?.icon : null;
  return (
    <g
      data-tok={e.id}
      style={{ cursor: "grab" }}
      aria-label={`${e.team === "blue" ? "Синие" : "Красные"}: ${
        e.champ ? CHAMPION_BY_ID[e.champ]?.ru ?? e.champ : ROLES.find((m) => m.key === e.role)?.label
      }`}
    >
      {sel && <rect x={x - 0.9} y={y - 0.9} width={size + 1.8} height={size + 1.8} rx="1.4" fill="none" stroke="white" strokeWidth="0.45" />}
      <rect x={x - 0.15} y={y - 0.15} width={size + 0.3} height={size + 0.3} rx="1.05" fill="rgb(10 12 15)" stroke={color} strokeWidth="0.5" />
      {icon ? (
        <image
          href={resolveImg(icon)}
          x={x + 0.25}
          y={y + 0.25}
          width={size - 0.5}
          height={size - 0.5}
          clipPath="url(#tok-clip)"
          preserveAspectRatio="xMidYMid slice"
        />
      ) : (
        <text x={a[0]} y={a[1] + 0.75} fontSize="2.2" fontWeight="800" textAnchor="middle" fill={color}>
          {ROLE_LETTER[e.role]}
        </text>
      )}
    </g>
  );
}
