// Состав команды: чего не хватает, как он выигрывает и что делает с составом соперника.
// Веса — наша экспертная прикидка по правилам из docs/draft-research, а не измеренная статистика.
import type { ChampKb, DraftKb, Tag } from "./kb";
import { L } from "./lang";

export interface Note {
  id: string;
  label: string;
  value: number;
}

// P156: брузер (Jax, Rengar) — не танк, передовой не считается
export const tag = (c: ChampKb | undefined, t: Tag) => (t === "front" && c?.v?.bruiser && !c.v.tank ? Math.min(1, c.t.front ?? 0) : c?.t[t] ?? 0);
const vt = (c: ChampKb | undefined, k: NonNullable<keyof NonNullable<ChampKb["v"]>>) => c?.v?.[k] ?? 0;
const sum = (cs: ChampKb[], t: Tag) => cs.reduce((s, c) => s + tag(c, t), 0);
export const mech = (c: ChampKb | undefined, k: keyof NonNullable<ChampKb["m"]>) => c?.m?.[k] ?? 0;
const mechSum = (cs: ChampKb[], k: keyof NonNullable<ChampKb["m"]>) => cs.reduce((s, c) => s + mech(c, k), 0);
const threat = (c: ChampKb) => Math.max(tag(c, "burst"), tag(c, "dps"), tag(c, "poke"));

/** Потребности состава: сколько нужно на пятерых, сколько стоит закрыть, как это назвать. */
const NEEDS: { t: Tag; target: number; w: number; gives: string; lacks: string; givesEn: string; lacksEn: string }[] = [
  { t: "front", target: 4, w: 1.0, gives: "Даёт передовую", lacks: "нет передовой: некому стоять впереди", givesEn: "Adds a frontline", lacksEn: "no frontline: nobody to stand in front" },
  { t: "engage", target: 4, w: 1.8, gives: "Даёт вход в бой", lacks: "нечем начать драку", givesEn: "Adds engage", lacksEn: "nothing to start a fight with" },
  { t: "cc", target: 7, w: 1.6, gives: "Добавляет жёсткий контроль", lacks: "мало контроля", givesEn: "Adds hard crowd control", lacksEn: "too little crowd control" },
  { t: "dps", target: 4, w: 1.6, gives: "Даёт постоянный урон", lacks: "нет постоянного урона: танков и объекты бить нечем", givesEn: "Adds sustained damage", lacksEn: "no sustained damage: nothing to hit tanks and objectives with" },
  { t: "peel", target: 3, w: 0.7, gives: "Защищает своих керри", lacks: "керри некому прикрыть", givesEn: "Protects the carries", lacksEn: "nobody to protect the carries" },
  { t: "waveclear", target: 6, w: 0.6, gives: "Чистит волны", lacks: "плохо с зачисткой волн", givesEn: "Clears waves", lacksEn: "weak wave clear" },
];

/** Доля магического урона по тем, кто реально наносит урон (0..1), или null, если урона ещё нет. */
export function apShare(cs: ChampKb[]): number | null {
  let ap = 0;
  let all = 0;
  for (const c of cs) {
    const w = threat(c);
    all += w;
    ap += w * (c.dmg === "AP" ? 1 : c.dmg === "mix" ? 0.5 : 0);
  }
  return all ? ap / all : null;
}

/** Оценка состава самого по себе. Растёт по мере закрытия потребностей. */
export function teamNotes(cs: ChampKb[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const n of NEEDS) m.set(n.t, n.w * Math.min(1, sum(cs, n.t) / n.target));
  const ap = apShare(cs);
  if (ap != null && cs.length >= 2) {
    const skew = Math.max(0, Math.abs(ap - 0.5) - 0.3) / 0.2; // 0 при 20–80%, 1 при полном перекосе
    m.set("dmg", -2 * skew * (cs.length / 5));
  }
  if (cs.length >= 3) {
    const early = cs.reduce((s, c) => s + c.curve[0], 0) / cs.length;
    const late = cs.reduce((s, c) => s + c.curve[2], 0) / cs.length;
    m.set("curve", -0.8 * Math.max(0, 1.2 - early) - 0.6 * Math.max(0, 1.2 - late));
  }
  // Эржан: весь состав поздний (Влад, Сивир, Джакс, Шивана, Сона) — до 10-й минуты проиграны драки за реку и объекты, лес вторгают
  if (allLate(cs)) m.set("allLate", -1.4 * (cs.length / 5));
  return m;
}

