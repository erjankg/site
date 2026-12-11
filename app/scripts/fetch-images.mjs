/* fetch-images.mjs — локальные копии картинок для сборки-артефакта (песочница без внешних картинок).
   Запуск: node scripts/fetch-images.mjs   (из app/). Нужен sharp (ищется в app/node_modules или /opt/npm-tools).
   Выход: public-img/img/<file> + public-img/manifest.json { "<remoteUrl>": "img/<file>" }.
   Манифест подхватывается ТОЛЬКО при VITE_LOCAL_IMG=1 (виртуальный модуль в vite.config.ts → src/lib/resolveImg.ts).
   Что качаем: иконки чемпионов (ddragon 14.24.1 → communitydragon → Tencent avatar), предметы и руны (wildriftfire),
   14 заклинаний (wildriftfire /images/summoners/<slug>.png, 4 недостающих — фолбэки), постер Thresh (Tencent).
   Умения и сплэши чемпионов НЕ качаем (слишком много файлов) — в артефакте у них инициалы/фолбэк. */
import { readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const APP = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(APP, "public-img");
const IMG = join(OUT, "img");
const require = createRequire(import.meta.url);
let sharp;
try { sharp = require("sharp"); } catch { sharp = createRequire("/opt/npm-tools/node_modules/")("sharp"); }

rmSync(IMG, { recursive: true, force: true });
mkdirSync(IMG, { recursive: true });

const manifest = {};
const missing = [];
const files = new Set();

async function get(url, tries = 3) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url);
      if (!r.ok) return { status: r.status };
      const ct = r.headers.get("content-type") || "";
      if (!/image/.test(ct)) return { status: 415 };
      return { status: 200, buf: Buffer.from(await r.arrayBuffer()) };
    } catch (e) {
      if (i === tries - 1) return { status: 0, err: String(e) };
      await new Promise((r) => setTimeout(r, 500 * (i + 1)));
    }
  }
}

async function save(buf, name, size = 96) {
  const file = `${name}.webp`;
  const out = await sharp(buf).resize(size, size, { fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
  writeFileSync(join(IMG, file), out);
  files.add(file);
  return `img/${file}`;
}

async function pool(items, n, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const it = items[i++]; await fn(it); } }));
}

// ── Tencent hero list (avatar по английскому имени из имени файла постера) ──
const hl = JSON.parse(await (await fetch("https://game.gtimg.cn/images/lgamem/act/lrlib/js/heroList/hero_list.js")).text()).heroList;
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const tencent = {};
for (const h of Object.values(hl)) {
  const m = /Posters\/([^/]+?)_0\.jpg/.exec(h.poster || "");
  if (m) tencent[norm(m[1])] = h;
}

// ── (a) чемпионы ──
const roster = readFileSync(join(APP, "src/data/roster.ts"), "utf8");
const champs = [...roster.matchAll(/key: "([A-Za-z]+)".*?icon: "([^"]+)"/g)].map((m) => ({ key: m[1], icon: m[2] }));
await pool(champs, 8, async ({ key, icon }) => {
  const cd = `https://cdn.communitydragon.org/latest/champion/${key}/square`;
  const urls = [icon, cd];
  let r = await get(icon);
  let used = icon;
  if (r.status !== 200) { r = await get(cd); used = cd; }
  if (r.status !== 200) {
    const t = tencent[norm(key)];
    if (t) { r = await get(t.avatar); used = t.avatar; }
  }
  if (r.status !== 200) { missing.push(`${key}: no source (${r.status})`); return; }
  const m = await save(r.buf, `champ-${key.toLowerCase()}`);
  for (const u of urls) manifest[u] = m; // оба URL, которые пробует ChampionIcon, → один локальный файл
  if (used !== icon) console.log(`  ${key}: ddragon 404 → ${used}`);
});

// ── (b) предметы и руны: те же URL, что строит src/data/inlineIcons.ts ──
const paths = JSON.parse(readFileSync(join(APP, "src/data/raw/icon-paths.json"), "utf8"));
const CDN = "https://www.wildriftfire.com/images/";
const toCdn = (p) => CDN + p.replace(/^\/icons\//, "").replace(/\.webp$/, ".png");
const gi = [...Object.values(paths.items).map((p) => ["item", p]), ...Object.values(paths.runes).map((p) => ["rune", p])];
await pool(gi, 8, async ([kind, p]) => {
  const url = toCdn(p);
  const r = await get(url);
  if (r.status !== 200) { missing.push(`${url} -> ${r.status}`); return; }
  manifest[url] = await save(r.buf, `${kind}-${p.split("/").pop().replace(/\.\w+$/, "")}`);
});

// ── (c) заклинания: приложение отдаёт путь "/icons/spells/<slug>.png" как есть ──
const SP = "https://www.wildriftfire.com/images/summoners/";
const DD = "https://ddragon.leagueoflegends.com/cdn/14.24.1/img/spell/";
// у wildriftfire нет clarity/dash/hexflash/mark → ближайшие аналоги
const spellFallback = { clarity: DD + "SummonerMana.png", dash: DD + "SummonerSnowball.png", mark: DD + "SummonerSnowball.png", hexflash: SP + "flash.png" };
await pool(Object.values(paths.spells), 4, async (p) => {
  const slug = p.split("/").pop().replace(/\.\w+$/, "");
  let r = await get(SP + slug + ".png");
  let src = SP + slug + ".png";
  if (r.status !== 200 && spellFallback[slug]) { missing.push(`${src} -> ${r.status} (fallback ${spellFallback[slug]})`); src = spellFallback[slug]; r = await get(src); }
  if (r.status !== 200) { missing.push(`${src} -> ${r.status}`); return; }
  manifest[p] = await save(r.buf, `spell-${slug}`);
});

// ── (d) постер Thresh (WR) ──
const poster = hl["10130"].poster; // Thresh
const pr = await get(poster);
if (pr.status !== 200) missing.push(`${poster} -> ${pr.status}`);
else {
  const out = await sharp(pr.buf).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  writeFileSync(join(IMG, "thresh-poster.jpg"), out);
  files.add("thresh-poster.jpg");
  manifest[poster] = "img/thresh-poster.jpg";
}

writeFileSync(join(OUT, "manifest.json"), JSON.stringify(Object.fromEntries(Object.entries(manifest).sort()), null, 0));
console.log(`files: ${files.size}, manifest entries: ${Object.keys(manifest).length}`);
if (missing.length) console.log("MISSING/404:\n  " + missing.join("\n  "));
