// Stat catalog: key, RU/EN names, color token, reference icon URLs. Bundle lines 1449–1451.
// min: ny (array), ty ({stats}), ry (= ty.stats), mc (by key), i5 (color token -> text class)

export type StatColor =
  | "stat-ad"
  | "stat-ap"
  | "stat-hp"
  | "stat-armor"
  | "stat-mr"
  | "stat-as"
  | "stat-ah"
  | "stat-crit"
  | "stat-mana"
  | "stat-ms"
  | "stat-ls"
  | "gold";

export interface StatDef {
  key: string;
  ru: string;
  en: string;
  color: StatColor;
  riftgg: string | null;
  lolwiki: string;
}

// min: ny
const STATS: StatDef[] = [
  { key: "ad", ru: "Сила атаки", en: "Attack Damage", color: "stat-ad", riftgg: "https://assets.riftgg.app/icons/stats/attack-damage.svg", lolwiki: "https://wiki.leagueoflegends.com/en-us/images/Attack_damage_icon.svg" },
  { key: "ap", ru: "Сила умений", en: "Ability Power", color: "stat-ap", riftgg: "https://assets.riftgg.app/icons/stats/ability-damage.svg", lolwiki: "https://wiki.leagueoflegends.com/en-us/images/Ability_power_icon.svg" },
  { key: "hp", ru: "Здоровье", en: "Health", color: "stat-hp", riftgg: "https://assets.riftgg.app/icons/stats/health.svg", lolwiki: "https://wiki.leagueoflegends.com/en-us/images/Health_icon.png" },
  { key: "armor", ru: "Броня", en: "Armor", color: "stat-armor", riftgg: "https://assets.riftgg.app/icons/stats/armor.svg", lolwiki: "https://wiki.leagueoflegends.com/en-us/images/Armor_icon.svg" },
  { key: "mr", ru: "Сопротивление магии", en: "Magic Resist", color: "stat-mr", riftgg: "https://assets.riftgg.app/icons/stats/magic-resist.svg", lolwiki: "https://wiki.leagueoflegends.com/en-us/images/Magic_resistance_icon.svg" },
  { key: "as", ru: "Скорость атаки", en: "Attack Speed", color: "stat-as", riftgg: "https://assets.riftgg.app/icons/stats/attack-speed.svg", lolwiki: "https://wiki.leagueoflegends.com/en-us/images/Attack_speed_icon.png" },
  { key: "ah", ru: "Ускорение умений", en: "Ability Haste", color: "stat-ah", riftgg: "https://assets.riftgg.app/icons/stats/ability-haste.webp", lolwiki: "https://wiki.leagueoflegends.com/en-us/images/Cooldown_reduction_icon.png" },
  { key: "crit", ru: "Шанс критического удара", en: "Critical Strike Chance", color: "stat-crit", riftgg: "https://assets.riftgg.app/icons/stats/crit-change.svg", lolwiki: "https://wiki.leagueoflegends.com/en-us/images/Critical_strike_chance_icon.png" },
  { key: "critdmg", ru: "Критический урон", en: "Critical Strike Damage", color: "stat-crit", riftgg: null, lolwiki: "https://wiki.leagueoflegends.com/en-us/images/Critical_strike_damage_icon.png" },
  { key: "mpen", ru: "Магическое пробивание", en: "Magic Penetration", color: "stat-ap", riftgg: "https://assets.riftgg.app/icons/stats/magic-pen.webp", lolwiki: "https://wiki.leagueoflegends.com/en-us/images/Magic_penetration_icon.svg" },
  { key: "arpen", ru: "Пробивание брони", en: "Armor Penetration", color: "stat-ad", riftgg: null, lolwiki: "https://wiki.leagueoflegends.com/en-us/images/Armor_penetration_icon.svg" },
  { key: "hsp", ru: "Эффективность лечения и щитов", en: "Heal & Shield Power", color: "stat-hp", riftgg: "https://assets.riftgg.app/icons/stats/heal-and-shield-power.webp", lolwiki: "https://wiki.leagueoflegends.com/en-us/images/Heal_and_shield_power_icon.png" },
  { key: "mana", ru: "Мана", en: "Mana", color: "stat-mana", riftgg: "https://assets.riftgg.app/icons/stats/mana.svg", lolwiki: "https://wiki.leagueoflegends.com/en-us/images/Mana_icon.svg" },
  { key: "ms", ru: "Скорость передвижения", en: "Movement Speed", color: "stat-ms", riftgg: null, lolwiki: "https://wiki.leagueoflegends.com/en-us/images/Movement_speed_icon.png" },
  { key: "ls", ru: "Вампиризм", en: "Life Steal", color: "stat-ls", riftgg: null, lolwiki: "https://wiki.leagueoflegends.com/en-us/images/Life_steal_icon.svg" },
  { key: "omni", ru: "Всестороннее вытягивание жизни", en: "Omnivamp", color: "stat-crit", riftgg: null, lolwiki: "https://wiki.leagueoflegends.com/en-us/images/Omnivamp_icon.svg" },
  { key: "tenacity", ru: "Стойкость", en: "Tenacity", color: "stat-mana", riftgg: null, lolwiki: "https://wiki.leagueoflegends.com/en-us/images/Tenacity_icon.png" },
  { key: "hpregen", ru: "Восстановление здоровья", en: "Health Regen", color: "stat-hp", riftgg: null, lolwiki: "https://wiki.leagueoflegends.com/en-us/images/Health_regeneration_icon.svg" },
  { key: "manaregen", ru: "Восстановление маны", en: "Mana Regen", color: "stat-mana", riftgg: null, lolwiki: "https://wiki.leagueoflegends.com/en-us/images/Mana_regeneration_icon.svg" },
  { key: "energy", ru: "Энергия", en: "Energy", color: "stat-as", riftgg: null, lolwiki: "https://wiki.leagueoflegends.com/en-us/images/Energy_icon.svg" },
  { key: "range", ru: "Дальность атаки", en: "Attack Range", color: "stat-ms", riftgg: null, lolwiki: "https://wiki.leagueoflegends.com/en-us/images/Range_icon.png" },
  { key: "gold", ru: "Золото", en: "Gold", color: "gold", riftgg: null, lolwiki: "https://wiki.leagueoflegends.com/en-us/images/Gold_icon.svg" },
];

// min: ty
export const statCatalog = { stats: STATS };
// min: ry
export const STAT_LIST = statCatalog.stats;
// min: mc
export const STAT_BY_KEY: Record<string, StatDef> = Object.fromEntries(STAT_LIST.map((s) => [s.key, s]));

// min: i5
export const STAT_TEXT_CLASS: Record<string, string> = {
  "stat-ad": "text-stat-ad",
  "stat-ap": "text-stat-ap",
  "stat-hp": "text-stat-hp",
  "stat-armor": "text-stat-armor",
  "stat-mr": "text-stat-mr",
  "stat-as": "text-stat-as",
  "stat-ah": "text-stat-ah",
  "stat-crit": "text-stat-crit",
  "stat-mana": "text-stat-mana",
  "stat-ms": "text-stat-ms",
  "stat-ls": "text-stat-ls",
  gold: "text-gold",
};
