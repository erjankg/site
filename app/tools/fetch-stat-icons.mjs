#!/usr/bin/env node
/* Скачивает иконки статов в public/icons/stats/<source>/<key>.<ext> и делает
   public/icons/stats/compare.html — оба набора рядом, чтобы выбрать один стиль.
   Запуск из корня проекта:  node tools/fetch-stat-icons.mjs
   Почему локально, а не ссылкой на чужой CDN: чужой сервер может закрыть доступ или
   переименовать файл — и у тебя на сайте пропадут все иконки разом. */
import { mkdir, writeFile, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(await readFile(join(root, "src/data/stat-icons.json"), "utf8"));
const out = join(root, "public/icons/stats");
const sources = ["riftgg", "lolwiki"];
const result = [];

for (const s of manifest.stats) {
  for (const src of sources) {
    const url = s[src];
    if (!url) continue;
    const ext = (url.split("?")[0].match(/\.(svg|png|webp)$/i)?.[1] ?? "png").toLowerCase();
    const file = join(out, src, `${s.key}.${ext}`);
    try {
      const res = await fetch(url, { headers: { "User-Agent": "pro-wildrift icon fetch (fan site)" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, Buffer.from(await res.arrayBuffer()));
      result.push({ key: s.key, ru: s.ru, src, path: `${src}/${s.key}.${ext}`, ok: true });
      console.log("✓", src, s.key);
    } catch (e) {
      result.push({ key: s.key, ru: s.ru, src, ok: false, err: String(e.message || e) });
      console.log("✗", src, s.key, e.message || e);
    }
  }
}

const cell = (r) => (r?.ok ? `<img src="${r.path}" alt="" width="28" height="28">` : `<span class="miss">${r ? "ошибка" : "—"}</span>`);
const rows = manifest.stats
  .map((s) => {
    const a = result.find((r) => r.key === s.key && r.src === "riftgg");
    const b = result.find((r) => r.key === s.key && r.src === "lolwiki");
    return `<tr><td>${s.ru}</td><td>${cell(a)}</td><td>${cell(b)}</td></tr>`;
  })
  .join("\n");
await mkdir(out, { recursive: true });
await writeFile(
  join(out, "compare.html"),
  `<!doctype html><meta charset="utf-8"><title>Иконки статов — сравнение</title>
<style>body{background:#0F1013;color:#EDEFF2;font:14px system-ui;padding:24px}table{border-collapse:collapse}
td,th{padding:10px 16px;border-bottom:1px solid #262A30;text-align:left}img{display:block}.miss{color:#8A919B}</style>
<h1>Иконки статов</h1><p>Слева — riftgg (стиль Wild Rift), справа — LoL Wiki (стиль LoL PC). Выбери ОДИН стиль: смешивать нельзя.</p>
<table><tr><th>Стат</th><th>riftgg</th><th>LoL Wiki</th></tr>${rows}</table>`
);
console.log(`\nГотово: ${result.filter((r) => r.ok).length}/${result.length}. Открой public/icons/stats/compare.html`);
