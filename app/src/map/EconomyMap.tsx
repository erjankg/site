// Map page → «Экономика»: time slider (0–30 min, play ×0.5/×1/×10/×30), map with structures/camps/epics/waves
// living by minute, object detail panel, "now on map" summary, death-timer table.
// Source: index.html lines 1732–1737.
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils"; // min: E
import * as Slider from "@radix-ui/react-slider"; // min: $p Root, ec Track, ac Range, nc Thumb
// External (outside 1715–1745):
//   Z  — Button ({variant,size,...})
//   q  — Card ({title,subtitle,actions,inset,className})
//   Hp — tick feedback (haptic/sound) when the minute changes while dragging
//   Lucide icons (min): Ci pause, Di play, nw respawn-timer icon, N2 coins, Fp undo («Вернуть»), Ka mark-killed, iw empty-state icon
import { Button } from "@/components/ui/button"; // min: Z
import { Panel as Card } from "@/components/Panel"; // min: q
import { hapticTick as tick } from "@/lib/press-fx"; // min: Hp
import { Pause, Play, Skull, Coins, RotateCcw as Undo2, Swords as X, Timer as MousePointerClick } from "lucide-react"; // min: Ci, Di, nw, N2, Fp, Ka, iw
import { usePhonePortrait } from "@/hooks/usePhonePortrait"; // min: I5
import { MapCanvas } from "./MapCanvas"; // min: C5
import { Structure, Camp, TEAM_COLORS_ALIAS as jt } from "./MapBase"; // min: D5, N5, jt
import { MAP, pointAlong } from "./mapModel"; // min: ze, Cm
import { campInfo, epicInfo, turretInfo, inhibRespawn, nexusInfo, deathTimer, DEATH_TABLE, WAVES, waveTimes, WAVE_MEET_S, hasSiege, waveGold, PASSIVE_GOLD, DATA_PATCH, TIME_MARKS, mmss, MAX_T, LANE_RU, TIER_RU, TEAM_RU } from "./economyModel"; // min: vl, xt, yc, Gd, K8, q8, Dm, Qe, vc, Z8, G5, _8, Es, $8, Nm, De, Ms, Ts, L5, mr

type Sel =
  | { kind: "structure"; id: string }
  | { kind: "camp"; id: string }
  | { kind: "epic"; pit: string }
  | { kind: "wave"; lane: string; team: string }
  | null;

// min: e9
export function EconomyMap() {
  const [t, setT] = useState(360);
  const [play, setPlay] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [sel, setSel] = useState<Sel>(null);
  const [kills, setKills] = useState<Record<string, number>>({});
  useEffect(() => {
    if (!play) return;
    let f = performance.now(),
      v = 0;
    const A = (g: number) => {
      const k = (g - f) / 1e3;
      f = g;
      setT((y) => {
        const S = Math.min(MAX_T, y + k * speed);
        S >= MAX_T && setPlay(false);
        return S;
      });
      v = requestAnimationFrame(A);
    };
    v = requestAnimationFrame(A);
    return () => cancelAnimationFrame(v);
  }, [play, speed]);
  // min: c — kill time of object if it's in the past, else null
  const killedAt = (f: string) => (kills[f] != null && kills[f] <= t ? kills[f] : null);
  // min: m
  const toggleKill = (f: string) =>
    setKills((v) => {
      const A = { ...v };
      A[f] != null && A[f] <= t ? delete A[f] : (A[f] = Math.floor(t));
      return A;
    });
  const sec = Math.floor(t);
  const death = deathTimer(sec);
  const lite = usePhonePortrait();
  return (
    <div className="flex flex-col gap-4">
      <TimeBar
        t={t}
        setT={(f) => {
          setT(f);
        }}
        play={play}
        setPlay={setPlay}
        speed={speed}
        setSpeed={setSpeed}
        death={death.sec}
      />
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_300px] short:grid-cols-[minmax(0,1fr)_270px]">
        <div className="mx-auto w-full max-w-[min(100%,calc(100dvh-var(--sticky-top)-96px))] short:max-w-[calc(100dvh-24px)]">
          <MapCanvas
            lite={lite}
            ariaLabel="Карта Wild Rift: строения, кэмпы, волны на выбранной минуте"
            showStructures={false}
            showCamps={false}
            labels
          >
            <EconomyLayer t={sec} k={killedAt} sel={sel} setSel={setSel} />
          </MapCanvas>
          <Legend />
        </div>
        <div className="flex flex-col gap-4">
          <ObjectPanel sel={sel} t={sec} k={killedAt} toggleKill={toggleKill} />
          <NowOnMap t={sec} k={killedAt} />
        </div>
      </div>
      <DeathTimerTable t={sec} />
      <p className="text-sm text-txt-3">
        Патч {DATA_PATCH}. Метка <DemoBadge /> — число не подтверждено официальными патчноутами (сверить в игре). Нет числа — «—».
      </p>
    </div>
  );
}