/** Силён на 1 уровне: по кривой Эржана — на 1-й минуте уже ≥ 75% своего пика; без кривой — тег вторжения ≥ 2 или пик силы в начале. */
export const strongStart = (c?: ChampKb) => !!c && (c.power ? c.power[1] >= 75 : tag(c, "invade") >= 2 || c.curve[0] >= 3);
/** Слаб на 1 уровне: по кривой — на 1-й минуте ≤ 40% своего пика; без кривой — слабое начало и не вторгается. */
export const weakStart = (c?: ChampKb) => !!c && (c.power ? c.power[1] <= 40 : c.curve[0] <= 1 && tag(c, "invade") <= 1);
/** Ни одного, кто силён в начале игры: каждый слаб рано (кривая ≤ 1 на первой стадии). */
export const allLate = (cs: ChampKb[]) => cs.length >= 4 && cs.every((c) => c.curve[0] <= 1);

const DMG_WORD = (c: ChampKb) => (c.dmg === "AP" ? L("магический", "magic") : c.dmg === "AD" ? L("физический", "physical") : L("смешанный", "mixed"));

/** Что чемпион меняет в нашем составе. */
export function fitNotes(mine: ChampKb[], me: ChampKb): Note[] {
  const before = teamNotes(mine);
  const after = teamNotes([...mine, me]);
  // Первые пики почти не говорят о составе: вес растёт с каждым следующим
  const scale = 0.35 + 0.65 * Math.min(1, mine.length / 3);
  const out: Note[] = [];
  for (const n of NEEDS) {
    const d = (after.get(n.t)! - before.get(n.t)!) * scale;
    if (d >= 0.1) out.push({ id: n.t, label: L(n.gives, n.givesEn), value: d });
  }
  const dmg = (after.get("dmg") ?? 0) - (before.get("dmg") ?? 0);
  if (Math.abs(dmg) >= 0.15)
    out.push({ id: "dmg", label: dmg > 0 ? L(`Выравнивает урон: он ${DMG_WORD(me)}, а его не хватает`, `Balances damage: he deals ${DMG_WORD(me)} damage, which the comp lacks`) : L(`Перекос урона: снова ${DMG_WORD(me)}, соперник соберёт одну защиту`, `Damage skew: more ${DMG_WORD(me)} damage, the opponent builds one kind of defense`), value: dmg });
  // Первичная инициация считается отдельно: четверо «догоняющих» не начнут ни одного боя
  if (me.init && mine.length && !mine.some((c) => c.init)) out.push({ id: "init", label: L("Начинает бой первым — у вас такого ещё нет", "Starts the fight — you don't have that yet"), value: mine.length >= 3 ? 1.3 : 0.6 });
  // P115: два инициатора — врагу следить за двумя угрозами
  else if (me.init && mine.filter((c) => c.init).length === 1) out.push({ id: "init2", label: L("Второй, кто может начать бой: врагу следить за двумя", "A second fight starter: the enemy has to watch two"), value: 0.35 });
  // Одно направление (разборы Worlds): хвалим того, кто сам тянет в сторону состава; штраф — только за прямое противоречие,
  // например защитный танк в составе на вход. Керри без тегов направления нейтральны
  if (mine.length >= 2) {
    const s0 = planScores(mine);
    const id = topPlan(s0);
    if (s0[id] >= 0.7) {
      const own = planScores([me]);
      const mine1 = topPlan(own);
      const k = mine.length >= 3 ? 1 : 0.6;
      if (own[id] >= 2 && (id !== "protect" || tag(me, "peel") >= 2)) out.push({ id: "plan", label: L(`Усиливает план: ${PLAN_TEXT[id]}`, `Strengthens the plan: ${planText(id)}`), value: 0.5 * k * Math.min(1.5, own[id] / 2) });
      else if (id === "engage" && (mine1 === "protect" || mine1 === "poke") && own[mine1] >= 2.5 && own.engage < 1.5)
        out.push({ id: "plan", label: L(`Тянет в другую сторону: состав хочет ${PLAN_TEXT.engage}`, `Pulls the other way: the comp wants to ${planText("engage")}`), value: -0.6 * k });
    }
  }
  // P209: ныряльщик без того, кто зайдёт первым, ждёт ошибки врага и почти не ныряет
  if (vt(me, "diver") && mine.length >= 2 && !me.init && !mine.some((c) => c.init || vt(c, "diver")))
    out.push({ id: "diver1", label: L("Ныряльщик-одиночка: первым никто не зайдёт, он будет ждать ошибки врага", "A lone diver: nobody goes in first, he'll be waiting for an enemy mistake"), value: -0.6 * vt(me, "diver") * (mine.length >= 3 ? 1 : 0.6) });
  // P113: брузеров держат на дистанции — нужны замедления, чтобы ближние дошли до цели
  const brawlers = mine.filter((c) => tag(c, "front") >= 2 && tag(c, "dps") >= 2).length;
  if (brawlers >= 2 && mechSum(mine, "slow") < 2 && mech(me, "slow") >= 2) out.push({ id: "slow", label: L("Замедления: ближним дойти до цели", "Slows: help the melee champions reach their target"), value: 0.4 });
  const curve = (after.get("curve") ?? 0) - (before.get("curve") ?? 0);
  if (Math.abs(curve) >= 0.2) out.push({ id: "curve", label: curve > 0 ? L("Выравнивает силу по стадиям игры", "Evens out power across game stages") : L("Состав проседает в начале или в конце игры", "The comp dips early or late in the game"), value: curve });
  const late = (after.get("allLate") ?? 0) - (before.get("allLate") ?? 0);
  if (late <= -0.2) out.push({ id: "allLate", label: L("Ещё один поздний: в начале игры состав никого не продавит, к вам будут ходить в лес и забирать объекты", "Another late-game pick: early on the comp can't pressure anyone, they'll invade your jungle and take objectives"), value: late });
  // Эржан: «не должно быть так, что все чемпы слабые в начале» — ранний пик в поздний состав спасает старт, это плюс
  else if (late >= 0.2) out.push({ id: "allLate", label: L("Даёт силу в начале игры: без него весь состав поздний", "Adds early-game power: without him the whole comp is late-game"), value: late });
  return out;
}

