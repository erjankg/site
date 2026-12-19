/* fetch-icons.mjs — свои копии всех иконок (чемпионы, умения, предметы, руны, заклинания), чтобы сайт не зависел от чужих серверов.
   Запуск из app/:  node scripts/fetch-icons.mjs [адрес данных]   (по умолчанию https://pro-wildrift.com/data/)
   Выход: public/ic/<папка>-<файл>.webp + src/data/generated/local-icons.json (список готовых; читает src/lib/resolveImg.ts).
   Качает только недостающее: новая иконка из патча, которой ещё нет в списке, просто показывается с исходного сервера.
   Выкладка (deploy-site/deploy.mjs) запускает это перед сборкой. */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const APP = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(APP, "public/ic"), LIST = join(APP, "src/data/generated/local-icons.json");
const BASE = (process.argv[2] || "https://pro-wildrift.com/data/").replace(/\/?$/, "/");
const sharp = [import.meta.url, join(process.env.SHARP_FROM || APP, "x.js")].reduce((s, from) => { try { return s || createRequire(from)("sharp"); } catch { return s; } }, null);
if (!sharp) { console.log("::warning::нет sharp — новые иконки не скачаны"); process.exit(0); }
mkdirSync(OUT, { recursive: true });

// Имя файла по адресу — та же формула, что в src/lib/resolveImg.ts
const nameOf = (url) => url.replace(/[?#].*$/, "").split("/").slice(-2).join("-").replace(/\.(png|jpe?g|webp)$/i, "").replace(/[^\w.-]/g, "_");
const get = async (url) => {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(20000) });
      if (r.status === 404) return null;
      if (r.ok) return r;
    } catch { /* ещё раз */ }
    await new Promise((r) => setTimeout(r, 600 * (i + 1)));
  }
  return null;
};

// ── откуда берём адреса: данные в коде + живые данные ──
const ICON = /https:\/\/(?:game\.gtimg\.cn\/images\/lgamem\/act\/lrlib\/img\/[^"'\s\\]+?\.(?:png|jpg)|ddragon\.leagueoflegends\.com\/cdn\/[\d.]+\/img\/champion\/\w+\.png)/g;
const urls = new Set();
const scan = (t) => { for (const u of t.match(ICON) || []) if (!/poster|splash/i.test(u)) urls.add(u); };
const walk = (d) => readdirSync(d, { withFileTypes: true }).forEach((e) => (e.isDirectory() ? walk(join(d, e.name)) : /\.(json|ts|tsx)$/.test(e.name) && scan(readFileSync(join(d, e.name), "utf8"))));
walk(join(APP, "src"));
const cur = (await (await get(BASE + "patches.json"))?.json())?.current;
const live = ["tencent-map.json", ...["champions", "items", "runes"].map((x) => `patches/${cur}/${x}.json`)];
const texts = await Promise.all(live.map(async (f) => (await (await get(BASE + f))?.text()) || ""));
texts.forEach(scan);

// старые предметы и руны, которых в игре уже нет (страница «Патч», старые гайды): картинки wildriftfire, см. src/data/inlineIcons.ts
const raw = (f) => JSON.parse(readFileSync(join(APP, "src/data/raw", f), "utf8"));
const loose = (x) => x.toLowerCase().replace(/[^a-z0-9]/g, ""), paths = raw("icon-paths.json"), now = raw("live-icons.json");
for (const k of ["items", "runes"]) {
  const have = new Set(Object.keys(now[k]).map(loose));
  for (const [n, p] of Object.entries(paths[k])) if (!have.has(loose(n))) urls.add("https://www.wildriftfire.com/images/" + p.replace(/^\/icons\//, "").replace(/\.webp$/, ".png"));
}

// ── исходного файла больше нет: умение — из Data Dragon, портрет — из Community Dragon ──
const DD = "https://ddragon.leagueoflegends.com/cdn/14.24.1/";
const ddCache = {};
async function fromDataDragon(url) {
  const square = url.match(/\/champion\/(\w+)\.png$/);
  if (square && existsSync(join(APP, `public/champions/${square[1]}.png`))) return new Response(readFileSync(join(APP, `public/champions/${square[1]}.png`)));
  if (square) return get(`https://cdn.communitydragon.org/latest/champion/${square[1]}/square`);
  // SkillIcons/10380201_Icons_Ahri_Q.png: 1038 — чемпион, 02 — ячейка (00 пассивка, 02 Q, 03 W, 04 E, 05 R)
  const m = nameOf(url).match(/SkillIcons-\d{4,5}0([0-5])01_(?:Icons_)?([A-Za-z]+)_/);
  if (!m) return null;
  const champ = m[2], slot = +m[1];
  const d = await (ddCache[champ] ||= get(`${DD}data/en_US/champion/${champ}.json`).then((r) => r?.json()));
  const c = d?.data?.[champ];
  if (!c) return null;
  return get(slot === 0 ? `${DD}img/passive/${c.passive.image.full}` : `${DD}img/spell/${c.spells[slot - 2].image.full}`);
}

const todo = [...urls].filter((u) => !existsSync(join(OUT, nameOf(u) + ".webp")));
const lost = [], swapped = [];
await Promise.all(Array.from({ length: 12 }, async () => {
  for (let u; (u = todo.pop()); ) {
    try {
      let r = await get(u);
      if (!r || !/image/.test(r.headers.get("content-type") || "")) { r = await fromDataDragon(u); if (r) swapped.push(nameOf(u)); }
      if (!r) { lost.push(u); continue; }
      writeFileSync(join(OUT, nameOf(u) + ".webp"), await sharp(Buffer.from(await r.arrayBuffer())).resize(128, 128, { fit: "inside", withoutEnlargement: true }).webp({ quality: 86 }).toBuffer());
    } catch (e) { lost.push(`${u} (${e.message})`); }
  }
}));
// список: { папка: [файлы] }
const list = {};
for (const f of readdirSync(OUT).sort()) { const n = f.replace(/\.webp$/, ""), i = n.indexOf("-"); (list[n.slice(0, i)] ||= []).push(n.slice(i + 1)); }
writeFileSync(LIST, JSON.stringify(list) + "\n");
console.log(`иконки: адресов ${urls.size}, своих ${Object.values(list).flat().length}${swapped.length ? `, из Data Dragon ${swapped.length}: ${swapped.join(", ")}` : ""}${lost.length ? `\n::warning::не скачались ${lost.length}:\n${lost.join("\n")}` : ""}`);
