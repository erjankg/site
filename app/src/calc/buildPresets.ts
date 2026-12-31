// Стартовая сборка калькулятора + подписи слотов. Чужих гайдов нет (Эржан 2026-12-27):
// слоты пустые, сборка из данных Tencent — когда калькулятор откроем посетителям.
export type BuildSlots = (string | null)[]; // 7 слотов: ботинки, 1..5, активка

// min: Hd — [ботинки, 5 предметов, активка]
export function recommendedBuild(_champ: string): BuildSlots {
  return Array(7).fill(null);
}

// min: Uo — подписи слотов
export const SLOT_LABELS = ["Ботинки", "1", "2", "3", "4", "5", "Активка"];