/** Чем чемпион хорош или плох против уже взятых соперников. */
export function versusNotes(enemy: ChampKb[], me: ChampKb): Note[] {
  if (!enemy.length) return [];
  const out: Note[] = [];
  const add = (id: string, label: string, value: number) => Math.abs(value) >= 0.1 && out.push({ id, label, value });
  const over = (t: Tag, from: number, full: number) => Math.max(0, Math.min(1, (sum(enemy, t) - from) / (full - from)));
  const tanks = enemy.filter((c) => tag(c, "front") >= 3).length;

  // Команда, которая живёт контролем, теряет смысл против того, кого контролем не удержать
  if (me.ccImmune) {
    const weakDmg = enemy.reduce((s, c) => s + threat(c), 0) / enemy.length < 2 ? 1.3 : 1;
    if (me.ccImmune === 2) add("ccImmune", L("Его не удержать контролем, а у них ставка на контроль", "Crowd control can't hold him, and they rely on crowd control"), 1.8 * over("cc", 3, 8) * weakDmg);
    else add("ccImmune", L("Гасит одно их умение контроля", "Negates one of their crowd-control abilities"), 0.7 * over("cc", 3, 8));
  }
  if (tanks) {
    if ((me.shred || mech(me, "pctHp") + mech(me, "trueDmg") >= 2) && tag(me, "dps") >= 2) add("shred", L("Убивает танков, а они их уже взяли", "Kills tanks, and they already picked some"), 0.4 * Math.min(3, tanks));
    else if (tag(me, "burst") >= 3 && tag(me, "dps") <= 1 && tanks >= 2) add("burstTank", L("Взрывной урон уйдёт в танков", "Burst damage will be wasted on tanks"), -0.6 * tanks);
  }
  const soft = enemy.filter((c) => threat(c) >= 2 && tag(c, "front") <= 1 && tag(c, "mobility") <= 1).length;
  if (soft && tag(me, "engage") + tag(me, "mobility") >= 4 && tag(me, "burst") >= 2) add("dive", L("Достаёт их неподвижных керри", "Reaches their immobile carries"), 0.5 * Math.min(3, soft));
  // P100: одно отталкивание гасит сразу несколько заходов
  if (mech(me, "knockback")) add("knockback", L("Отбрасывание ломает их заход", "Knockback breaks their engage"), 0.5 * over("engage", 3, 8));
  // Снимает с себя контроль, а у них его много (Олафа уже считает ccImmune)
  if (!me.ccImmune && mech(me, "cleanse") + mech(me, "untarget") > 0) add("cleanse", L("Уходит от их контроля (снятие или неуязвимость)", "Escapes their crowd control (cleanse or invulnerability)"), 0.4 * Math.max(0, Math.min(1, (mechSum(enemy, "hardcc") - 3) / 5)));
  // Эржан: Xayah ультой срывает вход Камиллы — где бы они ни стояли. Неуязвимость против прицельного входа в одну цель
  const points = enemy.filter((c) => c.pointEngage).length;
  if (points && mech(me, "untarget")) add("untargetVsPoint", L("Неуязвимость отправляет их прицельный вход в никуда", "Invulnerability sends their targeted engage nowhere"), 0.45 * Math.min(2, points));
  const dodgers = enemy.filter((c) => mech(c, "untarget")).length;
  if (dodgers && me.pointEngage) add("pointIntoUntarget", L("Прицельный вход уйдёт в никуда: у них есть неуязвимость", "The targeted engage will go nowhere: they have invulnerability"), -0.45 * Math.min(2, dodgers));
  // P190: к нему надо подбегать — неудобная цель для состава на вход (это не отход: он никого не отбрасывает)
  const inits = enemy.filter((c) => c.init).length;
  if (vt(me, "anti_engage") && inits >= 2) add("standGround", L("Им придётся к нему подбегать, а их план — заход", "They'll have to run at him, and their plan is to engage"), 0.5 * vt(me, "anti_engage") * Math.min(1.5, inits - 1));
  // P191: их вход держится на рывках — тот, кто ломает рывки, гасит сразу несколько заходов
  if (vt(me, "anti_dash") && enemy.filter((c) => c.init && mech(c, "dash")).length >= 2) add("antiDash", L("Ломает рывки, а их вход держится на рывках", "Stops dashes, and their engage relies on dashes"), 0.6 * vt(me, "anti_dash"));
  if (tag(me, "peel") >= 2) add("antiEngage", L("Срывает их вход в бой", "Breaks up their engage"), 1.1 * over("engage", 3, 8) * (tag(me, "peel") / 3));
  if (tag(me, "engage") >= 2) add("antiPoke", L("Врывается в тех, кто бьёт издалека", "Dives onto those who hit from range"), 1.0 * over("poke", 4, 9) * (tag(me, "engage") / 3));
  // P114: в сильный отход не заходи — встретят ультами в лицо
  if (tag(me, "engage") >= 3 && tag(me, "peel") < 2) add("intoPeel", L("Их отход встретит твой заход", "Their disengage will meet your engage"), -0.7 * over("peel", 4, 9));
  // P136: урон врага одного типа — танк соберёт одну защиту
  const eap = apShare(enemy);
  if (enemy.length >= 3 && eap != null && (eap <= 0.15 || eap >= 0.85) && tag(me, "front") >= 3) add("oneDmg", L("Их урон одного типа — танк соберёт одну защиту и станет непробиваемым", "Their damage is one type — a tank builds one defense and becomes unkillable"), 0.6);
  // P110: глобальный ульт отвечает на сплит
  if (me.global && enemy.some((c) => tag(c, "split") >= 3)) add("global", L("Прилетает в бой с любой точки — ответ на их сплит", "Joins fights from anywhere — the answer to their split push"), 0.5);
  const sh = over("shield", 3, 7);
  if (sh && me.shieldBreak === "easy") add("antiShield", L("Антищит ложится в его сборку, а у них много щитов", "Anti-shield fits his build, and they have lots of shields"), 1.2 * sh);
  return out;
}

