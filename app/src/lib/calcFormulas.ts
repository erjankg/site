// Damage-calc formulas: stat growth, resist/pen, computeStats, ability/auto-attack damage, item stat sum.
// Source: index.html tool-lines 1708–1709 (right after `wl`).
import { type CalcChampion } from "@/data/calcChampions";

// min: na — stat at level (LoL growth curve)
export const statAtLevel = (base?: number, growth?: number, lvl = 1) =>
  (base || 0) + (growth || 0) * (lvl - 1) * (0.7025 + 0.0175 * (lvl - 1));

// min: k5 — cooldown with ability haste
export const cdWithHaste = (cd?: number, ah?: number) => ((cd || 0) * 100) / (100 + Math.max(0, ah || 0));

interface ResistOpts { redFlat?: number; redPct?: number; penPct?: number; penFlat?: number }

// min: Rm — effective resist after reduction then penetration
function effectiveResist(resist?: number, o: ResistOpts = {}) {
  let n = ((resist || 0) - (o.redFlat || 0)) * (1 - (o.redPct || 0));
  return n > 0 && (n = Math.max(0, n * (1 - (o.penPct || 0)) - (o.penFlat || 0))), n;
}

// min: Bm — damage multiplier from resist
const resistMult = (e: number) => (e >= 0 ? 100 / (100 + e) : 2 - 100 / (100 - e));

// min: Px — crit multiplier
const critMult = (critBonus = 0) => 2 + critBonus;

// min: Rx — attack speed (cap 3)
const attackSpeed = (base?: number, bonusPct?: number) => Math.min(3, (base || 0) * (1 + (bonusPct || 0) / 100));

// min: Bx — healing from lifesteal/spell vamp/omnivamp (aoe → 1/3)
function healFrom(dmg: number, dt: string, A: CalcStats, aoe?: boolean) {
  const s = dt === "phys" ? A.ls : dt === "magic" ? A.sv : 0,
    o = ((dmg || 0) * (s + A.omni)) / 100;
  return aoe ? o / 3 : o;
}

export interface Amp { label: string; v: number }
export interface OnHitEffect {
  key: string; icon?: string; name?: string; n?: string;
  flat?: number; ap?: number; ad?: number; pctCurHp?: number; pctMaxHp?: number; min?: number;
  dt?: string; named?: string; demo?: boolean;
}
export interface ItemBonus {
  ad?: number; ap?: number; hp?: number; mp?: number; armor?: number; mr?: number; as?: number; ah?: number;
  arPenFlat?: number; arPenPct?: number; mrPenFlat?: number; mrPenPct?: number; ms?: number; crit?: number;
  critDmg?: number; ls?: number; sv?: number; omni?: number; ten?: number;
  amps?: Amp[]; onhit?: OnHitEffect[]; demo?: boolean;
  [k: string]: unknown;
}

export type CalcStats = ReturnType<typeof computeStats>;

// min: kl — full stat block at level with item bonuses
export function computeStats(c: CalcChampion, lvl: number, n: ItemBonus = {}) {
  const t = statAtLevel(c.ad_b, c.ad_g, lvl),
    s = statAtLevel(c.hp_b, c.hp_g, lvl),
    o = statAtLevel(0, c.as_g, lvl) + (n.as || 0);
  return {
    lvl,
    adBase: t,
    adBonus: n.ad || 0,
    ad: t + (n.ad || 0),
    ap: n.ap || 0,
    hpBase: s,
    hpBonus: n.hp || 0,
    hp: s + (n.hp || 0),
    mp: c.res === "Mana" ? statAtLevel(c.mp_b, c.mp_g, lvl) + (n.mp || 0) : 0,
    armor: statAtLevel(c.ar_b, c.ar_g, lvl) + (n.armor || 0),
    mr: statAtLevel(c.mr_b, c.mr_g, lvl) + (n.mr || 0),
    ah: n.ah || 0,
    arPenFlat: n.arPenFlat || 0,
    arPenPct: n.arPenPct || 0,
    mrPenFlat: n.mrPenFlat || 0,
    mrPenPct: n.mrPenPct || 0,
    ms: (c.ms || 0) + (n.ms || 0),
    crit: Math.min(100, n.crit || 0),
    critBonus: n.critDmg || 0,
    ls: n.ls || 0,
    sv: n.sv || 0,
    omni: n.omni || 0,
    ten: n.ten || 0,
    amps: n.amps ?? [],
    onhit: n.onhit ?? [],
    asBonus: o,
    as: attackSpeed(c.as_b, o),
    asBase: c.as_b,
    res: c.res,
  };
}

