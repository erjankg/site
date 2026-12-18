// Данные ИИ = наш ящик Tencent (ветка data-hero-tech), который робот обновляет каждую ночь.
// Читаем его при вопросе (с кэшем), поэтому ИИ всегда отвечает по свежему снимку — пересобирать ничего не надо.

export const BOX = 'https://cdn.jsdelivr.net/gh/erjankg/site@data-hero-tech';
const TTL_MS = 60 * 60 * 1000; // в памяти сервера держим час
const mem = new Map();

export async function box(path) {
  const hit = mem.get(path);
  if (hit && Date.now() - hit.t < TTL_MS) return hit.v;
  const res = await fetch(`${BOX}/${path}`, { cf: { cacheTtl: 3600, cacheEverything: true } });
  if (!res.ok) throw new Error(`ящик данных: ${path} → HTTP ${res.status}`);
  const v = await res.json();
  mem.set(path, { v, t: Date.now() });
  return v;
}

export const ROLE_RU = { Baron: 'Барон (топ)', Jungle: 'Лес', Mid: 'Мид', Dragon: 'Дракон (АДК)', Support: 'Поддержка' };
export const RANK_RU = { all: 'Все ранги', diamond_plus: 'Алмаз+', master_plus: 'Мастер+', challenger: 'Претендент+', apex: 'Leg Q (Легендарная очередь)' };

export const nameOf = (rec, id) => rec?.ru || rec?.en || rec?.cn || String(id);
