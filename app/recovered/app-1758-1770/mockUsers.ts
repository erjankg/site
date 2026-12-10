// Демо-данные для страниц «Пользователи» и «Коуч карта» (макет).
// Исходный диапазон: строка ~1765 сборки v43, сразу после модуля тактической доски (Zm).

import type { RoleKey } from "@/data/roles"; // роли: top | jungle | mid | adc | support
import type { RankKey } from "@/components/RankBadge"; // min: hc принимает rank

export interface MockUser {
  id: string;
  nick: string;
  champ: string;
  role: RoleKey;
  rank: RankKey;
  online: boolean;
  friend: boolean;
  team?: string;
}

// min: Y5
export const MOCK_USERS: MockUser[] = [
  { id: "u1", nick: "Aruuke", champ: "Lux", role: "mid", rank: "master_plus", online: true, friend: true, team: "KG Wolves" },
  { id: "u2", nick: "Bekzat_jg", champ: "LeeSin", role: "jungle", rank: "challenger", online: true, friend: true, team: "KG Wolves" },
  { id: "u3", nick: "Temirlan", champ: "Darius", role: "top", rank: "diamond_plus", online: false, friend: true },
  { id: "u4", nick: "Nurik ADC", champ: "Jinx", role: "adc", rank: "master_plus", online: true, friend: false, team: "KG Wolves" },
  { id: "u5", nick: "Saikal", champ: "Thresh", role: "support", rank: "apex", online: true, friend: true, team: "KG Wolves" },
  { id: "u6", nick: "Daniyar", champ: "Yasuo", role: "mid", rank: "diamond_plus", online: false, friend: false },
  { id: "u7", nick: "Kanat", champ: "Garen", role: "top", rank: "diamond_plus", online: true, friend: false },
  { id: "u8", nick: "Aidana", champ: "Ahri", role: "mid", rank: "challenger", online: false, friend: true },
];

// min: RS — подпись роли в строке пользователя (линии карты, а не названия ролей)
export const USER_ROLE_LABEL: Record<RoleKey, string> = {
  top: "Барон",
  jungle: "Лес",
  mid: "Мид",
  adc: "Дракон",
  support: "Саппорт",
};

// min: f0 — лента событий лобби (крутится каждые 4 с)
export const LOBBY_FEED: string[] = [
  "Saikal поставила вард у дракона",
  "Коуч: «На 5:40 — все к реке, сеем дракона»",
  "Bekzat_jg провёл маршрут: красный бафф → краб",
  "Nurik ADC отметил: «башню на 7:00 не трогаем»",
  "Aruuke включила микрофон",
  "Коуч перешёл к фазе 2",
];
