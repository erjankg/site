// Поиск по сайту: чемпионы, предметы, руны, разделы. Два чемпиона подряд («шен дариус») — сразу их матчап.
// Ищет по русскому и английскому имени, по прежним именам и по буквам не в той раскладке («itу» → «шен»).
import { useEffect, useMemo, useState } from "react";
import { CHAMPION_BY_ID } from "@/data/champions";
import { items, itemsById, runes, runesById } from "@/data/catalog";
import { NAV_ALL, NAV_DESC } from "@/nav/navConfig";
import { useIndex, useRatings } from "@/live/hooks";
import { loadHero } from "@/live/store";
import { savedRank } from "@/look/filters";
import { normalizeSearch as plain } from "@/lib/normalizeSearch";
import { loc } from "@/i18n";
import type { TRank, TRole } from "@/live/types";
import { pageName } from "./groups";

export interface ChampHit {
  kind: "champ";
  id: string; // heroId
  key: string; // nameEN
  name: string;
  roles: TRole[];
  wr: number | null; // Алмаз+ на основной линии
}
export type Hit = ChampHit | { kind: "items" | "runes"; id: string; en: string; name: string; sub: string } | { kind: "page"; id: string; name: string; sub: string };

const EN = "qwertyuiop[]asdfghjkl;'zxcvbnm,.`";
const RU = "йцукенгшщзхъфывапролджэячсмитьбюё";
const swap = (s: string) => {
  const from = /[a-z]/i.test(s) ? EN : RU;
  const to = from === EN ? RU : EN;
  return s.toLowerCase().replace(/./g, (c) => (from.includes(c) ? to[from.indexOf(c)] : c));
};
// «шэн» и «шен», «фейт» и «фэйт» — одно и то же
const normalizeSearch = (s: string) => plain(s).replace(/э/g, "е");
/** 3 — начинается так имя, 2 — слово внутри имени, 1 — буквы где-то внутри. */
function score(q: string, names: (string | null | undefined)[]) {
  let best = 0;
  for (const n of names) {
    if (!n) continue;
    const s = normalizeSearch(n);
    if (s.startsWith(q)) return 3;
    if (n.split(/[\s'’-]+/).some((w) => normalizeSearch(w).startsWith(q))) best = Math.max(best, 2);
    else if (q.length > 2 && s.includes(q)) best = Math.max(best, 1);
  }
  return best;
}

export function useFind(raw: string) {
  const index = useIndex();
  const ratings = useRatings();
  // основная линия чемпиона (где его берут чаще всего) и винрейт на ней
  const main = useMemo(() => {
    const m = new Map<string, { wr: number | null; pr: number }>();
    for (const r of ratings.data?.rows ?? []) {
      if (r.rank !== "diamond_plus") continue;
      const was = m.get(r.heroId);
      if (!was || (r.pr ?? 0) > was.pr) m.set(r.heroId, { wr: r.wr, pr: r.pr ?? 0 });
    }
    return m;
  }, [ratings.data]);
  const champs = useMemo(
    () =>
      (index.data?.champions ?? []).map((c) => ({
        hit: { kind: "champ", id: c.heroId, key: c.nameEN, name: loc({ ru: c.nameRU, en: c.nameEN }), roles: c.roles, wr: main.get(c.heroId)?.wr ?? null } as ChampHit,
        names: [c.nameRU, c.nameEN, ...(CHAMPION_BY_ID[c.nameEN]?.search.split("|") ?? [])],
        pr: main.get(c.heroId)?.pr ?? 0,
      })),
    [index.data, main],
  );
  return useMemo(() => {
    const findChamp = (word: string) => {
      const q = normalizeSearch(word);
      if (q.length < 2) return null;
      const all = champs.map((c) => ({ c, s: score(q, c.names) })).filter((x) => x.s > 1);
      return all.sort((a, b) => b.s - a.s || b.c.pr - a.c.pr)[0]?.c.hit ?? null;
    };
    const look = (text: string) => {
      const q = normalizeSearch(text);
      if (!q) return { hits: [] as Hit[], pair: null as [ChampHit, ChampHit] | null, sure: false };
      let sure = false; // нашлось с начала имени или слова, а не буквы где-то внутри
      const ch = champs.map((c) => ({ c, s: score(q, c.names) })).filter((x) => x.s).sort((a, b) => b.s - a.s || b.c.pr - a.c.pr).slice(0, 8).map((x) => x.c.hit as Hit);
      const rank = <T extends { ru: string; en: string }>(list: T[], n: number) => {
        const got = list.map((i) => ({ i, s: score(q, [i.ru, i.en]) })).filter((x) => x.s).sort((a, b) => b.s - a.s || loc(a.i).localeCompare(loc(b.i))).slice(0, n);
        if (got[0]?.s > 1) sure = true;
        return got.map((x) => x.i);
      };
      const it = rank(items, 6).map((i) => ({ kind: "items", id: i.id, en: i.en, name: loc(i), sub: i.price ? String(i.price) : "" }) as Hit);
      const ru = rank(runes, 5).map((r) => ({ kind: "runes", id: r.id, en: r.en, name: loc(r), sub: "" }) as Hit);
      const pg = NAV_ALL.filter(([r, l]) => score(q, [l, pageName(r), ...(NAV_DESC[r] ?? "").split(/[,\s]+/)])).slice(0, 4).map(([r]) => ({ kind: "page", id: r, name: pageName(r), sub: NAV_DESC[r] ?? "" }) as Hit);
      // «шен дариус», «шен против дариуса», «shen vs darius»
      let pair: [ChampHit, ChampHit] | null = null;
      if (!ch.length) {
        const words = text.trim().split(/\s+(?:против|vs\.?|v|и|с|-|—)\s+|\s+/i).filter(Boolean);
        for (let k = 1; k < words.length && !pair; k++) {
          const a = findChamp(words.slice(0, k).join(" "));
          const b = findChamp(words.slice(k).join(" ")) ?? findChamp(words.slice(k).join(" ").slice(0, -1)); // «дариуса» → «дариус»
          if (a && b && a.id !== b.id) pair = [a, b];
        }
      }
      if (ch.length || pg.length || pair) sure = true;
      // «тир» → сначала раздел «Тир-листы», потом руна «Тиран»
      const head = pg.filter((p) => normalizeSearch(p.name).startsWith(q));
      return { hits: [...ch, ...head, ...it, ...ru, ...pg.filter((p) => !head.includes(p))], pair, sure };
    };
    const first = look(raw);
    if (first.sure || !normalizeSearch(raw)) return first;
    const other = look(swap(raw)); // не та раскладка: «ity» → «шен»
    if (other.sure) return { ...other, hits: [...other.hits, ...first.hits] };
    if (first.hits.length || normalizeSearch(raw).length < 5) return first;
    return look(raw.trim().slice(0, -1)); // «грани» → «грань»
  }, [raw, champs]);
}

export interface Duel {
  lane: TRole;
  rank: TRank;
  wr: number;
}
/** Винрейт первого против второго на каждой их общей линии — те же числа, что в матчапах на странице чемпиона. null — ещё грузится. */
export function useDuel(a?: string, b?: string) {
  const [got, setGot] = useState<{ key: string; list: Duel[] } | null>(null);
  const key = a && b ? `${a}|${b}` : "";
  const want = savedRank() ?? "diamond_plus";
  const rank: TRank = want === "all" ? "diamond_plus" : want; // по парам «Все ранги» Tencent не даёт
  useEffect(() => {
    if (!a || !b) return;
    let alive = true;
    Promise.all([loadHero(a), loadHero(b)]).then(
      ([x, y]) => {
        if (!alive) return;
        const list: Duel[] = [];
        for (const r of x.roles) {
          const direct = r.ranks[rank]?.matchups?.find((m) => m.heroId === b)?.wr;
          const back = y.roles.find((q) => q.role === r.role)?.ranks[rank]?.matchups?.find((m) => m.heroId === a)?.wr;
          const wr = direct ?? (back == null ? null : 100 - back);
          if (wr != null) list.push({ lane: r.role, rank, wr });
        }
        setGot({ key, list });
      },
      () => alive && setGot({ key, list: [] }),
    );
    return () => {
      alive = false;
    };
  }, [a, b, rank, key]);
  return { list: got?.key === key ? got.list : null, rank };
}

// Недавно открытое из поиска — чтобы не печатать второй раз
type Seen = { k: "champ" | "items" | "runes"; id: string };
const KEY = "wr-find-seen";
export const seen = (): Seen[] => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x: Seen) => (x.k === "champ" && x.id) || (x.k === "items" && itemsById[x.id]) || (x.k === "runes" && runesById[x.id])).slice(0, 4) : [];
  } catch {
    return [];
  }
};
export function remind(x: Seen) {
  try {
    localStorage.setItem(KEY, JSON.stringify([x, ...seen().filter((y) => y.k !== x.k || y.id !== x.id)].slice(0, 4)));
  } catch {
    /* память закрыта */
  }
}
