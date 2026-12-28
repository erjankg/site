// Оверлей для OBS. Состояние (кто играет, счёт, что показывать) — с сервера по ключу, цифры — из тех же /data/, что у сайта.
const API = "https://aovitfjtxomazvgtomqn.supabase.co"; // те же публичные адрес и ключ, что в src/lobby/lobby.ts
const ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFvdml0Zmp0eG9tYXp2Z3RvbXFuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc5NTEwMzcsImV4cCI6MjExMzUyNzAzN30.xO0dK63IroHlGzvwv0zARuN4-tGiGOpMFEu6FLWI1hQ";
const Q = new URLSearchParams(location.search);
const DRAFT = Q.get("scene") === "draft", KEY = Q.get("key") ?? "";
const CHAT_MAX = 3, POLL = 2000, DATA_TTL = 30 * 60e3;

const $ = (s) => document.querySelector(s);
const pct = (n) => (n == null ? "" : n.toFixed(1).replace(".", ",") + "%");
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const img = (src, cls) => { const i = el("img", cls); i.src = src; i.alt = ""; return i; };
const color = (e, n) => { if (n != null) e.style.color = n >= 50 ? "var(--good)" : "var(--bad)"; return e; };
const plural = (n, a, b, c) => (n % 10 === 1 && n % 100 !== 11 ? a : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? b : c);

