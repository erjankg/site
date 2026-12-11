// Damage-calculator catalog: curated items/boots/keystones/dummies (min: Ld = {ITEMS,BOOTS,KEYSTONES,DUMMY}),
// price/stat lookups by icon slug. Source: index.html line 1739.
// `demo: true` = numbers not verified. Stat keys: ad, ap, hp, armor, mr, as, crit, critDmg, ls, sv, ms, ah, hsp, ten,
// arPenFlat, arPenPct, mrPenFlat, mrPenPct.
// External: Mn — item catalog by id ({stats,...}) defined outside 1715–1745.
import { itemsById as ITEM_BY_ID } from "@/data/catalog"; // min: Mn

// min: w9
const ITEMS = {
  ie: { n: "Грань Бесконечности", img: "infinity-edge", cat: "AD", g: 3400, s: { ad: 65, crit: 20, critDmg: 0.3 } },
  bt: { n: "Жажда крови", img: "bloodthirster", cat: "AD", g: 3200, s: { ad: 55, ls: 18 } },
  collector: { n: "Коллекционер", img: "the-collector", cat: "AD", g: 3000, s: { ad: 50, crit: 20, arPenFlat: 12 } },
  youmuu: {
    n: "Призрачный клинок Йоумуу",
    img: "youmuus-ghostblade",
    cat: "AD",
    g: 3000,
    s: { ad: 55, arPenFlat: 18 },
    act: { n: "Призрак", d: "+40 скор. бега 6с", ms: 40, cd: 45, demo: true },
  },
  serylda: { n: "Обида Серильды", img: "seryldas-grudge", cat: "AD", g: 3000, s: { ad: 45, arPenPct: 0.3, ah: 15 } },
  mortal: { n: "Смертельное напоминание", img: "mortal-reminder", cat: "AD", g: 3000, s: { ad: 35, crit: 20, arPenPct: 0.3 } },
  bc: { n: "Чёрный разделитель", img: "black-cleaver", cat: "AD", g: 3000, s: { ad: 40, hp: 300, arPenPct: 0.24 } },
  tri: {
    n: "Сила Троицы",
    img: "trinity-force",
    cat: "AD",
    g: 3333,
    s: { ad: 35, as: 30, hp: 250, ah: 20 },
    onhit: { dt: "phys", ad: 2, named: "spellblade", n: "Чароклинок (Троица)", demo: true },
  },
  navori: { n: "Клинки Навори", img: "navori-quickblades", cat: "AD", g: 3000, s: { ad: 60, crit: 20, ah: 15 } },
  botrk: {
    n: "Клинок Погибшего Короля",
    img: "blade-of-the-ruined-king",
    cat: "AD",
    g: 3000,
    s: { ad: 30, as: 25, ls: 8 },
    onhit: { dt: "phys", pctCurHp: 0.08, min: 15, n: "Он-хит BotRK (8% тек.HP)", demo: true },
  },
  wits: {
    n: "Конец мудрости",
    img: "wits-end",
    cat: "AD",
    g: 2800,
    s: { as: 40, mr: 40, ten: 0.2 },
    onhit: { dt: "magic", flat: 45, n: "Он-хит Конца мудрости", demo: true },
  },
  luden: { n: "Эхо Людена", img: "ludens-echo", cat: "AP", g: 3200, s: { ap: 100, ah: 20 } },
  liandry: {
    n: "Мучения Лиандри",
    img: "liandrys-torment",
    cat: "AP",
    g: 3000,
    s: { ap: 95, hp: 300 },
    amp: { label: "Лиандри +6% урона по живучим", v: 0.06, demo: true },
  },
  lich: {
    n: "Лезвие лича",
    img: "lich-bane",
    cat: "AP",
    g: 3000,
    s: { ap: 80, ah: 15, ms: 8 },
    onhit: { dt: "magic", ap: 0.75, named: "spellblade", n: "Чароклинок (Лич)", demo: true },
  },
  nashor: {
    n: "Зуб Нашора",
    img: "nashors-tooth",
    cat: "AP",
    g: 3000,
    s: { ap: 85, as: 50, ah: 15 },
    onhit: { dt: "magic", flat: 15, ap: 0.2, n: "Он-хит Нашора", demo: true },
  },
  iorb: { n: "Сфера бесконечности", img: "infinity-orb", cat: "AP", g: 2900, s: { ap: 110, hp: 200 } },
  rylai: { n: "Скипетр Рилай", img: "rylais-crystal-scepter", cat: "AP", g: 2900, s: { ap: 75, hp: 400 } },
  void: { n: "Посох Бездны", img: "void-staff", cat: "AP", g: 3000, s: { ap: 85, mrPenPct: 0.35 } },
  morello: { n: "Мореллономикон", img: "morellonomicon", cat: "AP", g: 2900, s: { ap: 75, hp: 250, ah: 15 } },
  thornmail: { n: "Шипованный доспех", img: "thornmail", cat: "Защита", g: 2700, s: { armor: 55, hp: 300 } },
  sunfire: { n: "Эгида Солнечного огня", img: "sunfire-aegis", cat: "Защита", g: 2700, s: { armor: 50, hp: 400 } },
  deadmans: { n: "Хватка мертвеца", img: "dead-mans-plate", cat: "Защита", g: 2900, s: { armor: 55, hp: 300, ms: 15 } },
  frozen: { n: "Ледяное сердце", img: "frozen-heart", cat: "Защита", g: 2700, s: { armor: 70, ah: 20 } },
  heartsteel: { n: "Сердце стали", img: "heartsteel", cat: "Защита", g: 3000, s: { hp: 700 } },
  hollow: { n: "Пустотное сияние", img: "hollow-radiance", cat: "Защита", g: 2700, s: { mr: 45, hp: 350 } },
  force: { n: "Сила природы", img: "force-of-nature", cat: "Защита", g: 2900, s: { mr: 60, ms: 25, ten: 0.2 } },
  kaenic: { n: "Каэник Рукерн", img: "kaenic-rookern", cat: "Защита", g: 2800, s: { mr: 65, hp: 350 } },
  steraks: {
    n: "Мощь Стерака",
    img: "steraks-gage",
    cat: "Защита",
    g: 3000,
    s: { hp: 400 },
    act: { n: "Щит Стерака", d: "щит от бонус-HP", shield: 0.3, demo: true },
  },
  ardent: { n: "Пылкий целитель", img: "ardent-censer", cat: "Поддержка", g: 2700, s: { ap: 40, ah: 20, hsp: 12 } },
  redemption: { n: "Искупление", img: "redemption", cat: "Поддержка", g: 2500, s: { hp: 200, ah: 20, hsp: 10 } },
  protobelt: { n: "Гиперзаряд", img: "protobelt-enchant", cat: "Поддержка", g: 2900, s: { ap: 60, hp: 250, ah: 15 } },
};

