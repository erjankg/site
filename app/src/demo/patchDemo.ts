// ДЕМО-данные для макетов «Патч» и «Сравнение». Числа ПРИМЕРНЫЕ — реальные данные и расчёты
// (patches.json, слепки патчей, модуль-счётчик) делает Claude Code. Макет показываем Эржану до кода.
export const DEMO = true;

export interface Patch {
  id: string;
  date: string; // ISO
  current?: boolean;
}
export const PATCHES: Patch[] = [
  { id: "7.3", date: "2026-04-20", current: true },
  { id: "7.2", date: "2026-04-06" },
  { id: "7.1", date: "2026-03-23" },
  { id: "7.0", date: "2026-03-09" },
];

export type ChangeKind = "buff" | "nerf" | "adjust" | "new" | "removed";
export interface Change {
  kind: ChangeKind;
  target: string;
  sub?: string;
  before?: string;
  after?: string;
}

export const CHANGES: Record<string, Change[]> = {
  "7.3": [
    { kind: "buff", target: "Гарен", sub: "E — Правосудие", before: "урон 14/22/30/38", after: "16/26/36/46" },
    { kind: "nerf", target: "Мордекайзер", sub: "пассивка «Железный человек»", before: "3% макс. HP в щит", after: "2%" },
    { kind: "adjust", target: "Аатрокс", sub: "базовое здоровье", before: "650 HP", after: "перераспределены базовые HP/рост" },
    { kind: "new", target: "Клинок зари", sub: "новый предмет", after: "+40 AD, пассив: первый удар наносит +30 магии" },
    { kind: "removed", target: "Несокрушимость легенд", sub: "руна удалена из игры" },
  ],
  "7.2": [
    { kind: "nerf", target: "Гарен", sub: "базовая броня", before: "36", after: "33" },
    { kind: "buff", target: "Вейн", sub: "W — Серебряные болты", before: "макс. HP урон 4%", after: "5%" },
    { kind: "adjust", target: "К'Санте", sub: "ульта — перемотка кулдауна" },
  ],
  "7.1": [
    { kind: "buff", target: "Тимо", sub: "ядовитые дротики", before: "6/12/18/24", after: "8/14/20/26" },
    { kind: "removed", target: "Старый «Клинок Разрушителя»", sub: "предмет убран" },
  ],
  "7.0": [{ kind: "new", target: "Сезон 7", sub: "новый набор предметов и рун" }],
};

// Умения/статы Гарена по патчам (ДЕМО-числа) — для режима «Чемпион vs он же».
export const GAREN_BY_PATCH: Record<string, Record<string, number>> = {
  "7.3": { "Урон Q": 180, "Урон E за тик": 46, "Броня": 118, "HP (ур. 10)": 2100, "Урон автоатаки": 165, "Ульта (казнь)": 520 },
  "7.2": { "Урон Q": 180, "Урон E за тик": 38, "Броня": 115, "HP (ур. 10)": 2050, "Урон автоатаки": 165, "Ульта (казнь)": 500 },
  "7.1": { "Урон Q": 175, "Урон E за тик": 38, "Броня": 115, "HP (ур. 10)": 2050, "Урон автоатаки": 162, "Ульта (казнь)": 500 },
  "7.0": { "Урон Q": 175, "Урон E за тик": 36, "Броня": 115, "HP (ур. 10)": 2000, "Урон автоатаки": 162, "Ульта (казнь)": 480 },
};

// Предмет «до бафа / после» (ДЕМО) — для режима «Предмет vs он же».
export interface ItemBeforeAfter {
  item: string;
  champ: string;
  patch: string;
  before: Record<string, number>;
  after: Record<string, number>;
}
export const ITEM_BEFORE_AFTER: ItemBeforeAfter = {
  item: "Меч Бога-Короля",
  champ: "Гарен",
  patch: "7.3",
  before: { AD: 60, "Урон Q": 180, "Бёрст (3 авто)": 540, "Лечение за бой": 0 },
  after: { AD: 70, "Урон Q": 198, "Бёрст (3 авто)": 612, "Лечение за бой": 180 },
};

export const DEMO_ITEMS = ["Меч Бога-Короля", "Кровожадность", "Чёрный расщепитель"];
