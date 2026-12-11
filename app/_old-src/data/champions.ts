/* ============================================================
   Ростер — НАСТОЯЩИЙ, из репозитория erjankg/site
   (ветка feat/damage-calc-boevoy, data-pipeline/drafter-champions.json, 142 чемпиона).
   Файл скопирован как есть в ./drafter-champions.json. Обновил ростер в репо —
   просто скопируй файл заново, код менять не нужно.
   ============================================================ */
import raw from "./raw/drafter-champions.json";

export type Role = "top" | "jungle" | "mid" | "adc" | "support";

export const ROLES: { key: Role; label: string }[] = [
  { key: "top", label: "Топ" },
  { key: "jungle", label: "Лес" },
  { key: "mid", label: "Мид" },
  { key: "adc", label: "Дракон" },
  { key: "support", label: "Саппорт" },
];
export const ROLE_LABEL: Record<Role, string> = Object.fromEntries(ROLES.map((r) => [r.key, r.label])) as Record<Role, string>;

/** роли в JSON → ключи UI */
const ROLE_MAP: Record<string, Role> = { Top: "top", Jungle: "jungle", Mid: "mid", Adc: "adc", Support: "support" };

export interface Champion {
  /** ddragon-ключ (key в JSON) */
  id: string;
  /** англ. имя как в движке (бывают короткие: «Au. Sol», «Tw. Fate») */
  name: string;
  /** русское имя */
  ru: string;
  /** второе имя для подсказок: если показываем англ. — тут русское, и наоборот */
  alt: string;
  roles: Role[];
  /** иконка из JSON */
  icon: string;
  /** склеенный индекс поиска: name + ru + key, нормализованные */
  search: string;
}

/** Нормализация: регистр, ё→е, й→и, без пробелов/точек/апострофов и диакритики.
 *  «Kai'Sa» / «kaisa» / «Кайса» / «Каиса» / «ли син» / «LeeSin» → сравниваются одинаково.
 *  (й→и нужно, т.к. в данных бывает «Каиса», а люди пишут «кайса».) */
export const norm = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ё/g, "е").replace(/й/g, "и").replace(/[^a-zа-я0-9]/g, "");

/** Какое имя ПОКАЗЫВАТЬ в сетке и слотах. В JSON `name` — имена движка
 *  («LeeSin», «Kogmaw», «Morde»), `ru` — нормальные русские. Поменяй на "ru" — и всё. */
export const DISPLAY_NAME = "name" as "name" | "ru";

interface RawChamp { key: string; name: string; ru: string; roles: string[]; icon: string }

export const CHAMPIONS: Champion[] = (raw.champions as RawChamp[]).map((c) => ({
  id: c.key,
  name: DISPLAY_NAME === "ru" ? c.ru : c.name,
  ru: c.ru,
  alt: DISPLAY_NAME === "ru" ? c.name : c.ru,
  roles: c.roles.map((r) => ROLE_MAP[r]).filter(Boolean),
  icon: c.icon,
  search: [c.name, c.ru, c.key].map(norm).join("|"),
}));

export const CHAMP_BY_ID: Record<string, Champion> = Object.fromEntries(CHAMPIONS.map((c) => [c.id, c]));

/** Запасная иконка, если основная не загрузилась (так советует заметка в JSON).
 *  Если и её нет (Норра — эксклюзив WR) — Portrait покажет инициалы. */
export function fallbackIconUrl(id: string): string {
  // Норра — эксклюзив WR, её нет ни на ddragon, ни на CommunityDragon. Портрет лежит в репо (image/norra.png).
  if (id === "Norra") return `${import.meta.env.BASE_URL}champions/Norra.png`;
  return `https://cdn.communitydragon.org/latest/champion/${id}/square`;
}
