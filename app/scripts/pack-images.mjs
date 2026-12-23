// Складывает картинки из папок сборки (по умолчанию img/) в один img-pack.json (data: URI) и удаляет сами файлы.
// Нужно для сборки-артефакта: файлов получается слишком много, а один JSON публикуется одним файлом.
// Запуск: node scripts/pack-images.mjs <папка сборки> [подпапки…]   (например: dist-single img ic)
import fs from "node:fs";
import path from "node:path";
const dir = path.resolve(process.argv[2] || "dist-single");
const subs = process.argv.slice(3).length ? process.argv.slice(3) : ["img"];
const mime = { ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml" };
const pack = {};
for (const sub of subs) {
  const d = path.join(dir, sub);
  if (!fs.existsSync(d)) continue;
  let left = 0;
  for (const f of fs.readdirSync(d)) {
    const ext = path.extname(f).toLowerCase();
    if (!mime[ext] || fs.statSync(path.join(d, f)).isDirectory()) { left++; continue; }
    pack[sub + "/" + f] = `data:${mime[ext]};base64,` + fs.readFileSync(path.join(d, f)).toString("base64");
    fs.unlinkSync(path.join(d, f));
  }
  if (!left) fs.rmSync(d, { recursive: true, force: true });
}
fs.writeFileSync(path.join(dir, "img-pack.json"), JSON.stringify(pack));
console.log("packed", Object.keys(pack).length, "files,", (fs.statSync(path.join(dir, "img-pack.json")).size / 1048576).toFixed(2), "MiB");