// min: k9
const BOOTS = {
  plated: { n: "Стальные набойки", img: "plated-steelcaps", g: 1100, s: { armor: 20, ms: 40 } },
  merc: { n: "Ртутные ступни", img: "mercurys-treads", g: 1100, s: { mr: 25, ms: 40, ten: 0.3 } },
  swift: { n: "Сапоги проворности", img: "boots-of-swiftness", g: 1000, s: { ms: 55 } },
  ionian: { n: "Ионийские сапоги", img: "ionian-boots-of-lucidity", g: 1000, s: { ah: 20, ms: 40 } },
  sorc: { n: "Магнитный бластер", img: "magnetic-blaster", g: 1100, s: { mrPenFlat: 12, ms: 40 } },
  glutton: { n: "Прожорливые поножи", img: "gluttonous-greaves", g: 1100, s: { ls: 8, sv: 8, ms: 40 } },
  plated3: { n: "Стальные набойки III", img: "plated-steelcaps", g: 2000, t3: true, demo: true, s: { armor: 40, hp: 150, ms: 45 } },
  merc3: { n: "Ртутные ступни III", img: "mercurys-treads", g: 2000, t3: true, demo: true, s: { mr: 45, hp: 150, ms: 45, ten: 0.3 } },
  sorc3: { n: "Магнитный бластер III", img: "magnetic-blaster", g: 2200, t3: true, demo: true, s: { mrPenFlat: 18, ap: 25, ms: 45 } },
  ionian3: { n: "Ионийские сапоги III", img: "ionian-boots-of-lucidity", g: 2100, t3: true, demo: true, s: { ah: 35, ms: 45 } },
};

