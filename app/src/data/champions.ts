// Normalized champion list + lookup map. Recovered from bundle v43, line ~1352.
import { championsData } from "./roster"; // min: cw
import { ROSTER_ROLE_TO_ROLE, type Role } from "./roles"; // min: uw
import { normalizeSearch } from "@/lib/normalizeSearch"; // min: ca

export interface Champion {
  id: string;
  name: string;
  ru: string;
  alt: string;
  roles: Role[];
  icon: string;
  search: string;
}

// Имена Riot заменили прежние (2026-12-20): по старому имени чемпион тоже находится в поиске
const OLD_RU: Record<string, string> = {"Атрокс":"Аатрокс","Каин":"Кейн","Нуну и Виллумп":"Нуну","Ксин Жао":"Син Жао","Ка'Зикс":"Каазикс","Твистед Фэйт":"Твистед Фейт","Кай'Са":"Каиса","Кейл":"Кайл","Вай":"Ви","Шая":"Заят","Рэйкан":"Ракан","Ёнэ":"Йоне","Брэнд":"Бренд","Мэл":"Мел","Хвэй":"Хвей"};

// min: ma
export const CHAMPIONS: Champion[] = championsData.champions.map((c) => ({
  id: c.key,
  name: c.name,
  ru: c.ru,
  alt: c.ru,
  roles: c.roles.map((r) => ROSTER_ROLE_TO_ROLE[r]).filter(Boolean),
  icon: c.icon,
  search: [c.name, c.ru, c.key, OLD_RU[c.ru] ?? ""].map(normalizeSearch).join("|"),
}));

// min: Se
export const CHAMPION_BY_ID: Record<string, Champion> = Object.fromEntries(
  CHAMPIONS.map((c) => [c.id, c]),
);
