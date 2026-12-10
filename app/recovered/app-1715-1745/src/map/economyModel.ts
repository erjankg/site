// Economy/timing model for the Map page: merges verified data/structures.json with demo data/map-economy.json.
// Source: index.html lines 1727–1732.
import economyDemo from "../../data/map-economy.json"; // min: O8 (inlined object; exact filename unknown)

// min: W8 / Sa — Vite glob import of data/structures.json (compiled to Object.assign({"../../data/structures.json": X8}))
const structuresModules = import.meta.glob("../../data/structures.json", { eager: true, import: "default" });
export const STRUCT: any = Object.values(structuresModules)[0] ?? {};
// min: yl
export const ECON: any = economyDemo;

export type Val = { v: number | null; demo: boolean; note?: string };

// min: Ve — read a number from a value or {value}/{[key]} object
export function num(e: any, a = "value"): number | null {
  if (typeof e == "number") return e;
  if (e && typeof e == "object") {
    const n = e[a] ?? e.value;
    return typeof n == "number" ? n : null;
  }
  return null;
}
// min: F8
const isDemo = (e: any) => !!(e && typeof e == "object" && (e.demo || e.verified === false));
// min: $e
export const val = (e: any, a?: string, n = false): Val => ({ v: num(e, a), demo: n || isDemo(e), note: e?.note });

// min: Y8
const CAMP_KEYS: Record<string, string | null> = {
  blue: "blueSentinel",
  red: "redBrambleback",
  gromp: "gromp",
  wolves: "murkWolves",
  raptors: "raptors",
  scuttle: "scuttleCrab",
  krugs: null,
};
// min: Nd
export const CAMP_RU: Record<string, string> = {
  blue: "Синий бафф",
  red: "Красный бафф",
  gromp: "Громп",
  wolves: "Волки",
  raptors: "Хищники",
  krugs: "Камнееды",
  scuttle: "Краб",
};

// min: vl
export function campInfo(e: string) {
  const a = CAMP_KEYS[e];
  const n = a ? ECON.jungleCamps?.[a] : null;
  if (!n)
    return {
      ru: CAMP_RU[e],
      gold: () => ({ v: null, demo: true }),
      xp: { v: null, demo: true },
      hp: { v: null, demo: true },
      spawn: null,
      respawn: num(STRUCT.camps?.respawn_s, "small_and_large"),
      known: false,
      note: "Камнееды в WR есть (статы меняли в 3.5), но золото и опыт за кэмп не подтверждены",
    } as any;
  const t = n.gold;
  return {
    ru: CAMP_RU[e],
    gold: (l: number) => {
      if (t && Array.isArray(t.scaling)) {
        let d = t.scaling[0].gold;
        for (const p of t.scaling) l >= p.atMinute && (d = p.gold);
        return { v: d, demo: !!t.demo };
      }
      return val(t, t?.total != null ? "total" : "value");
    },
    xp: val(n.xp),
    hp: val(n.hp),
    spawn: num(n.spawn_s) ?? null,
    respawn: num(n.respawn_s) ?? null,
    buff: n.buff ?? null,
    upgrades:
      (e === "blue" || e === "red") && STRUCT.camps?.buffUpgrades
        ? { empowered: STRUCT.camps.buffUpgrades.empowered_s, evolved: STRUCT.camps.buffUpgrades.evolved_s }
        : undefined,
    note: n.note,
    known: true,
  } as any;
}