// min: y9
const KEYSTONES = {
  electrocute: {
    n: "Электрокьют",
    img: "electrocute",
    type: "proc",
    note: "после 3 ударов по чемпиону",
    proc: { dt: "magic", base: [30, 180], ap: 0.4, ad: 0.2 },
  },
  comet: {
    n: "Тайная комета",
    img: "arcane-comet",
    type: "proc",
    note: "прок от умений",
    demo: true,
    proc: { dt: "magic", base: [30, 100], ap: 0.2, ad: 0.1 },
  },
  darkharvest: {
    n: "Тёмная жатва",
    img: "dark-harvest",
    type: "proc",
    note: "если цель <50% HP",
    demo: true,
    cond: "lowhp",
    proc: { dt: "adaptive", base: [20, 60], ap: 0.15, ad: 0.25 },
  },
  firststrike: { n: "Первый удар", img: "first-strike", type: "amp", note: "+8% ко всему урону", demo: true, amp: 0.08 },
  conqueror: {
    n: "Завоеватель",
    img: "conqueror",
    type: "stat",
    note: "адаптивная сила за стаки",
    demo: true,
    adaptive: { ad: 25, ap: 40 },
  },
  lethaltempo: { n: "Смертельный темп", img: "lethal-tempo", type: "stat", note: "разгон скор. атаки", demo: true, s: { as: 40 } },
  grasp: {
    n: "Хватка бессмертных",
    img: "grasp-of-the-undying",
    type: "proc",
    note: "усиленная автоатака",
    demo: true,
    proc: { dt: "magic", base: [20, 60], ohp: 0.035 },
  },
};

// min: v9
const DUMMY = {
  squishy: { n: "Сквиши", ic: "🎯", hp: 2100, armor: 75, mr: 55, lvl: 11, demo: true },
  fighter: { n: "Боец", ic: "⚔", hp: 3000, armor: 120, mr: 80, lvl: 11, demo: true },
  tank: { n: "Танк", ic: "🛡", hp: 4200, armor: 190, mr: 130, lvl: 11, demo: true },
};

// min: Ld
export const CALC_CATALOG: { ITEMS: Record<string, any>; BOOTS: Record<string, any>; KEYSTONES: Record<string, any>; DUMMY: Record<string, any> } = { ITEMS, BOOTS, KEYSTONES, DUMMY };

// min: x9
const ITEMS_AND_BOOTS = { ...CALC_CATALOG.ITEMS, ...CALC_CATALOG.BOOTS };
// min: j5 — by icon slug
export const CALC_BY_IMG: Record<string, any> = Object.fromEntries(Object.values(ITEMS_AND_BOOTS).map((e: any) => [e.img, e]));

// min: Pc — item price (own price or curated `g` by id-slug)
export const itemPrice = (e: any): number | null => e.price ?? CALC_BY_IMG[e.id]?.g ?? null;
// min: S9 — item stats by id (curated first, then catalog)
export const itemStats = (e: string | null) => (e ? CALC_BY_IMG[e]?.s ?? ITEM_BY_ID[e]?.stats ?? null : null);
