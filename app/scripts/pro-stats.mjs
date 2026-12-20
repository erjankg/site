// Считает про-связки, про-матчапы и про-роли по турнирным драфтам (Liquipedia, CC-BY-SA).
// Архив 2020–2023 идёт с половинным весом: связки механик живут долго, но чемпионов переделывали.
// WR пары сравнивается с ожидаемым по отдельным WR чемпионов и сжимается к нулю: мало игр = почти нет вклада.
const LANE = { top: "Baron", jungle: "Jungle", mid: "Mid", adc: "Dragon", support: "Support" };
const r = (x, n = 1) => Math.round(x * 10 ** n) / 10 ** n;

export function proStats(recent, archive, key, today = Date.now()) {
  const champ = new Map(), duo = new Map(), mu = new Map();
  const rolesN = new Map();
  // Ожидаемая частота пары считается внутри полугодия: иначе два новых чемпиона выглядят «связкой» просто потому, что вышли вместе
  const era = new Map();
  const add = (m, k, w, win) => {
    const t = m.get(k) ?? [0, 0];
    t[0] += w;
    t[1] += win ? w : 0;
    m.set(k, t);
  };
  const rows = [...recent.map((g) => [g, 1]), ...archive.map((g) => [g, 0.5])].filter(([g]) => g.winner === "blue" || g.winner === "red");
  const parsed = rows.map(([g, w]) => ({
    g, w,
    t: ["blue", "red"].map((s) => ({ win: g.winner === s, p: (g[s]?.picks ?? []).map((p) => ({ k: p.champ ? key(p.champ) : null, l: LANE[p.role] ?? null })).filter((p) => p.k) })),
  }));
  // Первая команда в таблице выигрывает чаще (её ставят первой как сильнейшую) — вычитаем это из ожидания
  const first = parsed.reduce((s, x) => s + (x.t[0].win ? 1 : 0), 0) / parsed.length;
  const eraOf = (g) => (g.date ? g.date.slice(0, 4) + (g.date.slice(5, 7) > "06" ? "b" : "a") : "?");
  for (const { g, w, t } of parsed) {
    const e = era.get(eraOf(g)) ?? { teams: 0, c: new Map() };
    era.set(eraOf(g), e);
    t.forEach((tm) => {
      e.teams += w;
      tm.p.forEach((p) => (add(champ, p.k, w, tm.win), e.c.set(p.k, (e.c.get(p.k) ?? 0) + w)));
    });
  }
  const expected = (a, b) => [...era.values()].reduce((x, e) => x + ((e.c.get(a) ?? 0) * (e.c.get(b) ?? 0)) / e.teams, 0);
  const base = (k) => { const [n, x] = champ.get(k) ?? [0, 0]; return (x + 25) / (n + 50) - 0.5; };
  const dw = new Map(), me = new Map();
  for (const { g, w, t } of parsed) {
    const recentGame = g.date && g.date >= new Date(today - 800 * 864e5).toISOString().slice(0, 10);
    t.forEach((tm, i) => {
      const side = (i ? -1 : 1) * (first - 0.5);
      for (let a = 0; a < tm.p.length; a++) {
        if (recentGame && tm.p[a].l) {
          const m = rolesN.get(tm.p[a].k) ?? {};
          m[tm.p[a].l] = (m[tm.p[a].l] ?? 0) + 1;
          rolesN.set(tm.p[a].k, m);
        }
        for (let b = a + 1; b < tm.p.length; b++) {
          const k = [tm.p[a].k, tm.p[b].k].sort().join("|");
          add(duo, k, w, tm.win);
          dw.set(k, (dw.get(k) ?? 0) + w * (0.5 + side + base(tm.p[a].k) + base(tm.p[b].k)));
        }
      }
    });
    const side = first - 0.5;
    for (const x of t[0].p) for (const y of t[1].p) {
      if (!x.l || x.l !== y.l || x.k === y.k) continue;
      const flip = x.k > y.k;
      const k = `${x.l}|${flip ? y.k : x.k}|${flip ? x.k : y.k}`;
      add(mu, k, w, flip ? t[1].win : t[0].win);
      me.set(k, (me.get(k) ?? 0) + w * (0.5 + (flip ? -1 : 1) * (side + base(x.k) - base(y.k))));
    }
  }
  const duos = [...duo].filter(([, [n]]) => n >= 25).map(([k, [n, x]]) => {
    const [a, b] = k.split("|");
    const lift = n / expected(a, b); // во сколько раз чаще берут вместе, чем случайно
    return { a, b, n: Math.round(n), wr: r((x / n) * 100), d: r(((x - dw.get(k)) / (n + 60)) * 100), lift: r(lift, 2) };
  });
  const mus = [...mu].filter(([, [n]]) => n >= 20).map(([k, [n, x]]) => {
    const [l, a, b] = k.split("|");
    return { l, a, b, n: Math.round(n), wr: r((x / n) * 100), d: r(((x - me.get(k)) / (n + 60)) * 100) };
  });
  const roles = {};
  for (const [k, m] of rolesN) {
    const n = Object.values(m).reduce((a, b) => a + b, 0);
    if (n < 10) continue;
    roles[k] = Object.fromEntries(Object.entries(m).filter(([, x]) => x >= 4 && x / n >= 0.07).map(([l, x]) => [l, r(x / n, 2)]));
  }
  return { duos, mus, roles, first };
}
