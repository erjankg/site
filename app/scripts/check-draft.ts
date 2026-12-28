// Проверка ИИ драфтера на примерах, где он уже ошибался (аудиты Эржана). Данные — живые, с pro-wildrift.com.
// Запуск из app/:
//   npx esbuild scripts/check-draft.ts --bundle --platform=node --format=esm --alias:@=./src \
//     "--define:import.meta.env.VITE_DATA_BASE=\"https://pro-wildrift.com/data/\"" "--define:import.meta.env={}" --outfile=<папка>/check-draft.mjs
//   node <папка>/check-draft.mjs
import { type BrainCtx, aiMove, forecast, rankMoves } from "../src/draft/brain";
import { loadDraftKb, loadDraftModel } from "../src/draft/model";
import { type DraftState, type Lane, type Side, newDraft, isDone, picksOf } from "../src/draft/rules";
import { bridgeGap } from "../src/draft/comp";
import { setLang } from "../src/i18n";

// Проверки ниже сверяют русские подсказки ИИ
setLang("ru");

let bad = 0;
const ok = (c: boolean, m: string) => {
  console.log((c ? "✓ " : "✗ ") + m);
  if (!c) bad++;
};

const [model, kb] = await Promise.all([loadDraftModel("challenger"), loadDraftKb()]);
const id = (key: string) => {
  const h = Object.entries(model.keyOf).find(([, k]) => k === key)?.[0];
  if (!h) throw new Error("нет чемпиона " + key);
  return h;
};
const ctxOf = (pins?: Partial<Record<Side, Record<string, Lane>>>): BrainCtx => ({ model, kb, teams: { blue: { name: "Синие", players: null }, red: { name: "Красные", players: null } }, ...(pins ? { pins } : {}) });

/** Готовый драфт: баны пропущены, пики по очереди шагов. Линии — [чемпион, линия]. */
function draftOf(blue: [string, Lane][], red: [string, Lane][]): { st: DraftState; pins: Record<Side, Record<string, Lane>> } {
  const st = newDraft();
  const q = { blue: blue.map(([k]) => id(k)), red: red.map(([k]) => id(k)) };
  const actions = st.steps.map((s) => (s.kind === "pick" ? q[s.side].shift()! : null));
  const pins = { blue: Object.fromEntries(blue.map(([k, l]) => [id(k), l])), red: Object.fromEntries(red.map(([k, l]) => [id(k), l])) };
  return { st: { ...st, actions }, pins };
}
const has = (xs: string[], re: RegExp) => xs.some((x) => re.test(x));

console.log("— 1. Аудит 2026-12-23: Амбесса/Джакс/Шая/Владимир/Орн против Камиллы/Ноктюрна/Орианны/Мальфита/Релл —");
{
  // Линии синих не назначены (флекс): Мальфит у красных встал бы на дракона — проверяем без назначения у красных
  const d = draftOf(
    [["Ambessa", "Baron"], ["Jax", "Jungle"], ["Xayah", "Dragon"], ["Vladimir", "Mid"], ["Ornn", "Support"]],
    [["Camille", "Baron"], ["Nocturne", "Jungle"], ["Orianna", "Mid"], ["Malphite", "Dragon"], ["Rell", "Support"]],
  );
  const fc = forecast(ctxOf({ blue: d.pins.blue }), d.st);
  const B = fc.teams.blue, R = fc.teams.red;
  console.log("  синие:", JSON.stringify(B));
  console.log("  красные:", JSON.stringify(R));
  ok(/^отход/.test(B.plan ?? ""), "у синих план «отход» (Шая и Владимир срывают вход), а не «врываться»");
  ok(/поздно$/.test(B.plan ?? ""), "синие сильнее поздно");
  ok(/^врываться/.test(R.plan ?? "") && /в середине игры$/.test(R.plan ?? ""), "красные: вход, сильнее в середине игры (не «поздно»)");
  // Красные без стрелка — но по про-играм Орианна 28% на драконе, Мальфит 29% на миде: это не «чужая линия»
  ok(!has(R.holes, /не на свою линию/), "красные не получают «не на свою линию»: Орианна-дракон и Мальфит-мид есть в про-играх");
  ok(has(B.edges, /Xayah|Vladimir|Ornn/), "синим сказано, чем они бьют этот вход");
}

console.log("— 2. Эржан: весь состав поздний (Влад, Сивир, Джакс, Шивана, Сона) —");
{
  const d = draftOf(
    [["Jax", "Baron"], ["Shyvana", "Jungle"], ["Vladimir", "Mid"], ["Sivir", "Dragon"], ["Sona", "Support"]],
    [["Darius", "Baron"], ["LeeSin", "Jungle"], ["Ahri", "Mid"], ["Draven", "Dragon"], ["Leona", "Support"]],
  );
  const fc = forecast(ctxOf(d.pins), d.st);
  console.log("  синие:", JSON.stringify(fc.teams.blue));
  console.log("  красные:", JSON.stringify(fc.teams.red));
  ok(has(fc.teams.blue.holes, /весь состав поздний/), "дыра «весь состав поздний»");
  ok(fc.blue < 50, `шанс синих ниже 50% (${fc.blue}%)`);
  ok(has(fc.teams.red.links, /1 уровня/), "у красных сетап на вторжение 1 уровня (Ли Син + Леона + …)");
  ok(has(fc.teams.blue.holes, /придут вторжением на 1 уровне/), "синих предупредили о вторжении");
}

