// Страницы для Google на 5 языках. Каждая собирается при заходе из ящика данных (свежие цифры
// каждый день, пересборка не нужна) и кэшируется Cloudflare на час.
//   /<lang>/                      главная: лучшие чемпионы по линиям
//   /<lang>/tier-list/            тир-лист всех линий
//   /<lang>/tier-list/<lane>/     тир-лист одной линии
//   /<lang>/champions/            все чемпионы
//   /<lang>/champions/<slug>/     чемпион: винрейт по линиям и рангам, сборка, матчапы, дуэты
// Одни и те же страницы видят и люди, и Google (никакого «отдельного текста для роботов»).
// Прямо из GitHub (свежая копия через ~5 мин после публикации), а не jsDelivr: тот держит файлы
// чемпионов до 12 ч, и цифры на странице расходились бы с рейтингом. Cloudflare кэширует на час.
export const DATA = 'https://raw.githubusercontent.com/erjankg/site/data-hero-tech/';
export const ORIGIN = 'https://pro-wildrift.com';
export const LANGS = ['en', 'ru', 'es', 'tr', 'pt'];
const HREFLANG = { en: 'en', ru: 'ru', es: 'es', tr: 'tr', pt: 'pt-BR' };
const LOCALE = { en: 'en-US', ru: 'ru-RU', es: 'es-MX', tr: 'tr-TR', pt: 'pt-BR' };

export const LANES = [
  { key: 'Baron', slug: 'top' }, { key: 'Jungle', slug: 'jungle' }, { key: 'Mid', slug: 'mid' },
  { key: 'Dragon', slug: 'adc' }, { key: 'Support', slug: 'support' },
];
const RANKS = ['diamond_plus', 'master_plus', 'challenger', 'apex', 'all'];