// ── Данные сайта ──
const cache = new Map();
async function data(path) {
  const c = cache.get(path);
  if (c && Date.now() - c.at < DATA_TTL) return c.json;
  try {
    const r = await fetch("/data/" + path, { signal: AbortSignal.timeout(10000) }); // связь зависла — не ждём вечно
    if (!r.ok) throw new Error(path + " " + r.status);
    const json = await r.json();
    cache.set(path, { at: Date.now(), json });
    return json;
  } catch (e) {
    if (c) return c.json; // сеть пропала — показываем последнее
    throw e;
  }
}
// Имя своей копии иконки — та же формула, что в src/lib/resolveImg.ts
const own = (url) => "/ic/" + url.replace(/[?#].*$/, "").split("/").slice(-2).join("-").replace(/\.(png|jpe?g|webp)$/i, "").replace(/[^\w.-]/g, "_") + ".webp";
const LANES = { Baron: "верхняя линия", Jungle: "лес", Mid: "мид", Dragon: "нижняя линия", Support: "саппорт" };
const RANKS = { diamond_plus: "Алмаз+", master_plus: "Мастер+", challenger: "Претендент+", apex: "Высший", all: "все ранги" };

// Матчап пары: сначала файл выбранного ранга, потом соседние. Пара записана не у обоих, поэтому смотрим и с другой стороны: 100 − винрейт врага
async function matchups(me, lane, ranks) {
  const out = new Map();
  for (const rank of ranks) {
    if (rank === "all") continue;
    const rows = (await data(`draft/${rank}.json`).catch(() => null))?.m?.[lane] ?? [], mirror = new Map();
    for (const [a, b, wr] of rows) { if (a === me && !out.has(b)) out.set(b, wr); else if (b === me) mirror.set(a, 100 - wr); }
    for (const [id, wr] of mirror) if (!out.has(id)) out.set(id, wr);
  }
  return out;
}
async function card(s) {
  if (!s.me) return null;
  const [index, names, ratings, hero] = await Promise.all([data("index.json"), data("tencent-map.json"), data("ratings.json"), data(`hero-tech/hero_${s.me}_stats.json`)]);
  const H = Object.fromEntries(index.champions.map((c) => [c.heroId, { name: c.nameRU || c.nameEN, roles: c.roles, icon: `/ic/champion-${c.nameEN}.webp` }]));
  const role = hero.roles.find((r) => r.role === s.role) ?? hero.roles[0];
  if (!H[s.me] || !role) return null;
  const want = RANKS[s.dataRank] ? s.dataRank : "master_plus";
  // Редкая роль: в нужном ранге цифр может не быть — берём ближайший, где они есть
  const ranks = [...new Set([want, "master_plus", "diamond_plus", "challenger", "apex", "all"])];
  const first = (get) => { for (const r of ranks) { const v = role.ranks[r] && get(role.ranks[r]); if (v != null && (!Array.isArray(v) || v.length)) return v; } return null; };
  const icons = (kind, ids) => ids.map((i) => names[kind][i]).filter(Boolean).map((e) => own(kind === "spells" ? e.icon : e.ourIcon || e.icon));
  const champ = (r) => ({ ...H[r.heroId], wr: r.wr });
  const pairs = await matchups(s.me, role.role, ranks);
  const mu = (first((r) => r.matchups) ?? []).filter((m) => H[m.heroId]);
  const all = (hero.partners ?? []).filter((p) => H[p.heroId]), often = all.filter((p) => p.pr >= 1);
  const rec = (k) => first((r) => r.recommended?.[k]);
  // Своя сборка или руны из пульта; такого варианта в данных больше нет — лучшие
  const pick = s.picks?.[`${s.me}|${role.role}`] ?? {}, chosen = (k, ids, id) => (id && first((r) => r[k]?.find((x) => x[ids].join("-") === id))) || rec(k);
  const core = chosen("core", "items", pick.build), boots = rec("boots"), runes = chosen("runes", "runes", pick.runes), spells = rec("spells");
  const wrRank = ranks.find((r) => role.ranks[r]?.wr != null) ?? want; // подписываем тот ранг, откуда взята цифра
  const c = {
    ...H[s.me], wr: first((r) => r.wr), tier: first((r) => r.tier), lane: LANES[role.role], rank: RANKS[wrRank],
    counters: [...mu].sort((a, b) => a.wr - b.wr).slice(0, 3).map(champ),
    duo: [...(often.length ? often : all)].sort((a, b) => b.wr - a.wr).slice(0, 3).map(champ),
    build: core && { wr: core.wr, icons: icons("items", [...core.items, ...(boots ? [boots.item] : [])]) },
    runes: runes && { wr: runes.wr, icons: icons("runes", runes.runes) },
    spells: spells && { wr: spells.wr, icons: icons("spells", spells.spells) },
    enemy: null,
  };
  const en = s.enemy && H[s.enemy];
  if (en) {
    const lane = en.roles.includes(role.role) ? role.role : en.roles[0], rows = ratings.rows.filter((r) => r.heroId === s.enemy && r.role === lane && r.wr != null);
    c.enemy = { ...en, vs: pairs.get(s.enemy) ?? null, wr: ranks.map((k) => rows.find((r) => r.rank === k)).find(Boolean)?.wr ?? null };
  }
  return c;
}

// ── Рисование ──
function iconSet(title, set, round) {
  const box = el("div", "in"), lab = el("div", "lab"), row = el("div", "set" + (round ? " r" : ""));
  lab.append(el("div", "sub", title), el("div", "pct g", pct(set.wr))); set.icons.forEach((src) => row.append(img(src)));
  box.append(lab, row); return box;
}
function champSet(a, b, list) {
  const box = el("div", "in"), lab = el("div", "lab"), row = el("div", "set");
  lab.append(el("div", "nm", a), el("div", "sub", b));
  list.forEach((c) => { const w = el("div", "c"); w.append(img(c.icon), color(el("div", "", pct(c.wr)), c.wr)); row.append(w); });
  box.append(lab, row); return box;
}
const BLOCKS = {
  build: (c) => c.build && iconSet("Сборка", c.build),
  runes: (c) => c.runes && iconSet("Руны", c.runes, true),
  counters: (c) => c.counters.length && champSet("Контрпики", "сложно против", c.counters),
  duo: (c) => c.duo.length && champSet("Дуэт", "лучше всего с", c.duo),
  spells: (c) => c.spells && iconSet("Заклинания", c.spells, true),
};
// Что крутится рядом с матчапом: тумблеры пульта (s.blocks). Пульт их ещё не менял — старый выбор одного варианта (s.block)
const queue = (s) => Array.isArray(s.blocks) ? Object.keys(BLOCKS).filter((k) => s.blocks.includes(k)) : s.block === "all" ? Object.keys(BLOCKS) : BLOCKS[s.block] ? [s.block] : ["build", "runes"];
let shown = [], at = 0;
function info(list) {
  shown = list.filter(Boolean); at = 0;
  $("#info").replaceChildren(...shown); shown.forEach((e, k) => e.classList.toggle("off", k > 0)); $("#info").hidden = !shown.length;
}
setInterval(() => { if (shown.length > 1) { shown[at].classList.add("off"); at = (at + 1) % shown.length; shown[at].classList.remove("off"); } }, DRAFT ? 8000 : 12000);

function drawTop(s) {
  const w = s.wins ?? 0, l = s.losses ?? 0;
  $("#nick").textContent = s.nick || ""; $("#rank").src = `/icons/ranks/${s.rankIcon || "Sovereign"}.webp`; $("#points").textContent = s.points ?? "";
  $("#rankBox").hidden = s.showRank === false; $("#score").hidden = s.showScore === false;
  $("#wins").textContent = w; $("#winsWord").textContent = plural(w, "победа", "победы", "побед");
  $("#losses").textContent = l; $("#lossesWord").textContent = plural(l, "поражение", "поражения", "поражений");
}
function drawDuel(c) {
  const box = el("div", "in"), me = el("div", "side"), duel = $("#duel"); let bar = null;
  me.append(Object.assign(el("div", "nm", c.name), { id: "champion" })); box.append(img(c.icon, "hero"), me);
  if (c.enemy) {
    const known = c.enemy.vs != null, a = known ? c.enemy.vs : c.wr, b = known ? 100 - c.enemy.vs : c.enemy.wr, en = el("div", "side en");
    // У кого меньше — красный, у кого больше — зелёный, и цифра, и его часть полоски
    const tone = (x, y) => (x === y || x == null || y == null ? "var(--txt)" : x > y ? "var(--good)" : "var(--bad)");
    const num = (x, y) => { const e = el("div", "pct", pct(x)); e.style.color = tone(x, y); return e; };
    me.append(num(a, b)); en.append(el("div", "nm", c.enemy.name), num(b, a));
    if (a != null && b != null) {
      bar = el("div", "bar"); const l = el("i"), r = el("i"), k = a / (a + b);
      l.style.cssText = `transform-origin:left;transform:scaleX(${k});background:${tone(a, b)}`; r.style.cssText = `transform-origin:right;transform:scaleX(${1 - k});background:${tone(b, a)}`; bar.append(l, r);
    }
    if (!known) { const n = el("div", "sub mid"); n.append("общий", el("br"), "винрейт"); box.append(n); }
    box.append(en, img(c.enemy.icon, "hero"));
  } else {
    const r = el("div", "right"); me.append(el("div", "sub", c.lane)); r.append(el("div", "sub", "Винрейт, " + c.rank), color(el("div", "pct", pct(c.wr)), c.wr)); box.append(r);
  }
  duel.classList.toggle("flat", !bar); duel.replaceChildren(box, ...(bar ? [bar] : []));
}
function drawMe(c) {
  const box = el("div", "in"), a = el("div"), r = el("div", "right");
  a.append(Object.assign(el("div", "nm", c.name), { id: "champion" }), el("div", "sub", c.lane)); r.append(Object.assign(color(el("div", "pct", pct(c.wr)), c.wr), { id: "winrate" })); if (c.tier) r.append(el("div", "tier", "Тир " + c.tier));
  box.append(img(c.icon, "hero"), a, r); $("#me").replaceChildren(box);
  $("#counters").replaceChildren(champSet("Сложно", "против", c.counters)); $("#duo").replaceChildren(champSet("Хорошо", "вместе с", c.duo));
}
// Длинное имя (Нуну и Виллумп) уменьшаем, чтобы влезло целиком
function fitNames() {
  for (const n of document.querySelectorAll(".nm")) for (let px = parseFloat(getComputedStyle(n).fontSize); n.offsetWidth && n.scrollWidth > n.clientWidth && px > 18; ) n.style.fontSize = --px + "px";
}
// ── Цель и донат. Чемпион выбран — они в верхней полосе, не выбран — внизу рядом с чатом ──
function drawExtras(s, hasCard) {
  const target = s.goal ?? 10, w = s.wins ?? 0, goal = s.showGoal !== false && target > 0, d = s.donation, don = s.showDonation !== false;
  $("#goalTop").hidden = !goal || !hasCard; $("#goal").hidden = !goal || hasCard;
  for (const e of [$("#goalTop .num"), $("#goal .num")]) e.textContent = `${w} из ${target}`;
  $("#goal i").style.transform = `scaleX(${Math.min(1, w / (target || 1))})`;
  $("#donTop").hidden = !don || !d || !hasCard; $("#don").hidden = !don || hasCard;
  for (const id of ["#donTop", "#don"]) { $(id + " .who").textContent = d ? d.name : "пока нет"; $(id + " .num").textContent = d ? d.sum : ""; }
}
// Новый донат всплывает на 3,5 секунды, несколько подряд встают в очередь
let lastDon, donQueue = [], donBusy = false;
function donation(d) {
  const id = d?.id ?? null;
  if (lastDon !== undefined && id && id !== lastDon) { donQueue.push(d); if (!donBusy) nextDon(); }
  lastDon = id; // первый раз после открытия не показываем: этот донат уже был
}
function nextDon() {
  const d = donQueue.shift(), a = $("#alert"); donBusy = !!d; if (!d) return;
  a.querySelector(".name").textContent = d.name; a.querySelector(".text").textContent = d.text || ""; a.querySelector(".text").hidden = !d.text; a.querySelector(".sum").textContent = d.sum;
  a.classList.add("on"); setTimeout(() => { a.classList.remove("on"); setTimeout(nextDon, 450); }, 3500);
}
let lastCard = "";
function drawCard(s, c) {
  // Враг выбран — идёт матч, крутим выбранное в пульте. Врага нет — между матчами, показываем о чемпионе всё
  const blocks = c && !c.enemy ? Object.keys(BLOCKS) : queue(s), key = JSON.stringify([c, blocks]);
  if (key === lastCard) return;
  lastCard = key;
  for (const id of ["#duel", "#me", "#counters", "#duo"]) $(id).hidden = !c;
  if (!c) return info([]);
  if (DRAFT) { drawMe(c); info([BLOCKS.build(c), BLOCKS.runes(c)]); }
  else { drawDuel(c); info(blocks.map((k) => BLOCKS[k](c))); }
  fitNames(); document.fonts.ready.then(fitNames);
}

// ── Чат Twitch: только чтение, без входа ──
let ws = null, channel = "", retry = 0, heard = 0;
// Twitch пишет PING раз в ~5 минут. Молчит дольше 7 — связь оборвалась незаметно, подключаемся заново
setInterval(() => { if (ws && Date.now() - heard > 7 * 60e3) { const old = ws; old.onclose = old.onmessage = null; old.close(); join(); } }, 30e3);
function addChat(nick, text, id) { const c = $("#chat"), d = el("div"); if (id) d.dataset.id = id; d.append(el("span", "", nick), text); c.append(d); c.classList.remove("empty"); while (c.children.length > CHAT_MAX) c.firstChild.remove(); }
function chat(name) {
  name = (name || "").toLowerCase();
  if (name === channel) return;
  channel = name; clearTimeout(retry); if (ws) { ws.onclose = null; ws.close(); ws = null; }
  $("#chat").replaceChildren(); if (channel && !DRAFT) join();
}
function join() {
  heard = Date.now();
  const sock = (ws = new WebSocket("wss://irc-ws.chat.twitch.tv:443"));
  sock.onopen = () => { sock.send("CAP REQ :twitch.tv/tags twitch.tv/commands"); sock.send("NICK justinfan" + (10000 + Math.floor(Math.random() * 80000))); sock.send("JOIN #" + channel); };
  sock.onmessage = (e) => {
    heard = Date.now();
    for (const line of e.data.split("\r\n")) {
      if (line.startsWith("PING")) { sock.send("PONG :tmi.twitch.tv"); continue; }
      const m = line.match(/^(?:@(\S+) )?:(\w+)!\S+ PRIVMSG #\S+ :(.*)$/);
      if (m) addChat(m[1]?.match(/(?:^|;)display-name=([^;]+)/)?.[1] ?? m[2], m[3].replace(/^\x01ACTION (.*)\x01$/, "$1"), m[1]?.match(/(?:^|;)id=([^;]+)/)?.[1]);
      else if (/^\S+ :\S+ CLEARMSG /.test(line)) { const id = line.match(/[@;]target-msg-id=([^; ]+)/)?.[1]; for (const d of $("#chat").children) if (d.dataset.id === id) { d.remove(); break; } } // удалено одно сообщение
      else if (/^\S+ :\S+ CLEARCHAT /.test(line)) $("#chat").replaceChildren(); // модератор убрал сообщения
    }
  };
  sock.onclose = () => { retry = setTimeout(join, 5000); };
}

// ── Цикл ──
async function tick() {
  const r = await fetch(API + "/rest/v1/rpc/get_overlay", { method: "POST", headers: { apikey: ANON, Authorization: "Bearer " + ANON, "Content-Type": "application/json" }, body: JSON.stringify({ p_key: KEY }), signal: AbortSignal.timeout(8000) });
  if (!r.ok) return;
  const s = await r.json();
  $("#scene").hidden = !s; if (!s) return; // ключ сменили — ничего не показываем
  const chatOn = s.showChat !== false && !!s.twitch;
  drawTop(s); $("#chat").hidden = !chatOn; $(".bot").classList.toggle("nochat", !chatOn); chat(chatOn ? s.twitch : "");
  $("#chat").classList.toggle("empty", !$("#chat").children.length);
  if (!DRAFT) { drawExtras(s, !!s.me); if (s.showDonation !== false) donation(s.donation); }
  drawCard(s, await card(s));
}
$("#scene").classList.add(DRAFT ? "draft" : "game");
if (Q.has("compact")) document.body.classList.add("compact");
(async () => { for (;;) { try { await tick(); } catch (e) { console.warn("overlay", e); } await new Promise((ok) => setTimeout(ok, POLL)); } })();
