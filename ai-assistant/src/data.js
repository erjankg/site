// Данные ИИ = наш ящик Tencent (ветка data-hero-tech), который робот обновляет каждую ночь.
// Читаем его при вопросе (с кэшем), поэтому ИИ всегда отвечает по свежему снимку — пересобирать ничего не надо.
import { branchJson } from './cdn.js';

const TTL_MS = 60 * 60 * 1000; // в памяти сервера держим час
const mem = new Map();

export async function box(path) {
  const hit = mem.get(path);
  if (hit && Date.now() - hit.t < TTL_MS) return hit.v;
  const v = await branchJson('data-hero-tech', path);
  mem.set(path, { v, t: Date.now() });
  return v;
}

export const ROLE_RU = { Baron: 'Барон (топ)', Jungle: 'Лес', Mid: 'Мид', Dragon: 'Дракон (АДК)', Support: 'Поддержка' };
export const RANK_RU = { all: 'Все ранги', diamond_plus: 'Алмаз+', master_plus: 'Мастер+', challenger: 'Претендент+', apex: 'Leg Q (Легендарная очередь)' };

export const nameOf = (rec, id) => rec?.ru || rec?.en || rec?.cn || String(id);