const T = {
  en: {
    lanes: { Baron: 'Top', Jungle: 'Jungle', Mid: 'Mid', Dragon: 'ADC', Support: 'Support' },
    ranks: { diamond_plus: 'Diamond+', master_plus: 'Master+', challenger: 'Challenger+', apex: 'Peak', all: 'All ranks' },
    wr: 'Win rate', pr: 'Pick rate', br: 'Ban rate', tier: 'Tier', place: '#', champ: 'Champion',
    home: 'Home', champions: 'Champions', tierList: 'Tier list', openApp: 'Open interactive version',
    homeTitle: (p) => `Wild Rift Stats ${p}: Tier List, Builds & Counters | PRO-WILDRIFT`,
    homeDesc: (d) => `Wild Rift win rate, pick and ban rate for every champion by role and rank, counters, duos and best builds. Official Tencent stats, updated daily (${d}).`,
    homeH1: 'Wild Rift stats: tier list, builds and counters',
    homeLead: 'Win rate, pick rate and ban rate of every Wild Rift champion by role and rank — official Tencent (China server) statistics, updated every day.',
    topByLane: (l) => `Best ${l} champions`,
    tlTitle: (p) => `Wild Rift Tier List ${p} — Best Champions by Role | PRO-WILDRIFT`,
    tlDesc: (d) => `Wild Rift tier list for every role in Diamond+: win rate, pick rate and ban rate from official Tencent stats. Updated daily (${d}).`,
    tlH1: (p) => `Wild Rift tier list ${p}`,
    laneTitle: (l, p) => `Best ${l} Champions in Wild Rift ${p} — ${l} Tier List | PRO-WILDRIFT`,
    laneDesc: (l, d) => `Wild Rift ${l} tier list in Diamond+: every ${l} champion with win rate, pick rate and ban rate. Official Tencent stats, updated ${d}.`,
    laneH1: (l, p) => `Wild Rift ${l} tier list ${p}`,
    chTitle: 'All Wild Rift Champions — Builds, Counters & Win Rates | PRO-WILDRIFT',
    chDesc: 'Every Wild Rift champion: builds, runes, counters, duos and win rate by role and rank. Official Tencent stats, updated daily.',
    chH1: 'All Wild Rift champions',
    heroTitle: (n, l, p) => `${n} Build, Counters & Win Rate — Wild Rift ${p} ${l} | PRO-WILDRIFT`,
    heroDesc: (n, l, wr, c, d) => `${n} ${l} in Wild Rift: ${wr} win rate in Diamond+. Best build, runes and spells${c ? `, hardest matchups: ${c}` : ''}. Tencent stats from ${d}.`,
    heroH1: (n) => `${n}: build, counters and win rate`,
    rec: 'Recommended build', items: 'Items', boots: 'Boots', runes: 'Runes', spells: 'Spells',
    recNote: 'The highest win rate among popular options (Diamond+).',
    hard: 'Hardest matchups', easy: 'Easiest matchups', duos: 'Best duos', duosNote: 'Win rate when on the same team (all roles and ranks).',
    vs: (n) => `${n}'s win rate against`, byRank: 'Win rate by rank', notRated: 'Not in the Tencent rating for this role — win rate is not published.',
    source: (d) => `Data: official Tencent Wild Rift statistics (China server), updated daily. Last update: ${d}.`,
    disclaimer: 'PRO-WILDRIFT is a fan site, not affiliated with Riot Games or Tencent.',
  },
  ru: {
    lanes: { Baron: 'Топ', Jungle: 'Лес', Mid: 'Мид', Dragon: 'АДК', Support: 'Саппорт' },
    ranks: { diamond_plus: 'Алмаз+', master_plus: 'Мастер+', challenger: 'Претендент+', apex: 'Пик', all: 'Все ранги' },
    wr: 'Винрейт', pr: 'Пикрейт', br: 'Банрейт', tier: 'Тир', place: '№', champ: 'Чемпион',
    home: 'Главная', champions: 'Чемпионы', tierList: 'Тир-лист', openApp: 'Открыть интерактивную версию',
    homeTitle: (p) => `Статистика Wild Rift ${p}: тир-лист, сборки и контрпики | PRO-WILDRIFT`,
    homeDesc: (d) => `Винрейт, пикрейт и банрейт всех чемпионов Wild Rift по ролям и рангам, контрпики, дуэты и лучшие сборки. Официальная статистика Tencent, обновление каждый день (${d}).`,
    homeH1: 'Статистика Wild Rift: тир-лист, сборки и контрпики',
    homeLead: 'Винрейт, пикрейт и банрейт каждого чемпиона Wild Rift по ролям и рангам — официальная статистика Tencent (китайский сервер), обновляется каждый день.',
    topByLane: (l) => `Лучшие чемпионы: ${l}`,
    tlTitle: (p) => `Тир-лист Wild Rift ${p} — лучшие чемпионы по ролям | PRO-WILDRIFT`,
    tlDesc: (d) => `Тир-лист Wild Rift по всем ролям в Алмазе+: винрейт, пикрейт и банрейт по официальной статистике Tencent. Обновление каждый день (${d}).`,
    tlH1: (p) => `Тир-лист Wild Rift ${p}`,
    laneTitle: (l, p) => `Лучшие чемпионы ${l} в Wild Rift ${p} — тир-лист | PRO-WILDRIFT`,
    laneDesc: (l, d) => `Тир-лист Wild Rift для роли ${l} в Алмазе+: все чемпионы с винрейтом, пикрейтом и банрейтом. Официальная статистика Tencent, обновлено ${d}.`,
    laneH1: (l, p) => `Тир-лист Wild Rift: ${l} (${p})`,
    chTitle: 'Все чемпионы Wild Rift — сборки, контрпики и винрейт | PRO-WILDRIFT',
    chDesc: 'Все чемпионы Wild Rift: сборки, руны, контрпики, дуэты и винрейт по ролям и рангам. Официальная статистика Tencent, обновляется каждый день.',
    chH1: 'Все чемпионы Wild Rift',
    heroTitle: (n, l, p) => `${n}: сборка, контрпики и винрейт — Wild Rift ${p}, ${l} | PRO-WILDRIFT`,
    heroDesc: (n, l, wr, c, d) => `${n} (${l}) в Wild Rift: винрейт ${wr} в Алмазе+. Лучшая сборка, руны и заклинания${c ? `, сложные матчапы: ${c}` : ''}. Статистика Tencent от ${d}.`,
    heroH1: (n) => `${n}: сборка, контрпики и винрейт`,
    rec: 'Рекомендуемая сборка', items: 'Предметы', boots: 'Ботинки', runes: 'Руны', spells: 'Заклинания',
    recNote: 'Самый высокий винрейт среди популярных вариантов (Алмаз+).',
    hard: 'Сложные матчапы', easy: 'Лёгкие матчапы', duos: 'Лучшие дуэты', duosNote: 'Винрейт в одной команде (все роли и ранги).',
    vs: (n) => `Винрейт: ${n} против`, byRank: 'Винрейт по рангам', notRated: 'Нет в рейтинге Tencent на этой роли — винрейт не публикуется.',
    source: (d) => `Данные: официальная статистика Wild Rift от Tencent (китайский сервер), обновляется каждый день. Последнее обновление: ${d}.`,
    disclaimer: 'PRO-WILDRIFT — фан-сайт, не связан с Riot Games и Tencent.',
  },
  es: {
    lanes: { Baron: 'Top', Jungle: 'Jungla', Mid: 'Mid', Dragon: 'ADC', Support: 'Soporte' },
    ranks: { diamond_plus: 'Diamante+', master_plus: 'Maestro+', challenger: 'Retador+', apex: 'Cima', all: 'Todos los rangos' },
    wr: 'Winrate', pr: 'Pickrate', br: 'Banrate', tier: 'Tier', place: '#', champ: 'Campeón',
    home: 'Inicio', champions: 'Campeones', tierList: 'Tier list', openApp: 'Abrir versión interactiva',
    homeTitle: (p) => `Estadísticas de Wild Rift ${p}: tier list, builds y counters | PRO-WILDRIFT`,
    homeDesc: (d) => `Winrate, pickrate y banrate de todos los campeones de Wild Rift por rol y rango, counters, dúos y mejores builds. Estadísticas oficiales de Tencent, actualizadas a diario (${d}).`,
    homeH1: 'Estadísticas de Wild Rift: tier list, builds y counters',
    homeLead: 'Winrate, pickrate y banrate de cada campeón de Wild Rift por rol y rango: estadísticas oficiales de Tencent (servidor de China), actualizadas cada día.',
    topByLane: (l) => `Mejores campeones: ${l}`,
    tlTitle: (p) => `Tier list de Wild Rift ${p} — mejores campeones por rol | PRO-WILDRIFT`,
    tlDesc: (d) => `Tier list de Wild Rift para todos los roles en Diamante+: winrate, pickrate y banrate según las estadísticas oficiales de Tencent. Actualizada a diario (${d}).`,
    tlH1: (p) => `Tier list de Wild Rift ${p}`,
    laneTitle: (l, p) => `Mejores campeones de ${l} en Wild Rift ${p} — tier list | PRO-WILDRIFT`,
    laneDesc: (l, d) => `Tier list de ${l} en Wild Rift (Diamante+): todos los campeones con winrate, pickrate y banrate. Estadísticas oficiales de Tencent, actualizado ${d}.`,
    laneH1: (l, p) => `Tier list de ${l} en Wild Rift ${p}`,
    chTitle: 'Todos los campeones de Wild Rift — builds, counters y winrate | PRO-WILDRIFT',
    chDesc: 'Todos los campeones de Wild Rift: builds, runas, counters, dúos y winrate por rol y rango. Estadísticas oficiales de Tencent, actualizadas a diario.',
    chH1: 'Todos los campeones de Wild Rift',
    heroTitle: (n, l, p) => `${n}: build, counters y winrate — Wild Rift ${p} ${l} | PRO-WILDRIFT`,
    heroDesc: (n, l, wr, c, d) => `${n} ${l} en Wild Rift: ${wr} de winrate en Diamante+. Mejor build, runas y hechizos${c ? `; enfrentamientos más difíciles: ${c}` : ''}. Estadísticas de Tencent del ${d}.`,
    heroH1: (n) => `${n}: build, counters y winrate`,
    rec: 'Build recomendada', items: 'Objetos', boots: 'Botas', runes: 'Runas', spells: 'Hechizos',
    recNote: 'El winrate más alto entre las opciones populares (Diamante+).',
    hard: 'Enfrentamientos más difíciles', easy: 'Enfrentamientos más fáciles', duos: 'Mejores dúos', duosNote: 'Winrate en el mismo equipo (todos los roles y rangos).',
    vs: (n) => `Winrate de ${n} contra`, byRank: 'Winrate por rango', notRated: 'No aparece en el ranking de Tencent en este rol: el winrate no se publica.',
    source: (d) => `Datos: estadísticas oficiales de Wild Rift de Tencent (servidor de China), actualizadas a diario. Última actualización: ${d}.`,
    disclaimer: 'PRO-WILDRIFT es un sitio de fans, sin relación con Riot Games ni Tencent.',
  },
  tr: {
    lanes: { Baron: 'Üst', Jungle: 'Orman', Mid: 'Orta', Dragon: 'ADC', Support: 'Destek' },
    ranks: { diamond_plus: 'Elmas+', master_plus: 'Usta+', challenger: 'Şampiyon+', apex: 'Zirve', all: 'Tüm ligler' },
    wr: 'Kazanma', pr: 'Seçilme', br: 'Yasaklanma', tier: 'Tier', place: '#', champ: 'Şampiyon',
    home: 'Ana sayfa', champions: 'Şampiyonlar', tierList: 'Tier listesi', openApp: 'Etkileşimli sürümü aç',
    homeTitle: (p) => `Wild Rift İstatistikleri ${p}: Tier Listesi, Buildler ve Counterlar | PRO-WILDRIFT`,
    homeDesc: (d) => `Tüm Wild Rift şampiyonlarının role ve lige göre kazanma, seçilme ve yasaklanma oranları, counterlar, ikililer ve en iyi buildler. Resmi Tencent verileri, her gün güncellenir (${d}).`,
    homeH1: 'Wild Rift istatistikleri: tier listesi, buildler ve counterlar',
    homeLead: 'Her Wild Rift şampiyonunun role ve lige göre kazanma, seçilme ve yasaklanma oranı — resmi Tencent (Çin sunucusu) istatistikleri, her gün güncellenir.',
    topByLane: (l) => `En iyi ${l} şampiyonları`,
    tlTitle: (p) => `Wild Rift Tier Listesi ${p} — Role Göre En İyi Şampiyonlar | PRO-WILDRIFT`,
    tlDesc: (d) => `Elmas+ için tüm rollerde Wild Rift tier listesi: resmi Tencent verilerine göre kazanma, seçilme ve yasaklanma oranları. Her gün güncellenir (${d}).`,
    tlH1: (p) => `Wild Rift tier listesi ${p}`,
    laneTitle: (l, p) => `Wild Rift ${p} En İyi ${l} Şampiyonları — Tier Listesi | PRO-WILDRIFT`,
    laneDesc: (l, d) => `Elmas+ Wild Rift ${l} tier listesi: tüm şampiyonlar kazanma, seçilme ve yasaklanma oranlarıyla. Resmi Tencent verileri, güncelleme ${d}.`,
    laneH1: (l, p) => `Wild Rift ${l} tier listesi ${p}`,
    chTitle: 'Tüm Wild Rift Şampiyonları — Buildler, Counterlar ve Kazanma Oranları | PRO-WILDRIFT',
    chDesc: 'Tüm Wild Rift şampiyonları: buildler, rünler, counterlar, ikililer ve role ve lige göre kazanma oranı. Resmi Tencent verileri, her gün güncellenir.',
    chH1: 'Tüm Wild Rift şampiyonları',
    heroTitle: (n, l, p) => `${n} Build, Counter ve Kazanma Oranı — Wild Rift ${p} ${l} | PRO-WILDRIFT`,
    heroDesc: (n, l, wr, c, d) => `Wild Rift ${n} ${l}: Elmas+ kazanma oranı ${wr}. En iyi build, rünler ve büyüler${c ? `; en zor eşleşmeler: ${c}` : ''}. ${d} tarihli Tencent verileri.`,
    heroH1: (n) => `${n}: build, counter ve kazanma oranı`,
    rec: 'Önerilen build', items: 'Eşyalar', boots: 'Botlar', runes: 'Rünler', spells: 'Büyüler',
    recNote: 'Popüler seçenekler arasında en yüksek kazanma oranı (Elmas+).',
    hard: 'En zor eşleşmeler', easy: 'En kolay eşleşmeler', duos: 'En iyi ikililer', duosNote: 'Aynı takımdayken kazanma oranı (tüm roller ve ligler).',
    vs: (n) => `${n} kazanma oranı, rakip:`, byRank: 'Lige göre kazanma oranı', notRated: 'Bu rolde Tencent sıralamasında yok — kazanma oranı yayınlanmıyor.',
    source: (d) => `Veriler: Tencent'in resmi Wild Rift istatistikleri (Çin sunucusu), her gün güncellenir. Son güncelleme: ${d}.`,
    disclaimer: 'PRO-WILDRIFT bir hayran sitesidir; Riot Games veya Tencent ile bağlantısı yoktur.',
  },
  pt: {
    lanes: { Baron: 'Topo', Jungle: 'Selva', Mid: 'Meio', Dragon: 'Atirador', Support: 'Suporte' },
    ranks: { diamond_plus: 'Diamante+', master_plus: 'Mestre+', challenger: 'Desafiante+', apex: 'Ápice', all: 'Todos os elos' },
    wr: 'Taxa de vitória', pr: 'Escolha', br: 'Banimento', tier: 'Tier', place: '#', champ: 'Campeão',
    home: 'Início', champions: 'Campeões', tierList: 'Tier list', openApp: 'Abrir versão interativa',
    homeTitle: (p) => `Estatísticas de Wild Rift ${p}: tier list, builds e counters | PRO-WILDRIFT`,
    homeDesc: (d) => `Taxa de vitória, escolha e banimento de todos os campeões de Wild Rift por função e elo, counters, duplas e melhores builds. Estatísticas oficiais da Tencent, atualizadas diariamente (${d}).`,
    homeH1: 'Estatísticas de Wild Rift: tier list, builds e counters',
    homeLead: 'Taxa de vitória, escolha e banimento de cada campeão de Wild Rift por função e elo — estatísticas oficiais da Tencent (servidor da China), atualizadas todos os dias.',
    topByLane: (l) => `Melhores campeões: ${l}`,
    tlTitle: (p) => `Tier list de Wild Rift ${p} — melhores campeões por função | PRO-WILDRIFT`,
    tlDesc: (d) => `Tier list de Wild Rift para todas as funções no Diamante+: taxa de vitória, escolha e banimento das estatísticas oficiais da Tencent. Atualizada diariamente (${d}).`,
    tlH1: (p) => `Tier list de Wild Rift ${p}`,
    laneTitle: (l, p) => `Melhores campeões de ${l} em Wild Rift ${p} — tier list | PRO-WILDRIFT`,
    laneDesc: (l, d) => `Tier list de ${l} em Wild Rift (Diamante+): todos os campeões com taxa de vitória, escolha e banimento. Estatísticas oficiais da Tencent, atualizado em ${d}.`,
    laneH1: (l, p) => `Tier list de ${l} em Wild Rift ${p}`,
    chTitle: 'Todos os campeões de Wild Rift — builds, counters e taxa de vitória | PRO-WILDRIFT',
    chDesc: 'Todos os campeões de Wild Rift: builds, runas, counters, duplas e taxa de vitória por função e elo. Estatísticas oficiais da Tencent, atualizadas diariamente.',
    chH1: 'Todos os campeões de Wild Rift',
    heroTitle: (n, l, p) => `${n}: build, counters e taxa de vitória — Wild Rift ${p} ${l} | PRO-WILDRIFT`,
    heroDesc: (n, l, wr, c, d) => `${n} ${l} em Wild Rift: ${wr} de taxa de vitória no Diamante+. Melhor build, runas e feitiços${c ? `; confrontos mais difíceis: ${c}` : ''}. Estatísticas da Tencent de ${d}.`,
    heroH1: (n) => `${n}: build, counters e taxa de vitória`,
    rec: 'Build recomendada', items: 'Itens', boots: 'Botas', runes: 'Runas', spells: 'Feitiços',
    recNote: 'A maior taxa de vitória entre as opções populares (Diamante+).',
    hard: 'Confrontos mais difíceis', easy: 'Confrontos mais fáceis', duos: 'Melhores duplas', duosNote: 'Taxa de vitória no mesmo time (todas as funções e elos).',
    vs: (n) => `Taxa de vitória de ${n} contra`, byRank: 'Taxa de vitória por elo', notRated: 'Fora do ranking da Tencent nesta função — a taxa de vitória não é publicada.',
    source: (d) => `Dados: estatísticas oficiais de Wild Rift da Tencent (servidor da China), atualizadas diariamente. Última atualização: ${d}.`,
    disclaimer: 'PRO-WILDRIFT é um site de fãs, sem vínculo com a Riot Games ou a Tencent.',
  },
};

