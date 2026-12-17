// Складывает все img/*.webp|jpg|png из dist-single в один img-pack.json (data: URI) и удаляет сами файлы.
// Нужно для сборки-артефакта: файлов получается слишком много, а один JSON публикуется одним файлом.
import fs from "node:fs";
import path from "node:path";
const dir = path.resolve(process.argv[2] || "dist-single");
const imgDir = path.join(dir, "img");
const mime = { ".webp": "image/webp", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml" };
const pack = {};
for (const f of fs.readdirSync(imgDir)) {
  const ext = path.extname(f).toLowerCase();
  if (!mime[ext]) continue;
  pack["img/" + f] = `data:${mime[ext]};base64,` + fs.readFileSync(path.join(imgDir, f)).toString("base64");
  fs.unlinkSync(path.join(imgDir, f));
}
fs.rmSync(imgDir, { recursive: true, force: true });
fs.writeFileSync(path.join(dir, "img-pack.json"), JSON.stringify(pack));
console.log("packed", Object.keys(pack).length, "files,", (fs.statSync(path.join(dir, "img-pack.json")).size / 1048576).toFixed(2), "MiB");
