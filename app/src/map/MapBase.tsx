// Static SVG layers of the map: ground, lanes, river, bases, walls, brush, pits, fountains, plants, wind zones,
// structures, camps, lane labels. Plus reusable markers: Structure (D5), Camp (N5).
// Source: index.html line 1721.
import { MAP, toPoints } from "./mapModel"; // min: ze, Ia

// min: Bs — team colours
export const TEAM_COLORS: Record<string, string> = { blue: "rgb(82 146 255)", red: "rgb(229 110 96)" };
// min: jt — alias of Bs (used by economy waves + legend)
export const TEAM_COLORS_ALIAS = TEAM_COLORS;

// min: P8
export function MapBase({ labels, showStructures, showCamps }: { labels?: boolean; showStructures?: boolean; showCamps?: boolean }) {
  const t = MAP;
  return (
    <g aria-hidden="true">
      <defs>
        <radialGradient id="wr-ground" cx="50%" cy="50%" r="70%">
          <stop offset="0" stopColor="rgb(52 70 46)" />
          <stop offset="1" stopColor="rgb(30 42 32)" />
        </radialGradient>
        <linearGradient id="wr-river" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="rgb(40 118 150)" />
          <stop offset="0.5" stopColor="rgb(52 136 160)" />
          <stop offset="1" stopColor="rgb(36 100 136)" />
        </linearGradient>
        <linearGradient id="wr-rock" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="rgb(104 100 86)" />
          <stop offset="1" stopColor="rgb(66 64 56)" />
        </linearGradient>
        <pattern id="wr-grain" width="2.4" height="2.4" patternUnits="userSpaceOnUse">
          <circle cx="0.6" cy="0.7" r="0.18" fill="rgb(255 255 255 / 0.05)" />
          <circle cx="1.8" cy="1.8" r="0.14" fill="rgb(0 0 0 / 0.12)" />
        </pattern>
      </defs>
      <rect x="-5" y="-5" width="110" height="110" fill="rgb(10 14 12)" />
      {t.playable ? (
        <polygon points={toPoints(t.playable)} fill="url(#wr-ground)" />
      ) : (
        <rect x="1" y="1" width="98" height="98" rx="3" fill="url(#wr-ground)" />
      )}
      {t.playable ? (
        <polygon points={toPoints(t.playable)} fill="url(#wr-grain)" />
      ) : (
        <rect x="1" y="1" width="98" height="98" rx="3" fill="url(#wr-grain)" />
      )}
      {["baron", "mid", "dragon"].map((s) => (
        <g key={s}>
          <polyline
            points={toPoints(t.lanes[s])}
            fill="none"
            stroke="rgb(120 112 88 / 0.75)"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polyline
            points={toPoints(t.lanes[s])}
            fill="none"
            stroke="rgb(170 158 124 / 0.55)"
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      ))}
      {t.river.map((s: any) => (
        <polygon
          key={s.id}
          points={toPoints(s.pts)}
          fill="url(#wr-river)"
          fillOpacity="0.9"
          stroke="rgb(130 200 220 / 0.55)"
          strokeWidth="0.25"
          strokeLinejoin="round"
        />
      ))}
      {Object.entries(t.bases).map(([s, o]: [string, any]) => (
        <polygon
          key={s}
          points={toPoints(o)}
          fill={s === "blue" ? "rgb(60 84 120)" : "rgb(120 66 62)"}
          fillOpacity="0.45"
          stroke={TEAM_COLORS[s]}
          strokeOpacity="0.55"
          strokeWidth="0.3"
        />
      ))}
      {t.walls.map((s: any) => (
        <polygon key={`sh${s.id}`} points={toPoints(s.pts)} transform="translate(0.45 0.55)" fill="rgb(0 0 0 / 0.4)" />
      ))}
      {t.walls.map((s: any) => (
        <polygon
          key={s.id}
          points={toPoints(s.pts)}
          fill="url(#wr-rock)"
          stroke="rgb(150 144 120 / 0.7)"
          strokeWidth="0.22"
          strokeLinejoin="round"
        />
      ))}
      {t.brush.map((s: any) => (
        <polygon
          key={s.id}
          points={toPoints(s.pts)}
          fill="rgb(40 104 50 / 0.9)"
          stroke="rgb(96 170 84)"
          strokeWidth="0.2"
          strokeLinejoin="round"
        />
      ))}
      {t.pits.map((s: any) => (
        <circle
          key={s.id}
          cx={s.c[0]}
          cy={s.c[1]}
          r={s.r}
          fill="rgb(20 26 22 / 0.85)"
          stroke={s.id === "baron" ? "rgb(170 120 230 / 0.6)" : "rgb(240 150 70 / 0.6)"}
          strokeWidth="0.25"
        />
      ))}
      {Object.entries(t.fountains).map(([s, o]: [string, any]) => (
        <circle key={s} cx={o[0]} cy={o[1]} r="2.6" fill={TEAM_COLORS[s]} fillOpacity="0.25" stroke={TEAM_COLORS[s]} strokeWidth="0.25" />
      ))}
      {(t.plants ?? []).map((s: [number, number], o: number) => (
        <g key={`p${o}`} opacity="0.9">
          {[
            [-0.5, 0],
            [0.5, 0],
            [0, -0.5],
            [0, 0.5],
          ].map(([i, l], d) => (
            <circle key={d} cx={s[0] + i} cy={s[1] + l} r="0.45" fill="rgb(110 200 90)" />
          ))}
        </g>
      ))}
      {(t.windZones ?? []).map((s: [number, number], o: number) => (
        <path
          key={`w${o}`}
          d={`M${s[0] - 1.6} ${s[1] - 0.8}l1 0.8l-1 0.8M${s[0] - 0.2} ${s[1] - 0.8}l1 0.8l-1 0.8`}
          transform={`rotate(-45 ${s[0]} ${s[1]})`}
          fill="none"
          stroke="rgb(170 200 255 / 0.7)"
          strokeWidth="0.3"
        />
      ))}
      {showStructures && t.structures.map((s: any) => <Structure key={s.id} s={s} />)}
      {showCamps && t.camps.map((s: any) => <Camp key={s.id} type={s.type} c={s.c} />)}
      {labels && (
        <g
          fontSize="2.9"
          fill="rgb(255 255 255 / 0.55)"
          fontWeight="700"
          textAnchor="middle"
          paintOrder="stroke"
          stroke="rgb(0 0 0 / 0.5)"
          strokeWidth="0.55"
          strokeLinejoin="round"
          style={{ pointerEvents: "none", letterSpacing: "0.1px" }}
        >
          <text x="7" y="44" transform="rotate(-90 7 44)">
            Линия Барона
          </text>
          <text x="93" y="56" transform="rotate(90 93 56)">
            Линия Дракона
          </text>
          <text x="50" y="47" transform="rotate(-45 50 50)">
            Мид
          </text>
        </g>
      )}
    </g>
  );
}