// ── данные (кэш Cloudflare на час + память на время жизни воркера)
const mem = new Map();
async function data(path) {
  const hit = mem.get(path);
  if (hit && Date.now() - hit.t < 10 * 60 * 1000) return hit.v;
  const r = await fetch(DATA + path, { cf: { cacheTtl: 3600, cacheEverything: true } });
  if (!r.ok) throw new Error(`${path}: ${r.status}`);
  const v = await r.json();
  mem.set(path, { t: Date.now(), v });
  return v;
}
const base = async () => {
  const [names, ratings] = await Promise.all([data('i18n-names.json'), data('ratings.json')]);
  return { names, ratings };
};

// ── мелочи
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const pct = (lang, n) => (n == null ? '—' : `${new Intl.NumberFormat(LOCALE[lang], { maximumFractionDigits: 1 }).format(n)}%`);
const dateOf = (lang, iso) => {
  const m = /(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
  return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).toLocaleDateString(LOCALE[lang], { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }) : '';
};
const heroName = (names, id, lang) => names.heroes[id]?.names?.[lang] || names.heroes[id]?.names?.en || id;
const heroUrl = (names, id, lang) => `/${lang}/champions/${names.heroes[id]?.slug}/`;
const nm = (names, kind, id, lang) => names[kind]?.[id]?.names?.[lang] || names[kind]?.[id]?.names?.en || id;