// min: Ex — product of amps
const ampProduct = (amps: Amp[]) => amps.reduce((a, n) => a * (1 + (n.v || 0)), 1);

// min: y5 — ability rank at level (ult: 1/2/3 at 5/9/13 … here index 0..; others: evenly over 15 levels)
export function rankAtLevel(ranks: number, lvl: number, isUlt?: boolean) {
  return ranks <= 1
    ? 0
    : isUlt
      ? Math.max(0, Math.min(ranks - 1, lvl >= 13 ? 2 : lvl >= 9 ? 1 : 0))
      : Math.max(0, Math.min(ranks - 1, Math.floor(((lvl - 1) * ranks) / 15)));
}

// min: v5
export const abilityUnlocked = (k: string, lvl: number) => (k === "R" ? lvl >= 5 : !0);

export interface Target { hp: number; hpCur: number; armor: number; mr: number }
export interface DmgPart {
  key: string; label: string; raw: number; dt: string; crit?: boolean; onhit?: boolean; demo?: boolean;
  approx?: boolean; mult?: number; dmg?: number;
}

// min: Md — damage of one component
function componentDamage(e: any, a: CalcStats, n: Target, t: { crit?: boolean } = {}) {
  const s: DmgPart[] = [],
    o = e.dt || "phys",
    i = (key: string, label: string, raw: number) => {
      raw && s.push({ key, label, raw, dt: o });
    };
  i("base", "База умения", e.base || 0),
    i("ad", "от силы атаки", (e.ad || 0) * a.ad),
    i("bad", "от бонус-силы атаки", (e.bad || 0) * a.adBonus),
    i("ap", "от силы умений", (e.ap || 0) * a.ap),
    i("thp", "% макс. здоровья цели", (e.thp || 0) * n.hp),
    i("tcur", "% текущего здоровья цели", (e.tcur || 0) * n.hpCur),
    i("tmiss", "% потерянного здоровья цели", (e.tmiss || 0) * Math.max(0, n.hp - n.hpCur)),
    i("ohp", "% своего здоровья", (e.ohp || 0) * a.hp),
    e.flat && i("flat", e.flatLabel || "доп.", e.flat);
  let l = 1;
  if (
    (e.canCrit && t.crit && (l = critMult(a.critBonus)),
    l > 1 &&
      s.forEach((A) => {
        (A.raw *= l), (A.crit = !0);
      }),
    e.onHit)
  ) {
    const A: Record<string, { h: OnHitEffect; raw: number }> = {};
    for (const g of a.onhit as OnHitEffect[]) {
      let k =
        (g.flat || 0) + (g.ap || 0) * a.ap + (g.ad || 0) * a.ad + (g.pctCurHp || 0) * n.hpCur + (g.pctMaxHp || 0) * n.hp;
      if ((g.min && (k = Math.max(g.min, k)), !!k)) {
        if (g.named) {
          const y = A[g.named];
          (!y || y.raw < k) && (A[g.named] = { h: g, raw: k });
          continue;
        }
        s.push({ key: "onhit:" + g.key, label: g.name ?? "Он-хит", raw: k, dt: g.dt || "phys", onhit: !0, demo: g.demo });
      }
    }
    Object.values(A).forEach(({ h: g, raw: k }) =>
      s.push({ key: "onhit:" + g.key, label: g.name ?? "Он-хит", raw: k, dt: g.dt || "phys", onhit: !0, demo: g.demo }),
    );
  }
  const d = ampProduct(a.amps);
  d !== 1 &&
    s.forEach((A) => {
      A.raw *= d;
    });
  const p = effectiveResist(n.armor, { penPct: a.arPenPct, penFlat: a.arPenFlat }),
    c = effectiveResist(n.mr, { penPct: a.mrPenPct, penFlat: a.mrPenFlat }),
    m = resistMult(p),
    u = resistMult(c),
    h = s.map((A) => {
      const g = A.dt === "phys" ? m : A.dt === "magic" ? u : 1;
      return { ...A, mult: g, dmg: A.raw * g };
    }),
    w = h.reduce((A, g) => A + g.raw, 0),
    f = h.reduce((A, g) => A + g.dmg, 0),
    v: Record<string, number> = { phys: 0, magic: 0, true: 0 };
  return (
    h.forEach((A) => {
      v[A.dt] += A.dmg;
    }),
    {
      parts: h.sort((A, g) => g.dmg - A.dmg),
      raw: w,
      dmg: f,
      byType: v,
      dt: o,
      crit: l > 1,
      amp: d,
      effArmor: p,
      effMr: c,
      heal: healFrom(f, o, a, e.aoe),
      hits: undefined as number | undefined,
    }
  );
}

