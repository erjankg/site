import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";
import path from "node:path";

// `npm run build:single` собирает всё в один index.html (для превью-ссылки).
// Обычный `npm run build` — стандартная сборка с чанками.
export default defineConfig(({ mode }) => ({
  plugins: [react(), ...(mode === "single" ? [viteSingleFile()] : [])],
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  build: mode === "single" ? { outDir: "dist-single" } : {},
}));