const CSS = `:root{color-scheme:dark}*{box-sizing:border-box}body{margin:0;background:#0F1013;color:#E8E9ED;font:15px/1.5 Onest,system-ui,-apple-system,Segoe UI,Roboto,sans-serif}
a{color:inherit}main{max-width:960px;margin:0 auto;padding:16px}header{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;justify-content:space-between;max-width:960px;margin:0 auto;padding:12px 16px;border-bottom:1px solid #22242B}
.logo{font-weight:800;text-decoration:none;letter-spacing:.02em}nav a{margin-right:14px;color:#A9ADB8;text-decoration:none}nav a:hover{color:#fff}.langs a{margin-left:8px;color:#7C808C;text-decoration:none;font-size:13px}.langs a[aria-current]{color:#fff;font-weight:700}
h1{font-size:26px;line-height:1.2;margin:18px 0 6px}h2{font-size:19px;margin:28px 0 10px}h3{font-size:15px;margin:16px 0 6px;color:#A9ADB8}.lead{color:#A9ADB8;margin:0 0 14px}.muted{color:#7C808C;font-size:13px}
.cta{display:inline-block;margin:10px 0;padding:10px 16px;border-radius:10px;background:#fff;color:#0F1013;font-weight:700;text-decoration:none}
main{overflow-wrap:anywhere}.tw{overflow-x:auto;margin:0 -4px}@media(max-width:520px){th,td{padding:7px 4px;font-size:13px}nav a{margin-right:10px}h1{font-size:22px}}
table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}th,td{padding:7px 6px;border-bottom:1px solid #22242B;text-align:right;white-space:nowrap}th{color:#7C808C;font-weight:600;font-size:12px}td:nth-child(2),th:nth-child(2){text-align:left;white-space:normal}td:first-child,th:first-child{text-align:center;width:32px}
.ch{display:flex;align-items:center;gap:8px;text-decoration:none}.ch img{width:32px;height:32px;border-radius:8px}.ic{width:34px;height:34px;border-radius:7px;vertical-align:middle}.ic.r{border-radius:50%}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}.grid a{display:flex;align-items:center;gap:8px;padding:6px;border-radius:10px;background:#16181D;text-decoration:none}.grid img{width:36px;height:36px;border-radius:8px}
.cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px}.card{background:#16181D;border-radius:12px;padding:12px}.row{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:6px 0;border-top:1px solid #22242B}.row:first-of-type{border-top:0}.row b{margin-left:auto}
.hero{display:flex;gap:14px;align-items:center}.hero img{width:72px;height:72px;border-radius:14px}.good{color:#4ADE80}.bad{color:#F87171}footer{max-width:960px;margin:24px auto;padding:16px;color:#7C808C;font-size:12px;border-top:1px solid #22242B}`;

