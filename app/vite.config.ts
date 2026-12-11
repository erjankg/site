import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";
import path from "node:path";
import { readFileSync, existsSync } from "node:fs";

// Виртуальный модуль: манифест картинок только при VITE_LOCAL_IMG=1 (сборка-артефакт), иначе пустой объект.
function imgManifest(local: boolean) {
  const id = "virtual:img-manifest";
  return {
    name: "img-manifest",
    resolveId: (i: string) => (i === id ? "\0" + id : null),
    load: (i: string) => {
      if (i !== "\0" + id) return null;
      const f = path.resolve(__dirname, "public-img/manifest.json");
      return `export default ${local && existsSync(f) ? readFileSync(f, "utf8") : "{}"};`;
    },
  };
}

// `npm run build:single` собирает всё в один index.html (для превью-ссылки).
// Обычный `npm run build` — стандартная сборка с чанками.
export default defineConfig(({ mode }) => ({
  plugins: [react(), imgManifest(process.env.VITE_LOCAL_IMG === "1"), ...(mode === "single" ? [viteSingleFile()] : [])],
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  build: mode === "single" ? { outDir: "dist-single" } : {},
}));
