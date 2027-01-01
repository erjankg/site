// Локализация интерфейса на 5 языков. ru — основной, остальные переведены.
// Выбор языка: ?lang= в адресе → сохранённый → язык браузера → en. См. задачу Claude Code.
// Названия чемпионов/предметов/рун берутся отдельно из /data/i18n-names.json (не здесь).
import { useSyncExternalStore } from "react";
import { champNameOf } from "@/data/champNames";

export type Lang = "en" | "ru" | "es" | "tr" | "pt";
export const LANGS: { key: Lang; label: string }[] = [
  { key: "en", label: "English" },
  { key: "ru", label: "Русский" },
  { key: "es", label: "Español" },
  { key: "tr", label: "Türkçe" },
  { key: "pt", label: "Português" },
];
const VALID = new Set<Lang>(["en", "ru", "es", "tr", "pt"]);
const LS_KEY = "wr-lang";

function fromUrl(): Lang | null {
  try {
    const qs = new URLSearchParams(location.search);
    const h = location.hash.includes("?") ? new URLSearchParams(location.hash.split("?")[1]) : null;
    const v = (qs.get("lang") || h?.get("lang") || "").toLowerCase();
    return VALID.has(v as Lang) ? (v as Lang) : null;
  } catch {
    return null;
  }
}
function fromStore(): Lang | null {
  try {
    const v = localStorage.getItem(LS_KEY);
    return v && VALID.has(v as Lang) ? (v as Lang) : null;
  } catch {
    return null;
  }
}
function fromBrowser(): Lang {
  try {
    const p = (navigator.language || "en").slice(0, 2).toLowerCase();
    return VALID.has(p as Lang) ? (p as Lang) : "en";
  } catch {
    return "en";
  }
}

function resolveInitial(): Lang {
  return fromUrl() ?? fromStore() ?? fromBrowser();
}

let current: Lang = resolveInitial();
const listeners = new Set<() => void>();
applyHtmlLang(current);

function applyHtmlLang(l: Lang) {
  try {
    document.documentElement.lang = l;
  } catch {}
}

export function getLang(): Lang {
  return current;
}
export function setLang(l: Lang) {
  if (!VALID.has(l) || l === current) return;
  current = l;
  try {
    localStorage.setItem(LS_KEY, l);
  } catch {}
  applyHtmlLang(l);
  listeners.forEach((fn) => fn());
}

export function useLang(): Lang {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => current,
    () => current,
  );
}

// Локаль для чисел/дат.
const LOCALE: Record<Lang, string> = { en: "en-US", ru: "ru-RU", es: "es-ES", tr: "tr-TR", pt: "pt-BR" };
export const localeOf = (l: Lang = current) => LOCALE[l];

