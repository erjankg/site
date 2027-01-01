// «Статы» на живых данных: patches/<current>/stats.json (лёгкий файл, ~5 КБ сжатый) +
// рост по уровням через statsAt из /data/wr-calc.mjs (кривая Wild Rift НЕ линейная).
// Список и роли чемпионов — из index.json, имя — nameRU → nameEN.
import { useEffect, useMemo, useState } from "react";
import type { BaseStatKey, ChampBaseStats } from "@/data/champBaseStats";
import type { Role } from "@/data/roles";
import { PATCH_BASE, loadPatchFile, once, ready } from "./store";
import { useIndex } from "./hooks";
import { LANE_ROLE } from "./resolve";

/** AS = [коэффициент, база, стартовый бонус, прирост за уровень]; Range — дальность в Wild Rift */
type StatRow = Record<string, number | string | number[]> & { nameEN: string; resource: string };
interface StatsFile {
  patch: string;
  champions: Record<string, StatRow>;
}
interface PatchesFile {
  current: string;
}
interface Calc {
  statsAt: (champ: { stats: StatRow }, level: number, items?: unknown[]) => Record<string, number>;
  GROWTH_FACTORS: number[];
  MAX_LEVEL: number;
}

// Абсолютный адрес счётчика: на боевом PATCH_BASE = "/data/" (относительный), в превью — CDN.
const calcUrl = () => new URL(`${PATCH_BASE}wr-calc.mjs`, location.href).href;
// Счётчик не загрузился — браузер помнит неудачу по адресу, поэтому вторая попытка идёт с меткой
let tries = 0;
export const loadCalc = () => once("calc", () => import(/* @vite-ignore */ calcUrl() + (tries++ ? `?${tries}` : "")) as Promise<Calc>);

const loadStats = () => once("stats", () => loadPatchFile<PatchesFile>("patches.json").then((p) => loadPatchFile<StatsFile>(`patches/${p.current}/stats.json`)));
const both = (): { file: StatsFile; calc: Calc } | null => {
  const file = ready<StatsFile>("stats");
  const calc = ready<Calc>("calc");
  return file && calc ? { file, calc } : null;
};

// Скорость атаки — официальная таблица Riot (7.3), дальность — Wild Rift. Чего нет для чемпиона — из ПК-версии, с пометкой «≈».

export interface LiveStats {
  champs: ChampBaseStats[];
  byId: Record<string, ChampBaseStats>;
  at: (c: ChampBaseStats, key: BaseStatKey, lvl: number) => number;
  approx: (id: string, key: BaseStatKey) => boolean;
  /** Крит. урон чемпиона, %, и его доля от обычного (Ясуо 95, Джин 85…); 100 — как у всех */
  crit: (id: string) => { dmg: number; mult: number };
  patch: string;
  loading: boolean;
  error: string | null;
}

export function useLiveStats(): LiveStats {
  const index = useIndex();
  const [st, setSt] = useState(both);
  const [error, setError] = useState<string | null>(null);
  const [again, setAgain] = useState(0);
  useEffect(() => {
    if (st) return;
    let alive = true;
    const online = () => setAgain((n) => n + 1); // связь вернулась — пробуем ещё раз
    setError(null);
    Promise.all([loadStats(), loadCalc()]).then(
      ([file, calc]) => alive && setSt({ file, calc }),
      (e) => {
        if (!alive) return;
        setError(String(e?.message ?? e));
        window.addEventListener("online", online, { once: true });
      },
    );
    return () => {
      alive = false;
      window.removeEventListener("online", online);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [again]);

  return useMemo<LiveStats>(() => {
    const empty = { crit: () => ({ dmg: 200, mult: 100 }), champs: [], byId: {}, approx: () => false, patch: "" };
    if (!st || !index.data)
      return { ...empty, at: () => NaN, loading: !error && !index.error, error: error || index.error };
    const { file, calc } = st;
    const idx = new Map(index.data.champions.map((c) => [c.heroId, c]));
    const raw: Record<string, StatRow> = {};
    const n = (v: unknown) => (typeof v === "number" ? v : 0);
    const champs: ChampBaseStats[] = Object.entries(file.champions).map(([heroId, s]) => {
      const c = idx.get(heroId);
      const id = s.nameEN;
      raw[id] = s;
      const mana = s.resource === "Mana";
      return {
        id,
        ru: c?.nameRU || s.nameEN,
        en: s.nameEN,
        roles: (c?.roles ?? []).map((r) => LANE_ROLE[r]) as Role[],
        res: s.resource,
        base: {
          hp: n(s.HP_Base), ad: n(s.AD_Base), armor: n(s.Armor_Base), mr: n(s.MR_Base),
          mana: mana ? n(s.Mana_Base) : NaN, as: s.AS ? n(calc.statsAt({ stats: s }, 1).attackSpeed) : n(s.AS_Base), range: n(s.Range ?? s.Range_Base), ms: n(s.MS_Base),
          hpregen: n(s.HPRegen_Base), mpregen: mana ? n(s.MPRegen_Base) : NaN,
        },
        grow: {
          hp: n(s.HP_Growth), ad: n(s.AD_Growth), armor: n(s.Armor_Growth), mr: n(s.MR_Growth),
          mana: mana ? n(s.Mana_Growth) : 0, as: n(s.AS_Growth), range: 0, ms: 0,
          hpregen: n(s.HPRegen_Growth), mpregen: mana ? n(s.MPRegen_Growth) : 0,
        },
      };
    });
    const byId = Object.fromEntries(champs.map((c) => [c.id, c]));

    // Сумма прироста к уровню L — та же кривая, что внутри statsAt (одна на всех).
    const G = (lvl: number) =>
      calc.GROWTH_FACTORS.slice(1, Math.max(1, Math.min(calc.MAX_LEVEL, lvl))).reduce((a, b) => a + b, 0);
    const cache = new Map<string, Record<string, number>>();
    const statsAt = (id: string, lvl: number) => {
      const k = `${id}|${lvl}`;
      let v = cache.get(k);
      if (!v) {
        v = calc.statsAt({ stats: raw[id] }, lvl);
        cache.set(k, v);
      }
      return v;
    };
    const at = (c: ChampBaseStats, key: BaseStatKey, lvl: number): number => {
      switch (key) {
        case "hp": return statsAt(c.id, lvl).maxHp;
        case "ad": return statsAt(c.id, lvl).ad;
        case "armor": return statsAt(c.id, lvl).armor;
        case "mr": return statsAt(c.id, lvl).mr;
        case "ms": return statsAt(c.id, lvl).ms;
        case "mana": return Number.isNaN(c.base.mana) ? NaN : statsAt(c.id, lvl).maxMana;
        case "range": return c.base.range;
        // Скорость атаки — официальная формула 7.3 (wr-calc.mjs); без данных WR растёт в % от базы. Регены — по той же кривой.
        case "as": return raw[c.id]?.AS ? statsAt(c.id, lvl).attackSpeed : c.base.as * (1 + (c.grow.as / 100) * G(lvl));
        default: return c.base[key] + c.grow[key] * G(lvl);
      }
    };
    const approx = (id: string, key: BaseStatKey) => (key === "as" && !raw[id]?.AS) || (key === "range" && !raw[id]?.Range);
    const crit = (id: string) => ({ dmg: n(raw[id]?.CritDmg) || 200, mult: n(raw[id]?.CritMult) || 100 });
    return { champs, byId, at, approx, crit, patch: file.patch, loading: false, error: null };
  }, [st, index.data, index.error, error]);
}