function page(lang, { path, title, desc, body, crumbs = [], image, modified }) {
  const t = T[lang];
  const alts = LANGS.map((l) => `<link rel="alternate" hreflang="${HREFLANG[l]}" href="${ORIGIN}/${l}${path}">`).join('\n');
  const ld = [
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: [{ name: t.home, url: `/${lang}/` }, ...crumbs].map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: ORIGIN + c.url })) },
    { '@context': 'https://schema.org', '@type': 'Organization', name: 'PRO-WILDRIFT', url: ORIGIN + '/', logo: ORIGIN + '/icon-512.png' },
    { '@context': 'https://schema.org', '@type': 'WebSite', name: 'PRO-WILDRIFT', url: ORIGIN + '/' },
    { '@context': 'https://schema.org', '@type': 'WebPage', primaryImageOfPage: image || ORIGIN + '/og.jpg', name: title, description: desc, inLanguage: HREFLANG[lang], url: `${ORIGIN}/${lang}${path}`, ...(modified ? { dateModified: modified } : {}) },
  ];
  const langLinks = LANGS.map((l) => `<a href="/${l}${path}" hreflang="${HREFLANG[l]}"${l === lang ? ' aria-current="page"' : ''}>${l.toUpperCase()}</a>`).join('');
  return `<!doctype html><html lang="${HREFLANG[lang]}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${ORIGIN}/${lang}${path}">
${alts}
<link rel="alternate" hreflang="x-default" href="${ORIGIN}/en${path}">
<meta property="og:type" content="website"><meta property="og:site_name" content="PRO-WILDRIFT"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${ORIGIN}/${lang}${path}"><meta property="og:image" content="${esc(image || ORIGIN + '/og.jpg')}"><meta name="twitter:image" content="${esc(image || ORIGIN + '/og.jpg')}">
<link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/icon-180.png"><link rel="manifest" href="/site.webmanifest">
<meta name="google-site-verification" content="TIUrZqRHsoStR6ASx-k6uKFFQsrSIJu7qYFuuSZ1z-g"><meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#0F1013">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
<style>${CSS}</style></head><body>
<header><a class="logo" href="/${lang}/">PRO-WILDRIFT</a><nav><a href="/${lang}/tier-list/">${t.tierList}</a><a href="/${lang}/champions/">${t.champions}</a><a href="/?lang=${lang}">${t.openApp.split(' ')[0]} ↗</a></nav><div class="langs">${langLinks}</div></header>
<main>${body}</main>
<footer>${t.disclaimer}</footer></body></html>`;
}