/** Лес против леса: кто придёт к кому в лес в начале игры. */
export function invadeNote(me: ChampKb, foe: ChampKb): Note | null {
  const v = Math.max(0, tag(me, "invade") - 1) * Math.max(0, (foe.invadeRisk ?? 0) - 1) - Math.max(0, tag(foe, "invade") - 1) * Math.max(0, (me.invadeRisk ?? 0) - 1);
  return v ? { id: "invade", label: v > 0 ? L("Можно вторгаться в лес: их лесник слаб в начале", "You can invade: their jungler is weak early") : L("Наш лес слаб в начале, к нам придут вторжением", "Our jungle is weak early, expect an invade"), value: v * 0.4 } : null;
}

/** Каким способом состав хочет выигрывать. */
export interface Plan {
  id: "engage" | "poke" | "pick" | "split" | "protect";
  text: string;
}
const PLAN_TEXT: Record<Plan["id"], string> = {
  engage: "врываться и выигрывать драку 5 на 5",
  poke: "изматывать издалека и забирать объекты без драки",
  pick: "ловить одиночек и драться в большинстве",
  split: "давить боковую линию и растягивать карту",
  protect: "отход: дать им зайти, сорвать вход и наказать",
};
const PLAN_EN: Record<Plan["id"], string> = {
  engage: "engage and win the 5v5 fight",
  poke: "wear them down from range and take objectives without a fight",
  pick: "catch lone targets and fight with the numbers advantage",
  split: "pressure the side lane and stretch the map",
  protect: "disengage: let them go in, break the engage and punish",
};
const planText = (id: Plan["id"]) => L(PLAN_TEXT[id], PLAN_EN[id]);
/** Насколько состав тянет в каждую сторону. Три главных: вход, отход, поук; вылов и сплит — реже. */
export function planScores(cs: ChampKb[]): Record<Plan["id"], number> {
  const n = Math.max(1, cs.length);
  const hyper = cs.some((c) => tag(c, "dps") >= 3 && c.curve[2] >= 3) ? 0.3 : 0;
  // Площадной урон — это добивание после входа, а не сам вход: без тех, кто начинает бой, он ничего не начнёт
  // (аудит драфта: Шая + Владимир давали синим «врываться», хотя они — отход)
  const follow = Math.min(1, inits(cs) / 2);
  return {
    engage: (sum(cs, "engage") + sum(cs, "aoe") * 0.7 * follow) / n,
    poke: (sum(cs, "poke") * 1.5) / n,
    pick: (sum(cs, "pick") * 1.3) / n,
    split: Math.max(0, ...cs.map((c) => tag(c, "split"))) >= 3 ? (sum(cs, "split") * 1.3) / n : 0,
    protect: ((sum(cs, "peel") * 1.2 + sum(cs, "shield") + sum(cs, "heal") * 0.5) * 0.9 + disengage(cs)) / n + hyper,
  };
}
/** Сколько в составе тех, кто начинает бой первым. */
export const inits = (cs: ChampKb[]) => cs.filter((c) => c.init).length;
/** Срыв чужого входа самим собой: неуязвимость (R Шаи, лужа Владимира), отбрасывание, «к нему надо подбегать». */
const disengage = (cs: ChampKb[]) => cs.reduce((s, c) => s + 0.8 * (mech(c, "untarget") + mech(c, "knockback") + 2 * vt(c, "anti_engage")), 0);
const topPlan = (s: Record<Plan["id"], number>) => (Object.keys(s) as Plan["id"][]).sort((a, b) => s[b] - s[a])[0];
export function planOf(cs: ChampKb[]): Plan | null {
  if (cs.length < 3) return null;
  const s = planScores(cs);
  const id = topPlan(s);
  return s[id] >= 0.8 ? { id, text: planText(id) } : null;
}

