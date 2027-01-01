/* fetch-splashes.mjs — сплэши чемпионов (Data Dragon PC) для артефакта: webp 800px, добавляются в public-img/manifest.json. */
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const APP = join(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
let sharp; try { sharp = require("sharp"); } catch { sharp = createRequire("/opt/npm-tools/node_modules/")("sharp"); }
const src = readFileSync(join(APP, "src/data/roster.ts"), "utf8");
const keys = [...new Set([...src.matchAll(/key:\s*"([A-Za-z0-9]+)"/g)].map((m) => m[1]))];
const mpath = join(APP, "public-img/manifest.json");
const manifest = JSON.parse(readFileSync(mpath, "utf8"));
const base = "https://ddragon.leagueoflegends.com/cdn/img/champion/splash/";
let ok = 0, bad = [];
let i = 0;
await Promise.all(Array.from({ length: 6 }, async () => { while (i < keys.length) {
  const k = keys[i++]; const dd = ({ Kogmaw: "KogMaw", Ksante: "KSante", Reksai: "RekSai" })[k] || k; const url = `${base}${dd}_0.jpg`; // те же исключения, что в src/data/splashArt.ts
  try { const r = await fetch(`${base}${dd}_0.jpg`); if (!r.ok) { bad.push(k); continue; }
    const out = await sharp(Buffer.from(await r.arrayBuffer())).resize(800, null, { withoutEnlargement: true }).webp({ quality: 55 }).toBuffer();
    writeFileSync(join(APP, "public-img/img", `splash-${k}.webp`), out); manifest[url] = `img/splash-${k}.webp`; ok++;
  } catch { bad.push(k); } } }));
writeFileSync(mpath, JSON.stringify(manifest));
console.log("ok", ok, "of", keys.length, "bad", bad.join(","));