// min: a9
function TimeBar({
  t: e,
  setT: a,
  play: n,
  setPlay: t,
  speed: s,
  setSpeed: o,
  death: i,
}: {
  t: number;
  setT: (v: number) => void;
  play: boolean;
  setPlay: (v: boolean) => void;
  speed: number;
  setSpeed: (v: number) => void;
  death: number | null;
}) {
  const l = Math.floor(e);
  return (
    <div className="z-10 sm:sticky sm:top-[var(--sticky-top)]">
      <div className="surface rounded-xl border border-line p-2 shadow-raised sm:p-4">
        <div className="flex items-center gap-3">
          <Button
            variant="secondary"
            size="icon"
            className="h-9 w-9 sm:h-11 sm:w-11"
            aria-label={n ? "Пауза" : "Пустить время"}
            onClick={() => {
              !n && e >= MAX_T && a(0);
              t(!n);
            }}
          >
            {n ? <Pause /> : <Play />}
          </Button>
          <span className="tnum w-[5ch] shrink-0 font-display text-xl font-extrabold sm:text-2xl">{mmss(l)}</span>
          <div className="relative min-w-0 flex-1">
            <Slider.Root
              value={[e]}
              min={0}
              max={MAX_T}
              step={5}
              aria-label="Минута игры"
              onValueChange={(d) => {
                Math.floor(d[0] / 60) !== Math.floor(e / 60) && tick();
                a(d[0]);
              }}
              className="relative flex h-11 w-full touch-none select-none items-center"
            >
              <Slider.Track className="relative h-1.5 w-full grow overflow-hidden rounded-pill bg-surface-3">
                <Slider.Range className="absolute h-full bg-accent" />
              </Slider.Track>
              <Slider.Thumb className="block size-5 rounded-pill border-2 border-accent bg-bg shadow-raised coarse:size-6" />
            </Slider.Root>
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-[10px] top-[30px] h-1.5">
              {TIME_MARKS.map((d) => (
                <span key={d.t} className="absolute h-1.5 w-px bg-txt-3" style={{ left: `${(d.t / MAX_T) * 100}%` }} />
              ))}
            </div>
          </div>
          <div className="hidden sm:block">
            <SpeedPicker speed={s} setSpeed={o} />
          </div>
        </div>
        <div className="mt-2 sm:hidden">
          <SpeedPicker speed={s} setSpeed={o} />
        </div>
        <div className="mt-2 grid grid-cols-[1fr_auto] items-center gap-3">
          <div className="flex flex-wrap gap-1.5">
            {TIME_MARKS.map((d) => (
              <button
                key={d.t}
                type="button"
                onClick={() => a(d.t)}
                className={cn(
                  "press h-7 rounded-sm border px-1.5 text-xs sm:h-8 sm:px-2 sm:text-sm",
                  Math.abs(l - d.t) < 3
                    ? "border-transparent bg-txt text-txt-inv"
                    : "glass-ctl border-line-strong text-txt-2 hover:text-txt",
                )}
              >
                {d.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3 text-sm text-txt-2">
            <span className="inline-flex items-center gap-1" title="Время до возрождения на этой минуте">
              <Skull className="size-4 text-txt-3" />
              <span className="tnum font-semibold text-txt">{i ?? "—"}</span> с
            </span>
            <span className="hidden items-center gap-1 sm:inline-flex" title="Пассивное золото с начала игры">
              <Coins className="size-4 text-gold" />
              <span className="tnum font-semibold text-txt">{PASSIVE_GOLD.v != null ? Math.round(PASSIVE_GOLD.v * l) : "—"}</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

// min: n9
const SPEEDS: [number, string][] = [
  [0.5, "Медленно ×0.5"],
  [1, "Как в игре"],
  [10, "×10"],
  [30, "×30"],
];

// min: Gm
function SpeedPicker({ speed: e, setSpeed: a }: { speed: number; setSpeed: (v: number) => void }) {
  return (
    <div className="grid grid-cols-4 gap-1 sm:flex" role="radiogroup" aria-label="Скорость времени">
      {SPEEDS.map(([n, t]) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={e === n}
          onClick={() => a(n)}
          title={t}
          className={cn(
            "press tnum h-7 whitespace-nowrap rounded-sm border px-2 text-xs sm:h-9 sm:text-sm",
            e === n ? "border-transparent bg-txt text-txt-inv" : "glass-ctl border-line-strong text-txt-2",
          )}
        >
          {n === 0.5 ? "×0.5" : n === 1 ? "×1" : `×${n}`}
        </button>
      ))}
    </div>
  );
}

// min: xc — camp state at second a, killed at n
function campState(e: any, a: number, n: number | null) {
  const t = campInfo(e.type);
  const s = t.spawn ?? 25;
  return a < s
    ? { alive: false, at: s, frac: a / s }
    : n != null && t.respawn != null && a < n + t.respawn
      ? { alive: false, at: n + t.respawn, frac: (a - n) / t.respawn }
      : n != null && t.respawn == null
        ? { alive: false, at: null, frac: 0 }
        : { alive: true, at: null, frac: 1 };
}

// min: Sc — pit state ("dragon" pit: dragon → elder; "baron" pit: herald → baron)
function pitState(e: string, a: number, n: number | null): { id: string; alive: boolean; at: number | null; frac: number } {
  if (e === "dragon") {
    const o = epicInfo("dragon"),
      i = epicInfo("elder"),
      l = o.despawn ?? 99999;
    if (a >= i.spawn || a >= l)
      return a < i.spawn
        ? { id: "elder", alive: false, at: i.spawn, frac: (a - l) / (i.spawn - l) }
        : n != null && n >= i.spawn && i.respawn
          ? a < n + i.respawn
            ? { id: "elder", alive: false, at: n + i.respawn, frac: (a - n) / i.respawn }
            : { id: "elder", alive: true, at: null, frac: 1 }
          : { id: "elder", alive: true, at: null, frac: 1 };
    if (a < o.spawn) return { id: "dragon", alive: false, at: o.spawn, frac: a / o.spawn };
    if (n != null && o.respawn) {
      const d = n + o.respawn;
      if (a < d) return { id: "dragon", alive: false, at: d < l ? d : i.spawn, frac: (a - n) / o.respawn };
    }
    return { id: "dragon", alive: true, at: null, frac: 1 };
  }
  const t = epicInfo("herald"),
    s = epicInfo("baron");
  return a < t.spawn
    ? { id: "herald", alive: false, at: t.spawn, frac: a / t.spawn }
    : a < s.spawn
      ? n != null && n < s.spawn
        ? { id: "baron", alive: false, at: s.spawn, frac: (a - t.spawn) / (s.spawn - t.spawn) }
        : { id: "herald", alive: true, at: null, frac: 1 }
      : n != null && n >= s.spawn && s.respawn && a < n + s.respawn
        ? { id: "baron", alive: false, at: n + s.respawn, frac: (a - n) / s.respawn }
        : { id: "baron", alive: true, at: null, frac: 1 };
}

// min: t9 — structure up/down (only inhibitor-tier respawns)
function structureState(e: any, a: number, n: number | null) {
  if (n == null) return { up: true, at: null };
  if (e.tier === "base" || e.type === "inhibitor") {
    const t = inhibRespawn(n);
    return t.v != null && a >= n + t.v ? { up: true, at: null } : { up: false, at: t.v != null ? n + t.v : null };
  }
  return { up: false, at: null };
}

// min: Lm — progress ring (respawn progress)
function ProgressRing({ c: e, r: a, frac: n, color: t }: { c: [number, number]; r: number; frac: number; color: string }) {
  const s = 2 * Math.PI * a;
  return (
    <circle
      cx={e[0]}
      cy={e[1]}
      r={a}
      fill="none"
      stroke={t}
      strokeWidth="0.35"
      strokeDasharray={`${s * Math.max(0, Math.min(1, n))} ${s}`}
      transform={`rotate(-90 ${e[0]} ${e[1]})`}
      strokeLinecap="round"
    />
  );
}

// min: c0 — countdown tag under an object
function TimerTag({ c: e, sec: a, dy: n = 3.4 }: { c: [number, number]; sec: number; dy?: number }) {
  return (
    <g style={{ pointerEvents: "none" }}>
      <rect x={e[0] - 2.6} y={e[1] + n - 1.5} width="5.2" height="2.2" rx="0.6" fill="rgb(0 0 0 / 0.7)" />
      <text x={e[0]} y={e[1] + n + 0.2} fontSize="1.6" fontWeight="700" fill="white" textAnchor="middle" className="tnum">
        {mmss(a)}
      </text>
    </g>
  );
}

// min: Xo — invisible clickable circle + dashed selection ring
const HitTarget = ({
  c: e,
  r: a,
  onClick: n,
  label: t,
  sel: s,
}: {
  c: [number, number];
  r: number;
  onClick: () => void;
  label: string;
  sel?: boolean;
}) => (
  <g>
    {s && <circle cx={e[0]} cy={e[1]} r={a + 0.6} fill="none" stroke="white" strokeWidth="0.35" strokeDasharray="1 0.6" />}
    <circle
      cx={e[0]}
      cy={e[1]}
      r={a}
      fill="transparent"
      role="button"
      aria-label={t}
      tabIndex={0}
      className="outline-none"
      style={{ cursor: "pointer", outline: "none" }}
      onPointerDown={(o) => o.stopPropagation()}
      onClick={n}
      onKeyDown={(o) => (o.key === "Enter" || o.key === " ") && n()}
    />
  </g>
);

// min: r9 — dynamic SVG layer: waves, structures (+plates), camps, pits
function EconomyLayer({
  t: e,
  k: a,
  sel: n,
  setSel: t,
}: {
  t: number;
  k: (id: string) => number | null;
  sel: Sel;
  setSel: (s: Sel) => void;
}) {
  const plateFall = turretInfo("outer").plates?.fallOff ?? 360;
  const waves = useMemo(() => waveTimes(e), [e]);
  return (
    <g>
      {["baron", "mid", "dragon"].map((l) => {
        const d = waves.length ? waves[waves.length - 1] : null;
        const p = d != null ? e - d : -1;
        const c = WAVE_MEET_S[l];
        const met = waves.length && e >= waves[0] + c;
        const u = pointAlong(MAP.lanes[l], 0.5);
        return (
          <g key={l}>
            {met ? (
              <g opacity="0.85">
                <circle cx={u[0]} cy={u[1]} r="1.3" fill="rgb(255 255 255 / 0.12)" stroke="rgb(255 255 255 / 0.4)" strokeWidth="0.2" />
                <path
                  d={`M${u[0] - 0.7} ${u[1] - 0.7}L${u[0] + 0.7} ${u[1] + 0.7}M${u[0] + 0.7} ${u[1] - 0.7}L${u[0] - 0.7} ${u[1] + 0.7}`}
                  stroke="white"
                  strokeWidth="0.25"
                />
              </g>
            ) : null}
            {p >= 0 &&
              p < c &&
              ["blue", "red"].map((h) => {
                const w = (0.5 * p) / c;
                const siege = hasSiege(waves.length, d!);
                const v = 6 + (siege ? 1 : 0);
                const A = Array.from({ length: v }, (_k, y) =>
                  pointAlong(MAP.lanes[l], h === "blue" ? Math.max(0, w - y * 0.007) : Math.min(1, 1 - w + y * 0.007)),
                );
                const g = n?.kind === "wave" && n.lane === l && n.team === h;
                return (
                  <g key={h}>
                    {A.map((k, y) => {
                      const isSiege = siege && y === v - 1;
                      return (
                        <circle
                          key={y}
                          cx={k[0]}
                          cy={k[1]}
                          r={y === 0 ? 0.85 : isSiege ? 0.8 : 0.5}
                          fill={jt[h]}
                          opacity={isSiege ? 1 : Math.max(0.3, 1 - y * 0.12)}
                        />
                      );
                    })}
                    <HitTarget
                      c={A[3]}
                      r={2.6}
                      sel={g}
                      label={`Волна ${TEAM_RU[h]}, ${LANE_RU[l]}`}
                      onClick={() => t({ kind: "wave", lane: l, team: h })}
                    />
                  </g>
                );
              })}
          </g>
        );
      })}
      {MAP.structures.map((l: any) => {
        const d = structureState(l, e, a(l.id));
        const p = n?.kind === "structure" && n.id === l.id;
        const plates = l.tier === "outer" && e < plateFall && d.up;
        return (
          <g key={l.id}>
            <Structure s={l} dim={!d.up} />
            {!d.up && (
              <path
                d={`M${l.c[0] - 1} ${l.c[1] - 1}L${l.c[0] + 1} ${l.c[1] + 1}M${l.c[0] + 1} ${l.c[1] - 1}L${l.c[0] - 1} ${l.c[1] + 1}`}
                stroke="rgb(255 255 255 / 0.7)"
                strokeWidth="0.3"
              />
            )}
            {plates &&
              Array.from({ length: 5 }, (_m, u) => (
                <rect key={u} x={l.c[0] - 1.9 + u * 0.8} y={l.c[1] - 2.9} width="0.6" height="0.6" rx="0.1" fill="rgb(var(--gold))" />
              ))}
            {!d.up && d.at != null && <TimerTag c={l.c} sec={d.at - e} dy={3} />}
            <HitTarget
              c={l.c}
              r={2.2}
              sel={p}
              label={`${l.type === "inhibitor" ? "Ингибитор" : TIER_RU[l.tier ?? "nexus"]}, ${l.lane ? LANE_RU[l.lane] + ", " : ""}${TEAM_RU[l.team]}`}
              onClick={() => t({ kind: "structure", id: l.id })}
            />
          </g>
        );
      })}
      {MAP.camps.map((l: any) => {
        const d = campState(l, e, a(l.id));
        const p = n?.kind === "camp" && n.id === l.id;
        return (
          <g key={l.id}>
            <Camp type={l.type} c={l.c} dim={!d.alive} />
            {!d.alive && <ProgressRing c={l.c} r={2} frac={d.frac} color="rgb(255 255 255 / 0.6)" />}
            {!d.alive && d.at != null && <TimerTag c={l.c} sec={d.at - e} dy={3.6} />}
            <HitTarget c={l.c} r={2.2} sel={p} label={campInfo(l.type).ru} onClick={() => t({ kind: "camp", id: l.id })} />
          </g>
        );
      })}
      {["baron", "dragon"].map((l) => {
        const d = MAP.pits.find((u: any) => u.id === l);
        if (!d) return null;
        const p = pitState(l, e, a(`pit_${l}`));
        const c = l === "baron" ? "rgb(170 120 230)" : p.id === "elder" ? "rgb(230 220 200)" : "rgb(240 150 70)";
        const m = n?.kind === "epic" && n.pit === l;
        return (
          <g key={l}>
            <g opacity={p.alive ? 1 : 0.45}>
              <circle cx={d.c[0]} cy={d.c[1]} r="2.3" fill="rgb(14 16 20)" stroke={c} strokeWidth="0.5" />
              <text x={d.c[0]} y={d.c[1] + 0.75} fontSize="2.1" fontWeight="800" fill={c} textAnchor="middle" style={{ pointerEvents: "none" }}>
                {p.id === "baron" ? "Б" : p.id === "herald" ? "Г" : p.id === "elder" ? "С" : "Д"}
              </text>
            </g>
            {!p.alive && <ProgressRing c={d.c} r={3} frac={p.frac} color={c} />}
            {!p.alive && p.at != null && <TimerTag c={d.c} sec={p.at - e} dy={4.6} />}
            <HitTarget c={d.c} r={3.2} sel={m} label={p.id ? epicInfo(p.id).ru : l} onClick={() => t({ kind: "epic", pit: l })} />
          </g>
        );
      })}
    </g>
  );
}

// min: s9
function Legend() {
  const e: [ReactNode, string][] = [
    [
      <svg viewBox="-2 -2 4 4" className="size-4">
        <circle r="1.5" fill="rgb(14 16 20)" stroke={jt.blue} strokeWidth="0.45" />
        <circle r="0.6" fill={jt.blue} />
      </svg>,
      "башня",
    ],
    [
      <span className="inline-flex gap-px">
        {[0, 1, 2].map((a) => (
          <span key={a} className="size-1.5 rounded-[1px] bg-gold" />
        ))}
      </span>,
      "пластины (с 7.3 не спадают)",
    ],
    [
      <svg viewBox="-2 -2 4 4" className="size-4">
        <rect x="-1.3" y="-1.3" width="2.6" height="2.6" rx="0.6" fill="rgb(14 16 20)" stroke="rgb(90 170 255)" strokeWidth="0.4" />
      </svg>,
      "кэмп",
    ],
    [
      <span className="inline-flex gap-0.5">
        {[0, 1, 2].map((a) => (
          <span key={a} className="size-1.5 rounded-pill bg-blue" />
        ))}
      </span>,
      "волна",
    ],
    [<span className="h-3 w-4 rounded-[2px] bg-[rgb(64_150_84/0.6)]" />, "кусты"],
    [<span className="h-3 w-4 rounded-[2px] bg-[rgb(48_54_62)] ring-1 ring-[rgb(78_86_96)]" />, "стены"],
  ];
  return (
    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-txt-3">
      {e.map(([a, n]) => (
        <span key={n} className="inline-flex items-center gap-1.5">
          {a}
          {n}
        </span>
      ))}
    </div>
  );
}

// min: H5
export function DemoBadge() {
  return (
    <span className="ml-1 inline-block rounded-[4px] border border-line-strong px-1 align-middle text-[11px] font-medium leading-4 text-txt-3">
      демо
    </span>
  );
}

// min: we — label/value row
function Row({ l: e, v: a, unit: n, demo: t, hint: s }: { l: string; v: ReactNode; unit?: string; demo?: boolean; hint?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-line py-1.5 last:border-0" title={s}>
      <span className="text-sm text-txt-2">{e}</span>
      <span className="tnum text-right font-semibold">
        {a ?? "—"}
        {n && a != null && a !== "—" ? <span className="font-normal text-txt-3"> {n}</span> : null}
        {t && <DemoBadge />}
      </span>
    </div>
  );
}

// min: qe — row from a {v,demo,note} value
const ValRow = ({ l: e, x: a, unit: n }: { l: string; x: { v: any; demo?: boolean; note?: string }; unit?: string }) => (
  <Row l={e} v={a.v ?? "—"} unit={n} demo={a.demo || a.v == null} hint={a.note} />
);

// min: o9 — selected object details + "mark killed / return" action
function ObjectPanel({
  sel: e,
  t: a,
  k: n,
  toggleKill: t,
}: {
  sel: Sel;
  t: number;
  k: (id: string) => number | null;
  toggleKill: (id: string) => void;
}) {
  let s = "Нажми на объект на карте";
  let o = "Башня, кэмп, яма Барона или Дракона, волна миньонов.";
  let i: ReactNode = null;
  let l: string | null = null;
  let d = "Убит сейчас";
  if (e?.kind === "structure") {
    const u = MAP.structures.find((h: any) => h.id === e.id);
    l = u.id;
    d = "Разрушена сейчас";
    if (u.type === "inhibitor") {
      const h = inhibRespawn(n(u.id) ?? a);
      s = "Ингибитор";
      o = `${u.lane ? LANE_RU[u.lane] : ""} · ${TEAM_RU[u.team]}`;
      i = (
        <>
          <Row l="Здоровье" v="—" demo />
          <Row
            l="Респаун"
            v={h.stops ? "не возрождается" : h.v != null ? mmss(h.v) : "—"}
            demo={h.demo}
            hint="4 / 5 / 6 мин в зависимости от минуты; после 19:00 не возрождается"
          />
          <p className="pt-2 text-sm text-txt-3">
            На арте карты ингибитор стоит отдельно за третьей башней. В части гайдов он описан как часть «ингибиторной башни» — сверить в игре.
          </p>
        </>
      );
    } else if (u.type === "nexus") {
      const h = nexusInfo(a);
      s = "Нексус";
      o = `${TEAM_RU[u.team]} · стреляет сам, отдельных башен у нексуса нет`;
      i = (
        <>
          <ValRow l="Здоровье" x={h.hp} />
          <Row l="Щит" v={h.shieldPct != null ? `${h.shieldPct}%` : "—"} hint="100% до 12:00, тает к 16:00 (патч 6.2)" />
          <ValRow l="Урон" x={h.ad} />
        </>
      );
    } else {
      const h = u.tier === "inner" ? "inner" : u.tier === "outer" ? "outer" : "base";
      const w = turretInfo(h, a);
      s = TIER_RU[h];
      o = `${u.lane ? LANE_RU[u.lane] : ""} · ${TEAM_RU[u.team]}`;
      const f = w.plates;
      const v = h === "base" && !MAP.structures.some((A: any) => A.type === "inhibitor") ? inhibRespawn(n(u.id) ?? a) : null;
      i = (
        <>
          <ValRow l="Здоровье" x={w.hp} />
          <ValRow l="Броня" x={w.armor} />
          <ValRow l="Сопр. магии" x={w.mr} />
          <ValRow l="Урон сейчас" x={w.ad(a)} />
          {w.rules73 ? (
            <>
              <ValRow l="Золото за пластину" x={w.plateGold} />
              <ValRow l="Каждому в команде" x={w.teamGold} />
              {w.firstTurretBonus && <ValRow l="Бонус за первую башню" x={w.firstTurretBonus} />}
              <Row l="За саму башню" v="нет" hint="С 7.3 золото дают только пластины" />
            </>
          ) : (
            <>
              <ValRow l="Золото: добившему" x={w.plateGold} />
              <ValRow l="Золото: каждому в команде" x={w.teamGold} />
            </>
          )}
          {f && (
            <Row
              l="Пластины"
              v={a < f.fallOff ? `${f.count} × ${f.goldEach.v ?? "—"}` : "спали"}
              unit={a < f.fallOff ? "золота" : undefined}
              demo={f.goldEach.demo}
              hint={f.bonus}
            />
          )}
          {f && a < f.fallOff && Number.isFinite(f.fallOff) && <Row l="Пластины спадут через" v={mmss(f.fallOff - a)} />}
          {v && (
            <Row
              l="Респаун ингибитора"
              v={v.stops ? "не возрождается" : v.v != null ? mmss(v.v) : "—"}
              demo={v.demo}
              hint="4 / 5 / 6 мин в зависимости от минуты; после 19:00 не возрождается"
            />
          )}
        </>
      );
    }
  } else if (e?.kind === "camp") {
    const u = MAP.camps.find((f: any) => f.id === e.id);
    const h = campInfo(u.type);
    l = u.id;
    s = h.ru;
    o = u.side === "river" ? "река" : `лес ${u.side === "blue" ? "синих" : "красных"}`;
    const w = campState(u, a, n(u.id));
    i = (
      <>
        <Row l="Сейчас" v={w.alive ? "жив" : w.at != null ? `вернётся через ${mmss(w.at - a)}` : "нет"} />
        <ValRow l="Золото" x={h.gold(a / 60)} />
        <ValRow l="Опыт" x={h.xp} />
        {h.hp.v != null && <ValRow l="Здоровье" x={h.hp} />}
        <Row l="Первое появление" v={mmss(h.spawn)} demo={h.spawn == null} />
        <Row l="Респаун" v={h.respawn != null ? mmss(h.respawn) : "—"} demo={h.respawn == null} />
        {h.buff && (
          <Row
            l={h.buff.name?.split(" (")[0] ?? "Бафф"}
            v={h.buff.duration_s ? `${h.buff.duration_s} с` : "—"}
            hint={h.buff.effect}
          />
        )}
        {h.upgrades && (
          <Row
            l="Усиление баффа"
            v={`${mmss(h.upgrades.empowered)} · ${mmss(h.upgrades.evolved)}`}
            hint="Усиленный и развитый бафф (патч 6.2)"
          />
        )}
        {h.buff?.effect && <p className="pt-2 text-sm text-txt-2">{h.buff.effect}</p>}
        {h.note && <p className="pt-2 text-sm text-txt-3">{h.note}</p>}
      </>
    );
  } else if (e?.kind === "epic") {
    const u = pitState(e.pit, a, n(`pit_${e.pit}`));
    const h = u.id ?? (e.pit === "baron" ? "baron" : "dragon");
    const w = epicInfo(h);
    l = `pit_${e.pit}`;
    s = w.ru;
    o = e.pit === "baron" ? "яма Барона" : "яма Дракона";
    i = (
      <>
        <Row l="Сейчас" v={u.alive ? "на месте" : u.at != null ? `через ${mmss(u.at - a)}` : "—"} />
        <Row l="Появление" v={mmss(w.spawn)} />
        <Row
          l="Респаун"
          v={w.once ? "один на игру" : w.respawn != null ? mmss(w.respawn) : "—"}
          demo={!w.once && w.respawn == null}
        />
        {w.despawn != null && <Row l="Последний" v={mmss(w.despawn)} hint="После этого — только Старший дракон" />}
        <ValRow l="Золото: добившему" x={w.goldLocal} />
        <ValRow l="Золото: команде" x={w.goldTeam} />
        {w.hp && <Row l="Здоровье" v={`${w.hp.base} + ${w.hp.perLvl}/ур.`} />}
        {w.buff && <p className="pt-2 text-sm text-txt-2">{w.buff}</p>}
        {w.note && <p className="pt-2 text-sm text-txt-3">{w.note}</p>}
      </>
    );
  } else if (e?.kind === "wave") {
    const u = waveTimes(a);
    const h = u.length;
    const w = u[h - 1];
    const f = h ? hasSiege(h, w) : false;
    s = `Волна №${h || "—"}`;
    o = `${LANE_RU[e.lane]} · ${TEAM_RU[e.team]}`;
    i = (
      <>
        <Row l="Вышла" v={w != null ? mmss(w) : "—"} />
        <Row l="Следующая через" v={w != null ? mmss(w + WAVES.intervalAt(w) - a) : mmss(WAVES.first - a)} demo={WAVES.firstDemo} />
        <Row l="Состав" v={`3 ближних · 3 дальних${f ? " · пушка" : ""}`} demo />
        <ValRow l="Ближний" x={WAVES.melee} unit="золота" />
        <ValRow l="Дальний" x={WAVES.caster} unit="золота" />
        <ValRow l="Пушка" x={WAVES.siege} unit="золота" />
        <Row l="Вся волна" v={waveGold(f)} unit="золота" demo={WAVES.caster.demo || WAVES.melee.demo} />
        <p className="pt-2 text-sm text-txt-3">
          Интервал волн 25 с с 4:00 до 10:00 (патч 4.2), вне окна — 30 с (не подтверждено). Где волны встречаются — схема.
        </p>
      </>
    );
  }
  const p = l ? n(l) : null;
  return (
    <Card
      title={s}
      subtitle={o}
      className="min-h-[280px]"
      actions={
        l ? (
          <Button size="sm" variant={p != null ? "secondary" : "ghost"} onClick={() => t(l!)}>
            {p != null ? (
              <>
                <Undo2 /> Вернуть
              </>
            ) : (
              <>
                <X /> {d}
              </>
            )}
          </Button>
        ) : undefined
      }
    >
      {i ?? (
        <div className="grid place-items-center gap-2 py-6 text-center text-sm text-txt-3">
          <MousePointerClick className="size-6" />
          Двигай время сверху — объекты на карте живут по минуте.
        </div>
      )}
      {p != null && <p className="mt-2 text-sm text-txt-2">Отмечено: в {mmss(p)}.</p>}
    </Card>
  );
}

// min: i9
function NowOnMap({ t: e, k: a }: { t: number; k: (id: string) => number | null }) {
  const n = ["dragon", "baron"].map((l) => ({ p: l, s: pitState(l, e, a(`pit_${l}`)) }));
  const t = turretInfo("outer", e).plates;
  const s = MAP.structures.filter((l: any) => l.tier === "outer" && a(l.id) == null).length;
  const o = MAP.camps.reduce(
    (l: number, d: any) => l + (campState(d, e, a(d.id)).alive ? campInfo(d.type).gold(e / 60).v ?? 0 : 0),
    0,
  );
  const i = waveTimes(e);
  return (
    <Card inset title="Сейчас на карте">
      {n.map(({ p: l, s: d }) => (
        <Row key={l} l={d.id ? epicInfo(d.id).ru : l} v={d.alive ? "на месте" : d.at != null ? `через ${mmss(d.at - e)}` : "—"} />
      ))}
      <Row
        l="Пластины на внешних"
        v={t && e < t.fallOff ? `${s * t.count} × ${t.goldEach.v}` : "спали"}
        unit={t && e < t.fallOff ? "золота" : undefined}
      />
      <Row l="Живые кэмпы, золото" v={o} demo hint="Сумма по лагерям с известным золотом (у Хищников сумма не подтверждена)" />
      <Row l="Волн вышло" v={i.length} demo={WAVES.firstDemo} hint="Первая волна — время не подтверждено для WR" />
      <Row
        l="Пассивное золото"
        v={PASSIVE_GOLD.v != null ? Math.round(PASSIVE_GOLD.v * e) : "—"}
        unit={`(${PASSIVE_GOLD.v ?? "—"}/с)`}
        hint="3 золота в секунду (Riot, патч 4.2), с какой секунды идёт — не уточнено"
      />
    </Card>
  );
}

// min: l9
function DeathTimerTable({ t: e }: { t: number }) {
  return DEATH_TABLE.length ? (
    <Card
      title="Время до возрождения"
      subtitle="В WR зависит от минуты игры, а не от уровня (патч 4.2). Внутри отрезка — линейно (допущение)."
    >
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-9">
        {DEATH_TABLE.map((a) => {
          const n = e >= a.from && (a.to == null || e < a.to);
          return (
            <div
              key={a.from}
              className={cn("rounded-md border p-2 text-center", n ? "border-transparent bg-txt text-txt-inv" : "border-line glass-inset")}
            >
              <div className={cn("tnum text-sm", n ? "opacity-70" : "text-txt-3")}>
                {mmss(a.from)}
                {a.to != null ? `–${mmss(a.to)}` : "+"}
              </div>
              <div className="tnum font-display text-lg font-bold">
                {a.min === a.max ? a.min : `${a.min}–${a.max}`}
                <span className="text-sm font-normal"> с</span>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  ) : null;
}