// Кто чей план ломает. Источники расходятся, поэтому вес маленький.
// Круг тем (P77): отход бьёт вход, издалека бьёт отход, вход бьёт издалека
const BEATS: Partial<Record<Plan["id"], Plan["id"][]>> = { engage: ["poke", "split"], poke: ["protect"], pick: ["split"], split: ["protect"], protect: ["engage"] };
export const planEdge = (a: Plan | null, b: Plan | null) => (!a || !b ? 0 : BEATS[a.id]?.includes(b.id) ? 1 : BEATS[b.id]?.includes(a.id) ? -1 : 0);

/** Дыры готового (или почти готового) состава — словами. */
export function holesOf(cs: ChampKb[]): string[] {
  if (cs.length < 4) return [];
  const out = NEEDS.filter((n) => sum(cs, n.t) < n.target * 0.45).map((n) => L(n.lacks, n.lacksEn));
  if (!cs.some((c) => c.init) && sum(cs, "engage") >= 4 * 0.45) out.push(L("бой хорошо продолжают, но некому начать его первым", "good at following up a fight, but nobody to start it"));
  if (!planOf(cs)) out.push(L("нет понятного плана: ни входа, ни отхода, ни дальности", "no clear plan: no engage, no disengage, no range"));
  // P97: вход и добивание должны совпадать по темпу
  if (sum(cs, "engage") >= 6 && sum(cs, "burst") + sum(cs, "aoe") < 5 && sum(cs, "poke") >= 4) out.push(L("вход есть, а добить нечем: урон издалека не успеет за заходом", "there's engage but nothing to finish with: ranged damage can't keep up with the dive"));
  // P95 / P94: ранний состав должен уметь закрыть игру, поздний — стоять под волнами
  const t = tempoOf(cs);
  if (t === "early" && sum(cs, "objective") < 3) out.push(L("ранний состав, но нечем быстро ломать башни и Барона", "an early comp, but nothing to take towers and Baron fast"));
  if (t === "late" && sum(cs, "waveclear") < 5) out.push(L("поздний состав, но нечем чистить волны и меняться объектами", "a late comp, but nothing to clear waves and trade objectives"));
  if (allLate(cs)) out.push(L("весь состав поздний: до 10-й минуты проиграете драки за реку и объекты, к вам будут ходить в лес", "the whole comp is late-game: until minute 10 you'll lose river and objective fights, they'll invade your jungle"));
  const ap = apShare(cs);
  if (ap != null && ap <= 0.15) out.push(L("почти весь урон физический", "almost all damage is physical"));
  if (ap != null && ap >= 0.85) out.push(L("почти весь урон магический", "almost all damage is magic"));
  return out;
}

