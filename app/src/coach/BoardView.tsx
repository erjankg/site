// Что нарисовано поверх карты: фишки, стрелки, зоны, варды, подписи. Всё — атрибутами SVG, чтобы картинка PNG была такой же.
import { memo } from "react";
import { TEAM_COLORS } from "@/map/MapBase";
import { toPoints, type Pt } from "@/map/mapModel";
import { Pin } from "@/map/MapStage";
import { CHAMPION_BY_ID } from "@/data/champions";
import { ROLE_ICON_URLS } from "@/data/roleIcons";
import { resolveImg } from "@/lib/resolveImg";
import { COLORS, type Color, type Shape, type Token } from "./model";

export const BoardDefs = memo(function BoardDefs() {
  return (
    <defs>
      {(Object.keys(COLORS) as Color[]).map((c) => (
        <marker key={c} id={`cb-head-${c}`} viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4.6" markerHeight="4.6" orient="auto">
          <path d="M0 0L10 5L0 10z" fill={COLORS[c]} />
        </marker>
      ))}
      <clipPath id="cb-tok">
        <rect x="-14" y="-14" width="28" height="28" rx="7" />
      </clipPath>
    </defs>
  );
});

const smooth = (p: Pt[]) => {
  let d = `M${p[0].join(" ")}`;
  for (let i = 1; i < p.length - 1; i++) d += `Q${p[i].join(" ")} ${(p[i][0] + p[i + 1][0]) / 2} ${(p[i][1] + p[i + 1][1]) / 2}`;
  return d + `L${p[p.length - 1].join(" ")}`;
};

export const ShapeView = memo(function ShapeView({ s }: { s: Shape }) {
  const c = COLORS[s.color];
  if (s.kind === "ward")
    return (
      <Pin at={s.pts[0]}>
        <circle r="10" fill="rgb(10 12 15)" stroke={c} strokeWidth="2" />
        <path d="M-6 0Q0 -6.5 6 0Q0 6.5 -6 0Z" fill="none" stroke={c} strokeWidth="1.6" />
        <circle r="1.9" fill={c} />
      </Pin>
    );
  if (s.kind === "text")
    return (
      <Pin at={s.pts[0]}>
        <text y="5" fontSize="14" fontWeight="700" textAnchor="middle" fill={c} stroke="rgb(0 0 0 / 0.85)" strokeWidth="3.5" strokeLinejoin="round" paintOrder="stroke">
          {s.text}
        </text>
      </Pin>
    );
  if (s.kind === "zone") return <polygon points={toPoints(s.pts)} fill={c} fillOpacity="0.22" stroke={c} strokeWidth="0.45" strokeLinejoin="round" />;
  const line = { d: smooth(s.pts), fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;
  return (
    <g>
      <path {...line} stroke="rgb(0 0 0 / 0.55)" strokeWidth="1.2" />
      <path {...line} stroke={c} strokeWidth="0.7" strokeDasharray={s.dash ? "1.6 1.2" : undefined} markerEnd={s.kind === "arrow" || s.head ? `url(#cb-head-${s.color})` : undefined} />
    </g>
  );
});

export const TokenView = memo(function TokenView({ t, x, y, lift }: { t: Token; x: number; y: number; lift?: boolean }) {
  const champ = t.champ ? CHAMPION_BY_ID[t.champ] : null;
  return (
    <Pin at={[x, y]} data-tok={t.id}>
      {lift && <rect x="-20" y="-20" width="40" height="40" rx="11" fill="none" stroke="white" strokeWidth="2.5" />}
      <rect x="-16" y="-16" width="32" height="32" rx="9" fill="rgb(10 12 15)" stroke={TEAM_COLORS[t.team]} strokeWidth="3" />
      {champ ? (
        <image href={resolveImg(champ.icon)} x="-14" y="-14" width="28" height="28" clipPath="url(#cb-tok)" />
      ) : (
        <image href={ROLE_ICON_URLS[t.role]} x="-9" y="-9" width="18" height="18" />
      )}
    </Pin>
  );
});

/** Откуда фишка пришла с прошлого шага */
export const Trail = memo(function Trail({ ax, ay, bx, by, team }: { ax: number; ay: number; bx: number; by: number; team: Token["team"] }) {
  if (Math.hypot(ax - bx, ay - by) < 1.5) return null;
  return <line x1={ax} y1={ay} x2={bx} y2={by} stroke={TEAM_COLORS[team]} strokeWidth="0.5" strokeDasharray="0.4 1.3" strokeLinecap="round" />;
});