// min: xt — epic monster info: "dragon" | "elder" | "herald" | "baron"
export function epicInfo(e: string): any {
  const a = ECON.epicMonsters ?? {};
  const n = STRUCT.epic ?? {};
  const t = (p: any, c: any) => num(p) ?? num(c);
  if (e === "dragon") {
    const p = a.elementalDragons ?? {},
      c = n.dragon ?? {};
    return {
      ru: "Стихийный дракон",
      spawn: t(c.firstSpawn_s, p.spawn_s) ?? 360,
      respawn: t(c.respawn_s, p.respawn_s),
      despawn: num(c.despawn_s),
      goldLocal: c.gold ? { v: c.gold.kill, demo: false } : val(p.gold, "individual"),
      goldTeam: c.gold ? { v: c.gold.team, demo: false } : { v: null, demo: true },
      buff: "Стихийный бафф навсегда · с 2-го дракона — «Убийца драконов» усиливает все",
      note: p.spawn_verified?.quote ? `«${p.spawn_verified.quote}» — сверка в игре` : undefined,
    };
  }
  if (e === "elder") {
    const p = a.elderDragon ?? {},
      c = n.elder ?? {};
    return {
      ru: "Старший дракон",
      spawn: t(c.spawn_s, p.spawn_s) ?? 1140,
      respawn: t(c.respawn_s, p.respawn_s),
      goldLocal: val(p.gold),
      goldTeam: { v: null, demo: true },
      buff: p.buff,
      note: "Появляется после того, как команда взяла Душу дракона",
    };
  }
  if (e === "herald") {
    const p = a.riftHerald ?? {},
      c = n.herald ?? {};
    return {
      ru: "Герольд",
      spawn: t(c.spawn_s, p.spawn_s) ?? 360,
      respawn: null,
      despawn: num(c.despawn_s),
      once: true,
      goldLocal: val(p.gold, "individual"),
      goldTeam: { v: null, demo: true },
      buff: p.effect,
      note: "Вернулся в 7.0: в яме Барона, один на игру. Когда уходит — не подтверждено",
    };
  }
  const s = a.baronNashor ?? {},
    o = n.baron ?? {};
  return {
    ru: "Барон Нашор",
    spawn: t(o.spawn_s, s.spawn_s) ?? 720,
    respawn: t(o.respawn_s, s.respawn_s),
    goldLocal: val(s.gold, "individual"),
    goldTeam: val(s.gold, "team"),
    buff: s.buff?.effect,
    hp: o.hp ? { base: o.hp.base, perLvl: o.hp.perLvl } : undefined,
    note: o.note ? "11:00 — офиц. патчноут 6.2; респаун 3:30 не подтверждён" : s.spawn_verified?.note,
  };
}

// min: yc — turret info by tier "outer" | "inner" | "base"
export function turretInfo(e: string) {
  const a = STRUCT.turrets?.[e] ?? {};
  const n = a.plates;
  const t = a.ad ?? {};
  return {
    hp: val(a.hp),
    armor: val(a.armor),
    mr: val(a.mr),
    ad: (o: number): Val => {
      if (t.base == null) return { v: null, demo: true };
      if (t.max != null && t.maxAt_s)
        return { v: Math.round(t.base + (t.max - t.base) * Math.min(1, o / t.maxAt_s)), demo: t.verified === false, note: t.ramp };
      if (t.growthPer30s) {
        const i = Math.max(
          0,
          Math.min(
            t.growthMaxSteps ?? 99,
            Math.floor((o - (t.growthStart_s ?? 0)) / 30) + (o >= (t.growthStart_s ?? 0) ? 1 : 0),
          ),
        );
        return { v: t.base + t.growthPer30s * i, demo: t.verified === false };
      }
      return { v: t.base, demo: t.verified === false };
    },
    goldLocal: val(a.goldLocal),
    goldGlobal: val(a.goldGlobal),
    plates: n
      ? {
          count: num(n.count) ?? 5,
          goldEach: { v: num(n.goldEach), demo: n.verified === false },
          fallOff: n.fallOff_s === null ? Infinity : num(n.fallOff_s) ?? 360,
          bonus: n.afterPlateBonusResist
            ? `+${n.afterPlateBonusResist.value} брони и сопр. магии на ${n.afterPlateBonusResist.duration_s} с после потери пластины`
            : undefined,
        }
      : null,
    label: a.label,
  };
}

// min: Gd — inhibitor respawn at given kill time
export function inhibRespawn(e: number) {
  const a = STRUCT.inhibitor?.respawn;
  if (!a?.table) return { v: null, stops: false, demo: true };
  if (a.stopsRespawningAfter_s != null && e >= a.stopsRespawningAfter_s) return { v: null, stops: true, demo: a.verified === false };
  const n = a.table.find((s: any) => s.before_s == null || e < s.before_s);
  return { v: n?.respawn_s ?? null, stops: false, demo: a.verified === false };
}

// min: K8 — nexus info at second e
export function nexusInfo(e: number) {
  const a = STRUCT.nexus ?? {};
  const n = a.shield;
  let t: number | null = null;
  n?.decayStart_s != null &&
    (t =
      e <= n.decayStart_s
        ? 100
        : e >= n.decayEnd_s
          ? 0
          : Math.round(100 * (1 - (e - n.decayStart_s) / (n.decayEnd_s - n.decayStart_s))));
  const s = a.ad?.base != null ? a.ad.base + (a.ad.growthPer30s ?? 0) * Math.floor(e / 30) : null;
  return { hp: val(a.hp), shieldPct: t, ad: { v: s, demo: true, note: "рост +8 каждые 30 с — с какого времени, не уточнено" } };
}