const rowsOf = (ratings, lane, rank = 'diamond_plus') =>
  ratings.rows.filter((r) => r.role === lane && r.rank === rank && r.wr != null).sort((a, b) => b.wr - a.wr);

function tierTable(lang, names, rows, limit) {
  const t = T[lang];
  const tr = rows.slice(0, limit).map((r, i) => `<tr><td>${i + 1}</td><td><a class="ch" href="${heroUrl(names, r.heroId, lang)}"><img src="${esc(names.heroes[r.heroId]?.avatar || '')}" alt="" loading="lazy" width="32" height="32">${esc(heroName(names, r.heroId, lang))}</a></td><td>${esc(r.tier || '')}</td><td><b>${pct(lang, r.wr)}</b></td><td>${pct(lang, r.pr)}</td><td>${pct(lang, r.br)}</td></tr>`).join('');
  return `<div class="tw"><table><thead><tr><th>${t.place}</th><th>${t.champ}</th><th>${t.tier}</th><th>${t.wr}</th><th>${t.pr}</th><th>${t.br}</th></tr></thead><tbody>${tr}</tbody></table></div>`;
}

// ── страницы
async function home(lang) {
  const t = T[lang]; const { names, ratings } = await base(); const d = dateOf(lang, ratings.date);
  const lanes = LANES.map((l) => `<h2>${esc(t.topByLane(t.lanes[l.key]))}</h2>${tierTable(lang, names, rowsOf(ratings, l.key), 5)}<p><a href="/${lang}/tier-list/${l.slug}/">${t.tierList}: ${t.lanes[l.key]} →</a></p>`).join('');
  return page(lang, { path: '/', title: t.homeTitle(names.patch || ''), desc: t.homeDesc(d), modified: ratings.date,
    body: `<h1>${t.homeH1}</h1><p class="lead">${t.homeLead}</p><a class="cta" href="/?lang=${lang}#winrate">${t.openApp}</a>${lanes}<p class="muted">${t.source(d)}</p>` });
}

