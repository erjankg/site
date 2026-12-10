// Данные/справочники калькулятора урона.
import { winrateData } from "@/data/winrate"; // min: wl — { champs: [{ dd, ru, ms, hp_b, hp_g, ... abils }], wrDate }
import { calcData } from "@/data/calc"; // min: Ld — { ITEMS, BOOTS, KEYSTONES, DUMMY }
import { CHAMPIONS } from "@/data/champions"; // min: ma — [{ id }]

// min: T9
const CALC_CHAMPS = winrateData.champs;
// min: Oa
export const CALC = calcData;

// min: J5
const normKey = (e: string) => e.toLowerCase().replace(/[^a-z]/g, "");
// min: I9 — нормализованный ключ → id чемпиона сайта
const SITE_ID_BY_KEY = Object.fromEntries(CHAMPIONS.map((e) => [normKey(e.id), e.id]));
// min: Qi — id сайта → калк-данные чемпиона
export const CALC_BY_ID = Object.fromEntries(CALC_CHAMPS.map((e) => [SITE_ID_BY_KEY[normKey(e.dd)] ?? e.dd, e]));
// min: C9
export const CALC_IDS = Object.keys(CALC_BY_ID);

// min: D9
export const DMG_TYPE_LABEL: Record<string, string> = { phys: "физ.", magic: "маг.", true: "чистый" };
// min: zd
export const DMG_TYPE_CLASS: Record<string, string> = {
  phys: "text-[rgb(var(--stat-ad))]",
  magic: "text-[rgb(var(--stat-ap))]",
  true: "text-txt",
};
// min: N9
export const ABILITY_LABEL: Record<string, string> = { P: "Пассивка", Q: "Q", W: "W", E: "E", R: "R" };
// min: G9
const KEYSTONE_NAMES: Record<string, string> = {
  electrocute: "Electrocute",
  comet: "Arcane Comet",
  darkharvest: "Dark Harvest",
  firststrike: "First Strike",
  conqueror: "Conqueror",
  lethaltempo: "Lethal Tempo",
  grasp: "Grasp of the Undying",
};
// min: L9 — en-имя руны (lowercase) → ключ KEYSTONES калькулятора
export const KEYSTONE_KEY_BY_EN = Object.fromEntries(
  Object.entries(KEYSTONE_NAMES).map(([e, a]) => [a.toLowerCase(), e]),
);
// min: to — img предмета → калк-предмет
export const CALC_ITEM_BY_IMG = Object.fromEntries(
  [...Object.values(CALC.ITEMS), ...Object.values(CALC.BOOTS)].map((e: any) => [e.img, e]),
);

// min: re — форматирование числа
export const fmt = (e: number) => Math.round(e).toLocaleString("ru-RU");