// min: D5 — tower (ring + dot), nexus (hexagon), inhibitor (diamond). `ring` = extra overlay node.
export function Structure({ s: e, dim, ring }: { s: any; dim?: boolean; ring?: React.ReactNode }) {
  const t = TEAM_COLORS[e.team];
  const [s, o] = e.c;
  return (
    <g opacity={dim ? 0.35 : 1}>
      {e.type === "nexus" ? (
        <polygon points={hexPoints(s, o, 2.6)} fill={t} fillOpacity="0.35" stroke={t} strokeWidth="0.35" />
      ) : e.type === "inhibitor" ? (
        <rect
          x={s - 1.2}
          y={o - 1.2}
          width="2.4"
          height="2.4"
          transform={`rotate(45 ${s} ${o})`}
          fill={t}
          fillOpacity="0.3"
          stroke={t}
          strokeWidth="0.3"
        />
      ) : (
        <>
          <circle cx={s} cy={o} r="1.55" fill="rgb(14 16 20)" stroke={t} strokeWidth="0.45" />
          <circle cx={s} cy={o} r="0.6" fill={t} />
        </>
      )}
      {ring}
    </g>
  );
}

// min: R8 — hexagon points string, centre (e,a), radius n
export const hexPoints = (e: number, a: number, n: number) =>
  Array.from({ length: 6 }, (_t, s) => {
    const o = Math.PI / 6 + (s * Math.PI) / 3;
    return `${e + n * Math.cos(o)},${a + n * Math.sin(o)}`;
  }).join(" ");

// min: B8 — camp colours
export const CAMP_COLORS: Record<string, string> = {
  blue: "rgb(90 170 255)",
  red: "rgb(240 100 80)",
  gromp: "rgb(140 200 110)",
  wolves: "rgb(180 185 200)",
  raptors: "rgb(230 160 90)",
  krugs: "rgb(170 140 110)",
  scuttle: "rgb(110 210 200)",
};

// min: N5 — rounded-square camp marker (buffs bigger)
export function Camp({ type: e, c: a, dim: n }: { type: string; c: [number, number]; dim?: boolean }) {
  const t = CAMP_COLORS[e] ?? "white";
  const s = e === "blue" || e === "red";
  const o = s ? 1.5 : 1.1;
  return (
    <g opacity={n ? 0.35 : 1}>
      <rect
        x={a[0] - o}
        y={a[1] - o}
        width={o * 2}
        height={o * 2}
        rx={o * 0.45}
        fill="rgb(14 16 20)"
        stroke={t}
        strokeWidth={s ? 0.45 : 0.3}
      />
      <rect x={a[0] - o * 0.4} y={a[1] - o * 0.4} width={o * 0.8} height={o * 0.8} rx="0.2" fill={t} />
    </g>
  );
}