async function tierList(lang, laneSlug) {
  const t = T[lang]; const { names, ratings } = await base(); const d = dateOf(lang, ratings.date); const p = names.patch || '';
  if (laneSlug) {
    const lane = LANES.find((l) => l.slug === laneSlug); if (!lane) return null;
    const ln = t.lanes[lane.key];
    const other = LANES.map((l) => `<a href="/${lang}/tier-list/${l.slug}/"${l === lane ? ' aria-current="page"' : ''}>${t.lanes[l.key]}</a>`).join(' · ');
    return page(lang, { path: `/tier-list/${laneSlug}/`, title: t.laneTitle(ln, p), desc: t.laneDesc(ln, d), modified: ratings.date,
      crumbs: [{ name: t.tierList, url: `/${lang}/tier-list/` }, { name: ln, url: `/${lang}/tier-list/${laneSlug}/` }],
      body: `<h1>${esc(t.laneH1(ln, p))}</h1><p class="muted">${other}</p><p class="muted">${t.ranks.diamond_plus}</p>${tierTable(lang, names, rowsOf(ratings, lane.key), 100)}<a class="cta" href="/?lang=${lang}#winrate">${t.openApp}</a><p class="muted">${t.source(d)}</p>` });
  }
  const body = LANES.map((l) => `<h2 id="${l.slug}"><a href="/${lang}/tier-list/${l.slug}/">${t.lanes[l.key]}</a></h2>${tierTable(lang, names, rowsOf(ratings, l.key), 15)}`).join('');
  return page(lang, { path: '/tier-list/', title: t.tlTitle(p), desc: t.tlDesc(d), modified: ratings.date, crumbs: [{ name: t.tierList, url: `/${lang}/tier-list/` }],
    body: `<h1>${esc(t.tlH1(p))}</h1><p class="lead">${t.ranks.diamond_plus} · ${t.source(d)}</p>${body}<a class="cta" href="/?lang=${lang}#winrate">${t.openApp}</a>` });
}

async function championsList(lang) {
  const t = T[lang]; const { names } = await base();
  const list = Object.entries(names.heroes).sort((a, b) => heroName(names, a[0], lang).localeCompare(heroName(names, b[0], lang), LOCALE[lang]));
  const grid = list.map(([id, h]) => `<a href="/${lang}/champions/${h.slug}/"><img src="${esc(h.avatar || '')}" alt="" loading="lazy" width="36" height="36">${esc(heroName(names, id, lang))}</a>`).join('');
  return page(lang, { path: '/champions/', title: t.chTitle, desc: t.chDesc, crumbs: [{ name: t.champions, url: `/${lang}/champions/` }],
    body: `<h1>${t.chH1}</h1><p class="lead">${t.chDesc}</p><div class="grid">${grid}</div>` });
}