export type DamageResult = ReturnType<typeof componentDamage>;

// min: Td — ability damage at rank (incl. `more` extra hits)
export function abilityDamage(e: any, rank: number, A: CalcStats, target: Target, opts: { crit?: boolean } = {}) {
  const o = e.ranks?.[Math.min(rank, e.ranks.length - 1)];
  if (!o) return null;
  const i = (p: any, c?: string) => ({
      ...p,
      more: void 0,
      dt: c || e.dt || "phys",
      onHit: !!e.applyOnHit,
      canCrit: !!e.canCrit,
      aoe: !!e.aoe,
    }),
    l = componentDamage(i(o), A, target, opts);
  o.approx &&
    l.parts.forEach((p) => {
      (p.key === "ad" || p.key === "ap") && (p.approx = !0);
    });
  for (const [p, c] of (o.more ?? []).entries()) {
    const m = componentDamage(i(c, c.dt), A, target, opts);
    m.parts.forEach((u) =>
      l.parts.push({ ...u, key: `i${p + 2}:${u.key}`, label: `${p + 2}-е попадание · ${u.label}`, approx: c.approx || u.approx }),
    ),
      (l.raw += m.raw),
      (l.dmg += m.dmg),
      (l.heal += m.heal),
      Object.keys(m.byType).forEach((u) => {
        l.byType[u] += m.byType[u];
      }),
      (l.hits = (l.hits || 1) + 1);
  }
  return l.parts.sort((p, c) => c.dmg! - p.dmg!), l;
}

// min: Id — one auto attack
export const autoAttackHit = (A: CalcStats, target: Target, opts: { crit?: boolean } = {}) =>
  componentDamage({ base: 0, ad: 1, dt: "phys", onHit: !0, canCrit: !0 }, A, target, opts);

// min: x5 — expected auto attack (weighted by crit chance)
export function autoAttackAvg(A: CalcStats, target: Target) {
  const n = autoAttackHit(A, target, { crit: !1 }),
    t = autoAttackHit(A, target, { crit: !0 }),
    s = Math.min(100, A.crit) / 100;
  return { dmg: n.dmg * (1 - s) + t.dmg * s, normal: n, critHit: t, p: s };
}

export interface CalcItem {
  key?: string; img?: string; n?: string;
  s?: Record<string, number>;
  onhit?: OnHitEffect & { n?: string; demo?: boolean };
  amp?: number | { label?: string; v: number; demo?: boolean };
  demo?: boolean;
}

// min: Xi — sum item/rune stats. Pen% and tenacity stack multiplicatively.
export function sumItemStats(items: Array<CalcItem | null | undefined>): ItemBonus {
  const a: ItemBonus = { arPenPct: 0, mrPenPct: 0, amps: [], onhit: [], ten: 0, demo: !1 };
  let n = 1,
    t = 1,
    s = 1;
  for (const i of items)
    if (i) {
      for (const [l, d] of Object.entries(i.s ?? {})) {
        if (l === "arPenPct") {
          n *= 1 - d;
          continue;
        }
        if (l === "mrPenPct") {
          t *= 1 - d;
          continue;
        }
        if (l === "ten") {
          s *= 1 - d;
          continue;
        }
        a[l] = ((a[l] as number) || 0) + d;
      }
      i.onhit && a.onhit!.push({ key: i.key || i.img!, icon: i.img, name: i.onhit.n, ...(i.onhit as any) }),
        i.amp != null &&
          a.amps!.push(
            typeof i.amp == "number" ? { label: i.n ?? "", v: i.amp } : { label: i.amp.label || i.n || "", v: i.amp.v },
          ),
        (i.demo || i.onhit?.demo || (typeof i.amp == "object" && i.amp.demo)) && (a.demo = !0);
    }
  return (a.arPenPct = 1 - n), (a.mrPenPct = 1 - t), (a.ten = 1 - s), a;
}