// Имя чемпиона/предмета/руны/стата на текущем языке: в русском — русское, в остальных — английское;
// если нужного нет — другое. Английское лежит в `en` (предметы, руны, статы) или в `name` (чемпионы).
// Чемпион в нерусском языке — официальное имя Riot на этом языке («Lee Sin», а не ключ «LeeSin»).
type Named = { ru?: string | null; en?: string | null; name?: string | null; id?: string | number | null } | null | undefined;
export function loc(o: Named, l: Lang = current): string {
  const ru = o?.ru || "";
  const en = o?.en || o?.name || "";
  if (l === "ru") return ru || en;
  const id = typeof o?.id === "string" ? o.id : "";
  return champNameOf(id, l) || champNameOf(en, l) || en || ru;
}
// Сортировка по имени на текущем языке (в русском — по-русски, как раньше).
export const byLoc = (a: Named, b: Named, l: Lang = current) => loc(a, l).localeCompare(loc(b, l), LOCALE[l]);
export function pct(n: number | null | undefined, l: Lang = current): string {
  if (n == null) return "—";
  return new Intl.NumberFormat(LOCALE[l], { maximumFractionDigits: 2 }).format(n) + "%";
}
export function fmtDateISO(iso: string | undefined, l: Lang = current): string {
  if (!iso) return "";
  const m = /(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return iso;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  try {
    return d.toLocaleDateString(LOCALE[l], { day: "2-digit", month: "2-digit", year: "numeric" });
  } catch {
    return `${m[3]}.${m[2]}.${m[1]}`;
  }
}

// Словарь строк интерфейса. Ключ → перевод на 5 языков. en — фолбэк.
type Entry = Record<Lang, string>;
const D: Record<string, Entry> = {
  // Разделы навигации
  "nav.champions": { ru: "Чемпионы", en: "Champions", es: "Campeones", tr: "Şampiyonlar", pt: "Campeões" },
  "nav.winrate": { ru: "Винрейт", en: "Win rate", es: "Winrate", tr: "Kazanma", pt: "Vitórias" },
  "nav.stats": { ru: "Статы", en: "Stats", es: "Estad.", tr: "İst.", pt: "Stats" },
  "nav.tiers": { ru: "Тир-листы", en: "Tier lists", es: "Tier list", tr: "Tier liste", pt: "Tier lists" },
  "nav.items": { ru: "Предметы", en: "Items", es: "Objetos", tr: "Eşyalar", pt: "Itens" },
  "nav.runes": { ru: "Руны", en: "Runes", es: "Runas", tr: "Rünler", pt: "Runas" },
  "nav.diff": { ru: "Сравнение", en: "Compare", es: "Comparar", tr: "Karşılaştır", pt: "Comparar" },
  "nav.gold": { ru: "Золото", en: "Gold", es: "Oro", tr: "Altın", pt: "Ouro" },
  "nav.map": { ru: "Карта", en: "Map", es: "Mapa", tr: "Harita", pt: "Mapa" },
  "nav.coach": { ru: "Коуч карта", en: "Coach map", es: "Mapa coach", tr: "Koç harita", pt: "Mapa coach" },
  "nav.draft": { ru: "Драфт", en: "Draft", es: "Draft", tr: "Draft", pt: "Draft" },
  "nav.patch": { ru: "Патч", en: "Patch", es: "Parche", tr: "Yama", pt: "Patch" },
  "nav.curves": { ru: "Кривые", en: "Curves", es: "Curvas", tr: "Eğriler", pt: "Curvas" },
  "nav.overlay": { ru: "Пульт стрима", en: "Stream panel", es: "Panel de stream", tr: "Yayın paneli", pt: "Painel da live" },
  "nav.users": { ru: "Пользователи", en: "Players", es: "Jugadores", tr: "Oyuncular", pt: "Jogadores" },
  "nav.profile": { ru: "Профиль", en: "Profile", es: "Perfil", tr: "Profil", pt: "Perfil" },
  "nav.settings": { ru: "Настройки", en: "Settings", es: "Ajustes", tr: "Ayarlar", pt: "Config." },
  "group.main": { ru: "Главное", en: "Main", es: "Principal", tr: "Ana", pt: "Principal" },
  "group.tools": { ru: "Инструменты", en: "Tools", es: "Herramientas", tr: "Araçlar", pt: "Ferramentas" },
  "group.social": { ru: "Сообщество", en: "Community", es: "Comunidad", tr: "Topluluk", pt: "Comunidade" },
  // Роли (термины игры)
  "role.top": { ru: "Топ", en: "Top", es: "Top", tr: "Üst", pt: "Topo" },
  "role.jungle": { ru: "Лес", en: "Jungle", es: "Jungla", tr: "Orman", pt: "Selva" },
  "role.mid": { ru: "Мид", en: "Mid", es: "Mid", tr: "Orta", pt: "Meio" },
  "role.adc": { ru: "АДК", en: "ADC", es: "ADC", tr: "ADC", pt: "Atirador" },
  "role.support": { ru: "Сапп", en: "Support", es: "Soporte", tr: "Destek", pt: "Suporte" },
  // Ранги
  "rank.diamond": { ru: "Алмаз+", en: "Diamond+", es: "Diamante+", tr: "Elmas+", pt: "Diamante+" },
  "rank.master": { ru: "Мастер+", en: "Master+", es: "Maestro+", tr: "Usta+", pt: "Mestre+" },
  "rank.challenger": { ru: "Претендент+", en: "Challenger+", es: "Retador+", tr: "Şampiyon+", pt: "Desafiante+" },
  "rank.apex": { ru: "Leg Q", en: "Leg Q", es: "Leg Q", tr: "Leg Q", pt: "Leg Q" },
  "rank.allShort": { ru: "Все", en: "All", es: "Todos", tr: "Tümü", pt: "Todos" },
  "rank.challengerShort": { ru: "Прет.+", en: "Chall.+", es: "Ret.+", tr: "Şamp.+", pt: "Desaf.+" },
  "rank.all": { ru: "Все ранги", en: "All ranks", es: "Todos", tr: "Tümü", pt: "Todos" },
  // Колонки / общие
  "col.champion": { ru: "Чемпион", en: "Champion", es: "Campeón", tr: "Şampiyon", pt: "Campeão" },
  "stat.wr": { ru: "WR", en: "WR", es: "WR", tr: "WR", pt: "WR" },
  "stat.pick": { ru: "Пик", en: "Pick", es: "Pick", tr: "Seçim", pt: "Pick" },
  "stat.ban": { ru: "Бан", en: "Ban", es: "Ban", tr: "Ban", pt: "Ban" },
  "stat.place": { ru: "Место", en: "Rank", es: "Puesto", tr: "Sıra", pt: "Posição" },
  "stat.day": { ru: "Сутки", en: "24h", es: "24h", tr: "24s", pt: "24h" },
  "common.search": { ru: "Чемпион…", en: "Champion…", es: "Campeón…", tr: "Şampiyon…", pt: "Campeão…" },
  "common.loading": { ru: "Загружаю данные…", en: "Loading…", es: "Cargando…", tr: "Yükleniyor…", pt: "Carregando…" },
  "common.notfound": { ru: "Ничего не найдено.", en: "Nothing found.", es: "Sin resultados.", tr: "Bulunamadı.", pt: "Nada encontrado." },
  "common.loadErr": { ru: "Не удалось загрузить данные", en: "Couldn’t load data", es: "No se pudo cargar", tr: "Veri yüklenemedi", pt: "Falha ao carregar" },
  "wr.empty": { ru: "На этой линии в этом ранге нет данных.", en: "No data for this lane and rank.", es: "Sin datos para esta línea y rango.", tr: "Bu koridor ve rütbe için veri yok.", pt: "Sem dados para esta rota e elo." },
  "wr.source": { ru: "официальная стата Tencent (CN)", en: "official Tencent stats (CN)", es: "estadísticas oficiales de Tencent (CN)", tr: "resmi Tencent istatistikleri (CN)", pt: "estatísticas oficiais da Tencent (CN)" },
  "wr.dataFrom": { ru: "Данные от", en: "Data from", es: "Datos del", tr: "Veri tarihi", pt: "Dados de" },
  "wr.movers": { ru: "Движения за сутки", en: "Movers (24h)", es: "Movimientos (24h)", tr: "Hareket (24s)", pt: "Movimentos (24h)" },
  "wr.up": { ru: "Растут", en: "Climbing", es: "Suben", tr: "Yükselen", pt: "Subindo" },
  "wr.down": { ru: "Падают", en: "Falling", es: "Bajan", tr: "Düşen", pt: "Caindo" },
  "wr.noMovers": { ru: "Без заметных движений.", en: "No notable moves.", es: "Sin movimientos.", tr: "Belirgin hareket yok.", pt: "Sem movimentos." },
  // Страница чемпиона
  "hero.loading": { ru: "Загружаю чемпиона…", en: "Loading champion…", es: "Cargando campeón…", tr: "Şampiyon yükleniyor…", pt: "Carregando campeão…" },
  "hero.loadErr": { ru: "Не удалось загрузить чемпиона.", en: "Couldn’t load champion.", es: "No se pudo cargar el campeón.", tr: "Şampiyon yüklenemedi.", pt: "Falha ao carregar o campeão." },
  "hero.notInRating": { ru: "Вне рейтинга Tencent на этой линии: WR/PR не публикуются, матчапы и сборки ниже.", en: "Not in Tencent ranking on this lane: WR/PR not published; matchups and builds below.", es: "Fuera del ranking de Tencent en esta línea: WR/PR no publicados; duelos y builds abajo.", tr: "Bu koridorda Tencent sıralamasında yok: WR/PR yok; eşleşmeler ve dizilimler aşağıda.", pt: "Fora do ranking da Tencent nesta rota: WR/PR não publicados; confrontos e builds abaixo." },
  "tab.matchups": { ru: "Матчапы", en: "Matchups", es: "Duelos", tr: "Eşleşmeler", pt: "Confrontos" },
  "tab.partners": { ru: "Дуэты", en: "Duos", es: "Dúos", tr: "İkililer", pt: "Duplas" },
  "tab.items": { ru: "Предметы", en: "Items", es: "Objetos", tr: "Eşyalar", pt: "Itens" },
  "tab.core": { ru: "Сборки", en: "Builds", es: "Builds", tr: "Dizilimler", pt: "Builds" },
  "tab.spells": { ru: "Заклинания", en: "Spells", es: "Hechizos", tr: "Büyüler", pt: "Feitiços" },
  "tab.boots": { ru: "Ботинки", en: "Boots", es: "Botas", tr: "Botlar", pt: "Botas" },
  "tab.runes": { ru: "Руны", en: "Runes", es: "Runas", tr: "Rünler", pt: "Runas" },
  "hero.matchupsSub": { ru: "Матчапы · WR против соперника", en: "Matchups · WR vs opponent", es: "Duelos · WR contra rival", tr: "Eşleşmeler · rakibe karşı WR", pt: "Confrontos · WR contra o oponente" },
  "hero.partnersSub": { ru: "Дуэты · с кем чаще побеждает (все линии и ранги)", en: "Duos · best win partners (all lanes and ranks)", es: "Dúos · mejores aliados (todas las líneas y rangos)", tr: "İkililer · en iyi galibiyet ortakları (tüm koridor ve rütbeler)", pt: "Duplas · melhores parceiros (todas as rotas e elos)" },
  "hero.showAll": { ru: "Показать все", en: "Show all", es: "Ver todo", tr: "Tümünü göster", pt: "Mostrar tudo" },
  "hero.collapse": { ru: "Свернуть", en: "Collapse", es: "Contraer", tr: "Daralt", pt: "Recolher" },
  "hero.few": { ru: "Мало данных на этой линии.", en: "Little data on this lane.", es: "Pocos datos en esta línea.", tr: "Bu koridorda az veri.", pt: "Poucos dados nesta rota." },
  "card.hint": { ru: "Нажми на чемпиона в таблице", en: "Click a champion in the table", es: "Pulsa un campeón en la tabla", tr: "Tablodan bir şampiyon seç", pt: "Clique em um campeão na tabela" },
  "card.best": { ru: "Сильнее всего против", en: "Best against", es: "Mejor contra", tr: "En iyi olduğu rakipler", pt: "Melhor contra" },
  "card.worst": { ru: "Слабее всего против", en: "Worst against", es: "Peor contra", tr: "En zor rakipler", pt: "Pior contra" },
  "card.builds": { ru: "Популярные сборки", en: "Popular builds", es: "Builds populares", tr: "Popüler dizilimler", pt: "Builds populares" },
  "card.boots": { ru: "Ботинки", en: "Boots", es: "Botas", tr: "Botlar", pt: "Botas" },
  "card.open": { ru: "Вся страница чемпиона", en: "Full champion page", es: "Página completa del campeón", tr: "Şampiyon sayfasının tamamı", pt: "Página completa do campeão" },
  "card.place": { ru: "Место", en: "Rank", es: "Puesto", tr: "Sıra", pt: "Posição" },
  "card.pick": { ru: "пик", en: "pick", es: "pick", tr: "seçim", pt: "pick" },
  "card.noData": { ru: "Нет данных на этой линии и ранге.", en: "No data for this lane and rank.", es: "Sin datos para esta línea y rango.", tr: "Bu koridor ve rütbe için veri yok.", pt: "Sem dados para esta rota e elo." },
  "hero.openPage": { ru: "Открыть страницу для поиска/шаринга", en: "Open shareable page", es: "Abrir página para compartir", tr: "Paylaşılabilir sayfayı aç", pt: "Abrir página para compartilhar" },
  // Язык
  "lang.label": { ru: "Язык", en: "Language", es: "Idioma", tr: "Dil", pt: "Idioma" },
};

export function t(key: string, l: Lang = current): string {
  const e = D[key];
  if (!e) return key;
  return e[l] ?? e.en ?? key;
}