async function champion(lang, slug) {
  const t = T[lang]; const { names, ratings } = await base();
  const id = Object.keys(names.heroes).find((k) => names.heroes[k].slug === slug);
  if (!id) return null;
  const h = await data(`hero-tech/hero_${id}_stats.json`);
  const name = heroName(names, id, lang); const p = names.patch || '';
  const roles = [...(h.roles || [])].sort((a, b) => (b.ranks?.diamond_plus?.pr ?? -1) - (a.ranks?.diamond_plus?.pr ?? -1));
  const main = roles[0]; const mainRk = main?.ranks?.diamond_plus;
  const ln = main ? t.lanes[main.role] : '';
  const d = dateOf(lang, h.sources?.rankList || ratings.date);
  const icon = (kind, tid, round) => { const e = names[kind]?.[tid]; return e?.icon ? `<img class="ic${round ? ' r' : ''}" src="${esc(e.icon)}" alt="${esc(nm(names, kind, tid, lang))}" title="${esc(nm(names, kind, tid, lang))}" loading="lazy" width="34" height="34">` : `<span>${esc(nm(names, kind, tid, lang))}</span>`; };
  const champLink = (hid) => `<a class="ch" href="${heroUrl(names, hid, lang)}"><img src="${esc(names.heroes[hid]?.avatar || '')}" alt="" loading="lazy" width="32" height="32">${esc(heroName(names, hid, lang))}</a>`;

  const hard = (mainRk?.matchups || []).filter((m) => m.pr >= 1).sort((a, b) => a.wr - b.wr).slice(0, 5);
  const easy = (mainRk?.matchups || []).filter((m) => m.pr >= 1).sort((a, b) => b.wr - a.wr).slice(0, 5);
  const duos = (h.partners || []).filter((x) => x.pr >= 2).sort((a, b) => b.wr - a.wr).slice(0, 5);
  const muList = (list, cls) => list.map((m) => `<div class="row">${champLink(m.heroId)}<b class="${cls}">${pct(lang, m.wr)}</b></div>`).join('');

  const rec = mainRk?.recommended;
  const recRow = (title, block, inner) => block ? `<div class="row"><span class="muted" style="width:90px">${title}</span>${inner}<b>${pct(lang, block.wr)}</b></div>` : '';
  const recHtml = rec ? `<h2>${t.rec}${ln ? ` · ${esc(ln)}` : ''}</h2><div class="card">${
    recRow(t.items, rec.core, (rec.core?.items || []).map((x) => icon('items', x)).join(''))
    + recRow(t.boots, rec.boots, rec.boots ? icon('items', rec.boots.item) : '')
    + recRow(t.runes, rec.runes, (rec.runes?.runes || []).map((x) => icon('runes', x, true)).join(''))
    + recRow(t.spells, rec.spells, (rec.spells?.spells || []).map((x) => icon('spells', x, true)).join(''))
  }<p class="muted">${t.recNote}</p></div>` : '';

  const rankTables = roles.map((r) => {
    const rows = RANKS.filter((k) => r.ranks?.[k]).map((k) => { const x = r.ranks[k]; return `<tr><td></td><td>${t.ranks[k]}</td><td>${esc(x.tier || '')}</td><td><b>${pct(lang, x.wr)}</b></td><td>${pct(lang, x.pr)}</td><td>${pct(lang, x.br)}</td></tr>`; }).join('');
    const nr = r.ranks?.diamond_plus?.notInRating ? `<p class="muted">${t.notRated}</p>` : '';
    return `<h3>${esc(t.lanes[r.role])}</h3>${nr}<div class="tw"><table><thead><tr><th></th><th></th><th>${t.tier}</th><th>${t.wr}</th><th>${t.pr}</th><th>${t.br}</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  }).join('');

  const hardNames = hard.slice(0, 3).map((m) => heroName(names, m.heroId, lang)).join(', ');
  const body = `<div class="hero"><img src="${esc(names.heroes[id]?.avatar || '')}" alt="${esc(name)}" width="72" height="72"><div><h1>${esc(t.heroH1(name))}</h1><p class="lead">${roles.map((r) => esc(t.lanes[r.role])).join(' · ')}${mainRk?.wr != null ? ` · ${t.wr} ${pct(lang, mainRk.wr)} (${t.ranks.diamond_plus})` : ''}</p></div></div>
<a class="cta" href="/?lang=${lang}#hero-${id}">${t.openApp}</a>
${recHtml}
${hard.length ? `<div class="cols"><div><h2>${t.hard}</h2><div class="card"><p class="muted">${esc(t.vs(name))}</p>${muList(hard, 'bad')}</div></div><div><h2>${t.easy}</h2><div class="card"><p class="muted">${esc(t.vs(name))}</p>${muList(easy, 'good')}</div></div></div>` : ''}
${duos.length ? `<h2>${t.duos}</h2><div class="card"><p class="muted">${t.duosNote}</p>${muList(duos, 'good')}</div>` : ''}
<h2>${t.byRank}</h2>${rankTables}
<p class="muted">${t.source(d)}</p>`;
  return page(lang, {
    path: `/champions/${slug}/`, title: t.heroTitle(name, ln, p), desc: t.heroDesc(name, ln, pct(lang, mainRk?.wr), hardNames, d),
    image: names.heroes[id]?.poster, modified: h.sources?.rankList,
    crumbs: [{ name: t.champions, url: `/${lang}/champions/` }, { name, url: `/${lang}/champions/${slug}/` }], body,
  });
}

// ── карта сайта и robots
async function sitemap() {
  const { names, ratings } = await base();
  const paths = ['/', '/tier-list/', ...LANES.map((l) => `/tier-list/${l.slug}/`), '/champions/', ...Object.values(names.heroes).map((h) => `/champions/${h.slug}/`)];
  const urls = paths.flatMap((p) => LANGS.map((lang) => `<url><loc>${ORIGIN}/${lang}${p}</loc><lastmod>${ratings.date}</lastmod>${
    LANGS.map((l) => `<xhtml:link rel="alternate" hreflang="${HREFLANG[l]}" href="${ORIGIN}/${l}${p}"/>`).join('')
  }<xhtml:link rel="alternate" hreflang="x-default" href="${ORIGIN}/en${p}"/></url>`));
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>`;
}
export const ROBOTS = `User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\n`;

// ── разбор адреса → HTML (или null = не наша страница)
export async function render(pathname) {
  const m = pathname.match(/^\/(en|ru|es|tr|pt)(\/.*)?$/);
  if (!m) return null;
  const lang = m[1]; const rest = m[2] || '/';
  if (rest === '/') return home(lang);
  if (rest === '/tier-list/') return tierList(lang);
  let x = rest.match(/^\/tier-list\/([a-z]+)\/$/); if (x) return tierList(lang, x[1]);
  if (rest === '/champions/') return championsList(lang);
  x = rest.match(/^\/champions\/([a-z0-9-]+)\/$/); if (x) return champion(lang, x[1]);
  return null;
}
export { sitemap, base };