console.log("— 2б. Чемпион без своей линии в разборе виден —");
{
  const d = draftOf(
    [["Darius", "Baron"], ["LeeSin", "Jungle"], ["Ahri", "Mid"], ["Rell", "Dragon"], ["Leona", "Support"]],
    [["Jax", "Baron"], ["Shyvana", "Jungle"], ["Vladimir", "Mid"], ["Sivir", "Dragon"], ["Sona", "Support"]],
  );
  const fc = forecast(ctxOf({ red: d.pins.red }), d.st);
  ok(has(fc.teams.blue.holes, /не на свою линию/), "две саппортки: одна встанет не на свою линию — " + fc.teams.blue.holes.filter((h) => /не на свою/.test(h)).join("; "));
}

console.log("— 3. ИИ против ИИ: 150 драфтов, никто не встаёт не на свою линию —");
{
  let off = 0, n = 0, late = 0, inv = 0, cam1 = 0, noBridge = 0;
  const ctx = ctxOf();
  for (let g = 0; g < 150; g++) {
    let st = { ...newDraft(), seed: (g * 2654435761) >>> 0 };
    const lvl = ((g % 3) + 1) as 1 | 2 | 3;
    while (!isDone(st)) st = { ...st, actions: [...st.actions, aiMove(ctx, st, lvl)] };
    const fc = forecast(ctx, st);
    n++;
    if (model.keyOf[st.actions[6] as string] === "Camille") cam1++;
    for (const s of ["blue", "red"] as const) {
      if (has(fc.teams[s].holes, /не на свою линию/)) {
        off++;
        console.log("   ✗ драфт", g, s, fc.teams[s].holes.filter((h) => /не на свою/.test(h)).join("; "));
      }
      if (has(fc.teams[s].holes, /весь состав поздний/)) late++;
      if (has(fc.teams[s].links, /1 уровня/)) inv++;
      const kbs = (side: Side) => picksOf(st, side).map((h) => kb.champs[model.keyOf[h]]).filter(Boolean);
      if (bridgeGap(kbs(s), kbs(s === "blue" ? "red" : "blue")) > 0) noBridge++;
    }
  }
  ok(off === 0, `составов с чемпионом не на своей линии: ${off} из ${n * 2}`);
  ok(late <= Math.ceil(n * 2 * 0.02), `полностью поздних составов у ИИ: ${late} из ${n * 2} (норма — не больше 2%)`);
  ok(noBridge <= Math.ceil(n * 2 * 0.05), `составов ИИ без моста против раннего соперника: ${noBridge} из ${n * 2} (норма — не больше 5%)`);
  ok(cam1 <= n * 0.25, `Камилла первым пиком: ${cam1} из ${n} (её жёстко контрят — норма не больше 25%)`);
  console.log(`  (для справки) ИИ собрал вторжение на 1 уровне в ${inv} составах из ${n * 2}`);
}

console.log("— 3б. Мост в раннюю игру (P237 + Zerg: Kayle и Shyvana в одном составе; Эржан: жадный поздний состав «рано застомпят») —");
{
  const ctx = ctxOf();
  // Синие: Кейл, Шивана, Владимир — все поздние. Красные: Дариус, Ли Син, Дрейвен — сильны с первых минут
  const q = { blue: ["Kayle", "Shyvana", "Vladimir"].map(id), red: ["Darius", "LeeSin", "Draven"].map(id) };
  const st = newDraft();
  const actions: (string | null)[] = [];
  for (const s of st.steps) {
    if (s.kind === "pick" && s.side === "blue" && !q.blue.length) break;
    actions.push(s.kind === "pick" ? q[s.side].shift() ?? null : null);
  }
  const opts = rankMoves(ctx, { ...st, actions });
  const best = opts[0];
  const early = (h: string) => (kb.champs[model.keyOf[h]]?.curve[0] ?? 0) >= 2;
  console.log("  лучшие:", opts.slice(0, 5).map((o) => `${model.keyOf[o.hero]}(${kb.champs[model.keyOf[o.hero]]?.curve.join("")})`).join(" "));
  console.log("  доводы лучшего:", best?.parts.map((p) => `${p.label.slice(0, 40)} ${p.value.toFixed(2)}`).join(" · "));
  ok(!!best && early(best.hero), `четвёртый пик синих — ранний чемпион (${best && model.keyOf[best.hero]})`);
  ok(!!best && best.parts.some((p) => /Мост в раннюю игру/.test(p.label)), "у него довод «мост в раннюю игру»");
  const late = opts.find((o) => !early(o.hero));
  ok(!!late && late.parts.some((p) => /Ранних уже не добрать/.test(p.label)), `поздний вариант (${late && model.keyOf[late.hero]}) получает «ранних уже не добрать»`);
}