export type Tempo = "early" | "mid" | "late";
/** Когда состав сильнее всего: рано, в середине или поздно (P93). null — ровно.
 *  Три стадии, а не «начало против конца»: состав из Камиллы, Ноктюрна, Орианны, Мальфита и Релл пикует в середине,
 *  а сравнение начала с концом называло его «поздним» (аудит драфта). */
export function tempoOf(cs: ChampKb[]): Tempo | null {
  if (cs.length < 4) return null;
  const avg = [0, 1, 2].map((i) => cs.reduce((s, c) => s + c.curve[i], 0) / cs.length);
  const order = [0, 1, 2].sort((a, b) => avg[b] - avg[a]);
  if (avg[order[0]] - avg[order[1]] >= 0.3) return (["early", "mid", "late"] as const)[order[0]];
  const d = avg[0] - avg[2];
  return d >= 0.6 ? "early" : d <= -0.6 ? "late" : null;
}

/** Ранний чемпион: в начале игры не слабее среднего (кривая ≥ 2). */
const isEarly = (c: ChampKb) => c.curve[0] >= 2;
/** P237 «мост»: поздний состав держится, если в нём 2–3 ранних. Против соперника с сильным началом (≥ 2 чемпа с кривой 3 в начале)
 *  без моста его задавят до 2–3 предметов (Zerg: Kayle + Shyvana в одном составе; Эржан: жадный поздний состав «рано застомпят»).
 *  Сколько ранних не хватает до двух: 0 — мост есть или соперник не ранний. */