// min: q8 — death timer at second e (linear inside bracket)
export function deathTimer(e: number) {
  const a = STRUCT.deathTimer;
  if (a && Array.isArray(a.table)) {
    const n = a.table.find((o: any) => o.to_s == null || e < o.to_s) ?? a.table[a.table.length - 1];
    const t = n.to_s == null ? 1 : n.to_s - n.from_s;
    const s = n.to_s == null ? 0 : (e - n.from_s) / t;
    return { sec: Math.round(n.min_s + (n.max_s - n.min_s) * s), demo: a.verified === false, note: "линейно внутри отрезка — допущение" };
  }
  return { sec: null, demo: true };
}

// min: Dm
export const DEATH_TABLE: { from: number; to: number | null; min: number; max: number }[] = (STRUCT.deathTimer?.table ?? []).map(
  (e: any) => ({ from: e.from_s, to: e.to_s, min: e.min_s, max: e.max_s }),
);

const demoMinions = ECON.minions ?? {}; // min: _t
const realMinions = STRUCT.minions ?? {}; // min: ln
// min: p0
const minionGold = (e: string, a: any): Val =>
  realMinions.gold?.[e]?.value != null
    ? { v: realMinions.gold[e].value, demo: realMinions.gold[e].verified === false }
    : val(a, "value", true);

// min: Qe — minion waves
export const WAVES = {
  first: num(realMinions.firstWave_s) ?? num(demoMinions.wave?.firstSpawn_s) ?? 65,
  firstDemo: num(realMinions.firstWave_s) == null,
  intervalAt: (e: number) =>
    e >= 240 && e < 600 ? num(realMinions.waveInterval_s) ?? 30 : num(demoMinions.wave?.interval_s) ?? 30,
  melee: minionGold("melee", demoMinions.types?.melee?.gold),
  caster: minionGold("caster", demoMinions.types?.caster?.gold),
  siege: minionGold("cannon", demoMinions.types?.siege?.gold),
  phases: demoMinions.siegeCadence?.phases ?? [{ untilMinute: 999, everyNWaves: 3 }],
};

// min: vc — wave spawn times up to second e (max 400)
export function waveTimes(e: number) {
  const a: number[] = [];
  for (let n = WAVES.first; n <= e && a.length < 400; n += WAVES.intervalAt(n)) a.push(n);
  return a;
}

// min: Z8 — seconds for a wave to reach lane centre
export const WAVE_MEET_S: Record<string, number> = { baron: 30, mid: 22, dragon: 30 };

// min: G5 — does wave #e (spawned at second a) carry a siege minion
export function hasSiege(e: number, a: number) {
  const n = a / 60;
  const t = WAVES.phases.find((s: any) => n < s.untilMinute) ?? WAVES.phases[WAVES.phases.length - 1];
  return e >= 3 && (e - 3) % t.everyNWaves === 0;
}

// min: _8 — total gold of one wave
export function waveGold(e: boolean) {
  const a = WAVES.melee.v ?? 0,
    n = WAVES.caster.v ?? 0,
    t = WAVES.siege.v ?? 0;
  return 3 * a + 3 * n + (e ? t : 0);
}

// min: Es — passive gold per second
export const PASSIVE_GOLD: Val | { v: null } = realMinions.passiveGoldPerSec
  ? { v: num(realMinions.passiveGoldPerSec), demo: realMinions.passiveGoldPerSec.verified === false }
  : { v: null };

// Present in build as a dead expression statement: `$e(ln.startingGold);`
val(realMinions.startingGold);

// min: $8
export const DATA_PATCH: string = STRUCT.patch ?? "—";

// min: Nm — timeline marks
export const TIME_MARKS = [
  { t: 90, label: "1:30" },
  { t: 360, label: "6:00 дракон · Герольд" },
  { t: 660, label: "11:00 Барон" },
  { t: 1140, label: "19:00 Старший" },
  { t: 1500, label: "25:00" },
];

// min: De — seconds → "m:ss"
export const mmss = (e: number | null | undefined) =>
  e == null ? "—" : `${Math.floor(e / 60)}:${String(Math.floor(e % 60)).padStart(2, "0")}`;

// Present in build as a dead expression statement (result unused — probably a removed "sources" list):
[...(ECON.sources ?? []), ...(STRUCT.sources ?? [])]
  .filter((e: any) => e?.url)
  .map((e: any) => ({ title: e.title ?? e.url, url: e.url }));

// min: Ms — timeline length (30 min)
export const MAX_T = 30 * 60;
// min: Ts
export const LANE_RU: Record<string, string> = { baron: "Линия Барона", mid: "Мид", dragon: "Линия Дракона" };
// min: L5
export const TIER_RU: Record<string, string> = {
  outer: "Внешняя башня",
  inner: "Внутренняя башня",
  base: "Ингибиторная башня",
  nexus: "Нексус",
};
// min: mr
export const TEAM_RU: Record<string, string> = { blue: "синие", red: "красные" };
