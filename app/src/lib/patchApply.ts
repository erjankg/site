// Накладывает историю патчей на данные калькулятора: чемпион (база, рост, числа умений, КД) и предметы (статы, цена)
// на выбранный патч. Так «сборка до патча» и «сборка после патча» считаются одним и тем же движком.
// Что не удалось разобрать автоматически — возвращаем в skipped, чтобы показать это пользователю, а не молчать.
import type { CalcChampion } from "@/data/calcChampions";
import { historyOf, valueAt } from "@/lib/patchHistory";

const num = (s: string): number | null => {
  const m = s.match(/-?\d+(?:[.,]\d+)?/);
  return m ? parseFloat(m[0].replace(",", ".")) : null;
};
const leadList = (s: string): number[] | null => {
  const m = s.match(/^\s*(\d+(?:[.,]\d+)?(?:\s*\/\s*\d+(?:[.,]\d+)?)*)/);
  return m ? m[1].split("/").map((x) => parseFloat(x.trim().replace(",", "."))) : null;
};

export interface Applied {
  applied: string[];
  skipped: string[];
}

const BASE: [RegExp, keyof CalcChampion][] = [
  [/^base hp$/i, "hp_b"],
  [/^hp\/lvl$/i, "hp_g"],
  [/^base ad$/i, "ad_b"],
  [/^(ad\/lvl|ad growth)$/i, "ad_g"],
  [/^base armor$/i, "ar_b"],
  [/^armor\/lvl$/i, "ar_g"],
  [/^base mr$/i, "mr_b"],
  [/^mr\/lvl$/i, "mr_g"],
  [/^ms$/i, "ms"],
  [/^base as$/i, "as_b"],
];

export function applyChampion(C: CalcChampion, champKey: string, state: number): { C: CalcChampion; info: Applied } {
  const out: CalcChampion = structuredClone(C);
  const info: Applied = { applied: [], skipped: [] };
  for (const row of historyOf("champions", champKey).rows) {
    const v = valueAt(row, state);
    const base = BASE.find(([re]) => re.test(row.label));
    if (base) {
      const n = num(v);
      if (n != null) {
        (out as any)[base[1]] = n;
        info.applied.push(`${row.label} ${v}`);
      }
      continue;
    }
    const am = row.label.match(/^(?:([PQWER])|Пассивка)\s*(.*)$/i);
    const key = am ? (am[1] ? am[1].toUpperCase() : "P") : null;
    const ab = key ? out.abils.find((a) => a.k === key) : null;
    if (!am || !ab) {
      info.skipped.push(`${row.label}: ${v}`);
      continue;
    }
    const tail = am[2].trim().toLowerCase();
    let done = false;
    if (/^(кд|cd)$/.test(tail)) {
      const l = leadList(v);
      if (l && (l.length === ab.cd.length || l.length === 1)) {
        ab.cd = l.length === 1 ? ab.cd.map(() => l[0]) : l;
        done = true;
      }
    } else if (tail === "" || tail === "база" || tail === "урон") {
      const l = leadList(v);
      if (l && l.length === ab.ranks.length) {
        ab.ranks.forEach((r, i) => (r.base = l[i]));
        done = true;
      }
      for (const m of v.matchAll(/(\d+(?:[.,]\d+)?)\s*%\s*(bAD|AD|AP)\b/gi)) {
        const c = parseFloat(m[1].replace(",", ".")) / 100;
        const f = m[2].toLowerCase() === "bad" ? "bad" : m[2].toLowerCase();
        ab.ranks.forEach((r: any) => (r[f] = c));
        done = true;
      }
    } else if (/^(мана|mana)$/.test(tail)) {
      const l = leadList(v);
      if (l && ab.mp && (l.length === ab.mp.length || l.length === 1)) {
        ab.mp = l.length === 1 ? ab.mp.map(() => l[0]) : l;
        done = true;
      }
    } else if (/^(щит|shield|хил|heal)$/.test(tail)) {
      // Плоская часть по рангам; если в строке есть ещё скейлы (+ N% AP) — они не считаются, отмечаем «только база».
      const kind = /щит|shield/.test(tail) ? "shield" : "heal";
      const l = leadList(v);
      if (l && l.length === ab.ranks.length && !/[–]/.test(v)) {
        ab.fx = { ...(ab.fx ?? {}), [kind]: l };
        done = true;
        if (/[+%]/.test(v)) {
          info.applied.push(`${row.label} ${v} (только база, скейл не считается)`);
          continue;
        }
      }
    } else if (/^(bad|ad|ap)$/.test(tail)) {
      const n = num(v);
      if (n != null) {
        ab.ranks.forEach((r: any) => (r[tail] = n / 100));
        done = true;
      }
    }
    done ? info.applied.push(`${row.label} ${v}`) : info.skipped.push(`${row.label}: ${v}`);
  }
  return { C: out, info };
}

const ITEM_STAT: [RegExp, string, ((n: number) => number)?][] = [
  [/^ad$/i, "ad"],
  [/^ap$/i, "ap"],
  [/^hp$/i, "hp"],
  [/^as$/i, "as"],
  [/^ah$/i, "ah"],
  [/^(броня|armor)$/i, "armor"],
  [/^(мр|mr)$/i, "mr"],
  [/^(physical vamp|lifesteal)$/i, "ls"],
  [/^omnivamp$/i, "omni"],
  [/^(сила хила\/щитов)$/i, "hsp"],
];

/** calcItem — запись из CALC_ITEM_BY_IMG, en — английское имя предмета для истории. */
export function applyItem(calcItem: any, en: string | undefined, state: number): any {
  if (!calcItem || !en) return calcItem;
  const out = structuredClone(calcItem);
  out.s = { ...(out.s ?? {}) };
  for (const row of historyOf("items", en).rows) {
    const v = valueAt(row, state);
    const n = num(v);
    if (n == null) continue;
    if (/^цена$/i.test(row.label)) {
      out.g = n;
      continue;
    }
    if (/^ms$/i.test(row.label) && !v.includes("%")) {
      out.s.ms = n;
      continue;
    }
    if (/^armor pen$/i.test(row.label)) {
      if (v.includes("%")) out.s.arPenPct = n / 100;
      else out.s.arPenFlat = n;
      continue;
    }
    const hit = ITEM_STAT.find(([re]) => re.test(row.label));
    if (hit) out.s[hit[1]] = n;
  }
  return out;
}