export function bridgeGap(mine: ChampKb[], enemy: ChampKb[]): number {
  if (enemy.filter((c) => c.curve[0] >= 3).length < 2) return 0;
  return Math.max(0, 2 - mine.filter(isEarly).length);
}
/** Пик и мост: ранний закрывает дыру — плюс; поздний, когда ранних уже не успеть добрать, — минус. */
export function bridgeNote(mine: ChampKb[], enemy: ChampKb[], me: ChampKb): Note | null {
  if (mine.length < 2 || enemy.length < 2) return null;
  const before = bridgeGap(mine, enemy);
  if (!before) return null;
  const after = bridgeGap([...mine, me], enemy);
  // Чем больше у соперника ранних, тем дороже дыра: двое — ×1, четверо — ×2
  const k = Math.min(2, 1 + 0.5 * (enemy.filter((c) => c.curve[0] >= 3).length - 2));
  if (after < before)
    return { id: "bridge", label: L("Мост в раннюю игру: у соперника сильное начало, а ранних у вас почти нет", "A bridge to the early game: the opponent starts strong and you have almost no early champions"), value: 0.6 * k * (before - after) };
  const left = 5 - mine.length - 1;
  if (after > left)
    return { id: "bridge", label: L("Ранних уже не добрать: соперник сильнее в начале и задавит до 2–3 предметов", "No room left for early champions: the opponent is stronger early and will crush you before 2–3 items"), value: -0.6 * k * (after - left) };
  return null;
}

/** Сила состава: сам по себе + против соперника. */
export function compScore(mine: ChampKb[], enemy: ChampKb[]): number {
  let s = 0;
  teamNotes(mine).forEach((v) => (s += v));
  for (const c of mine) for (const n of versusNotes(enemy, c)) s += n.value * 0.6;
  if (mine.length >= 4 && enemy.length >= 4) s -= 1.5 * bridgeGap(mine, enemy);
  return s + 0.8 * planEdge(planOf(mine), planOf(enemy));
}

/** Связки чемпиона с уже взятыми союзниками (ключи чемпионов). */
export const setupsWith = (kb: DraftKb, me: string, allies: string[]) =>
  kb.setups.filter((s) => s.champs.includes(me) && s.champs.some((c) => allies.includes(c)) && s.champs.every((c) => c === me || allies.includes(c)));
/** Готовые связки команды. */
export const setupsOf = (kb: DraftKb, team: string[]) => kb.setups.filter((s) => s.champs.every((c) => team.includes(c)));