console.log("— 3в. Простой состав: чем дальше в серии, тем проще (P353; Эржан: «чем глубже, тем проще») —");
{
  const ctx = ctxOf();
  const sk = (h: string) => kb.champs[model.keyOf[h]]?.skill ?? 2;
  const hard = (map: number) => {
    // ИИ против ИИ на карте №map: заблокированы 10×(map−1) случайных чемпионов, как в фирлесе
    let n = 0, all = 0;
    const pool = Object.keys(model.keyOf);
    for (let g = 0; g < 40; g++) {
      const seed = (g * 2654435761 + map) >>> 0;
      const locked = pool.filter((_, i) => ((i * 7919 + seed) % pool.length) < 10 * (map - 1)).slice(0, 10 * (map - 1));
      let st = { ...newDraft(locked), seed };
      while (!isDone(st)) st = { ...st, actions: [...st.actions, aiMove(ctx, st, 3)] };
      for (const s of ["blue", "red"] as const) for (const h of picksOf(st, s)) (all++, sk(h) >= 3 && n++);
    }
    return n / all;
  };
  const m1 = hard(1), m5 = hard(5);
  console.log(`  доля сложных (skill 3) в пиках ИИ: карта 1 — ${(m1 * 100).toFixed(1)}%, карта 5 — ${(m5 * 100).toFixed(1)}%`);
  console.log("  (для справки: на 5-й карте заблокировано 40 чемпионов, поэтому доли сравнивать с прошлой версией ИИ, а не между собой)");
  // Прямая проверка веса: сложный чемпион (skill 3) на 1-й и на 5-й карте. Блокируем 40 самых редких на турнирах — на выбор почти не влияет
  const rare = Object.keys(model.keyOf).sort((x, y) => (kb.pro.presence[model.keyOf[x]] ?? 0) - (kb.pro.presence[model.keyOf[y]] ?? 0));
  const val = (locked: string[]) => {
    const opts = rankMoves(ctx, { ...newDraft(locked), actions: Array(6).fill(null) });
    const o = opts.find((x) => sk(x.hero) >= 3 && !locked.includes(x.hero));
    return { h: o && model.keyOf[o.hero], v: o?.parts.find((x) => /Сложен в исполнении/.test(x.label))?.value ?? 0, l: o?.parts.find((x) => /Сложен в исполнении/.test(x.label))?.label };
  };
  const v1 = val([]), v5 = val(rare.slice(0, 40));
  console.log(`  ${v1.h}: карта 1 → ${v1.v}; ${v5.h}: карта 5 → ${v5.v} «${v5.l}»`);
  ok(v1.v < 0 && v5.v < v1.v, "штраф сложному на 5-й карте больше, чем на 1-й");
  ok(/5-й карте/.test(v5.l ?? ""), "на 5-й карте довод называет номер карты");
}

console.log("— 4. Порядок пиков (Эржан 2026-12-23) —");
{
  const ctx = ctxOf();
  const at = (actions: (string | null)[]) => rankMoves(ctx, { ...newDraft(), actions });
  const lbl = (o: ReturnType<typeof rankMoves>[number] | undefined, re: RegExp) => !!o && o.parts.some((p) => re.test(p.label));
  const find = (opts: ReturnType<typeof rankMoves>, k: string) => opts.find((o) => model.keyOf[o.hero] === k);
  const first = at(Array(6).fill(null));
  ok(lbl(find(first, "Ezreal"), /имба этого патча/), "Эзреаль на первом пике: «открывают рано — имба патча»");
  const cam = find(first, "Camille");
  ok(lbl(cam, /профи берут его позже/), "Камилла на первом пике: «так рано его законтрят — профи берут позже»");
  const r1 = at([...Array(6).fill(null), id("Ezreal")]);
  ok(lbl(find(r1, "Xayah"), /Закрывает им Camille/), "красные после Эзреаля: Шая «закрывает им Камиллу»");
  ok(lbl(find(r1, "Jax"), /Закрывает им Camille/), "красные после Эзреаля: Джакс «закрывает им Камиллу»");
  const r3 = at([...Array(6).fill(null), id("Ezreal"), id("Ambessa"), id("Gwen"), id("Braum"), id("Gragas")]);
  ok(r3.some((o) => lbl(o, /Следом ваши баны/)), "третий пик красных: учтены свои баны следом");
  const d = draftOf([["Xayah", "Dragon"], ["Ornn", "Support"], ["Ahri", "Mid"], ["Aatrox", "Baron"], ["Vi", "Jungle"]], [["Camille", "Baron"], ["Nautilus", "Support"], ["Orianna", "Mid"], ["Ezreal", "Dragon"], ["LeeSin", "Jungle"]]);
  const fc = forecast(ctxOf(d.pins), d.st);
  ok(has(fc.teams.blue.edges, /никуда/), "Шая против Камиллы: «неуязвимость отправляет их прицельный вход в никуда» — " + fc.teams.blue.edges.filter((e) => /никуда/.test(e)).join("; "));
}

console.log(bad ? `\nПРОВАЛОВ: ${bad}` : "\nВсё прошло");
(globalThis as { process?: { exit(c: number): void } }).process?.exit(bad ? 1 : 0);
