// Из записей изменений (kb/out/changes.json) строит базу с историей для ИИ → kb/out/box/
//   current.json      — какой патч сейчас (официальный сайт + Tencent), список патчей
//   index.json        — все сущности: ключ, имена en/ru, раздел, сколько изменений, последний патч
//   e/<ключ>.json     — вся история одной сущности: цепочки «стат: значение с патча N до патча M»
// Старое НЕ удаляется: у прошлого значения просто появляется «до патча M».
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, 'out', 'box');
const { changes } = JSON.parse(readFileSync(join(HERE, 'out', 'changes.json'), 'utf8'));
const { patches } = JSON.parse(readFileSync(join(HERE, 'out', 'patches.json'), 'utf8'));

rmSync(OUT, { recursive: true, force: true });
mkdirSync(join(OUT, 'e'), { recursive: true });

const norm = (s) => String(s || '').toLowerCase().replace(/[’'`´]/g, '').replace(/[^a-z0-9а-яё]+/g, '-').replace(/^-|-$/g, '');
export const fileKey = (k) => k.replace(/[^a-z0-9-]+/gi, '_');

// ── текущая версия ───────────────────────────────────────────────────────────────
const notes = patches.filter((p) => p.type === 'notes' && p.key > 0);
const latest = notes[notes.length - 1];
let tencent = null;
try {
  const r = await fetch('https://raw.githubusercontent.com/erjankg/site/data-hero-tech/i18n-names.json');
  if (r.ok) tencent = (await r.json()).patch || null;
} catch {}
const newer = patches.filter((p) => p.type !== 'notes' && p.key > latest.key);
const current = {
  built: new Date().toISOString(),
  official: { patch: latest.patch, date: latest.date, title: latest.title, url: latest.url },
  tencent: tencent ? { patch: tencent, note: 'версия из данных Tencent (без буквы подпатча)' } : null,
  agree: tencent ? latest.patch.startsWith(tencent) : null,
  announced: newer.map((p) => ({ patch: p.patch, date: p.date, title: p.title, url: p.url, note: p.type === 'article' ? 'анонс/статья, не патч-нот с балансом' : 'патч-нот уже вышел, его правки появятся в базе после ночного обновления' })),
  patches: patches.filter((p) => p.key > 0).map((p) => ({ patch: p.patch, date: p.date?.slice(0, 10), type: p.type, title: p.titleRu || p.title, url: p.urlRu || p.url })),
};
writeFileSync(join(OUT, 'current.json'), JSON.stringify(current, null, 1));

// ── сущности и их история ────────────────────────────────────────────────────────
const ents = new Map();
for (const c of changes) {
  const key = c.entityKey || (c.entity ? `${c.section}:${norm(c.entity)}` : `${c.section}:${'misc'}`);
  if (!ents.has(key)) ents.set(key, { key, section: c.section, en: c.entity || null, ru: c.entityRu || null, changes: [] });
  const e = ents.get(key);
  if (!e.ru && c.entityRu) e.ru = c.entityRu;
  e.changes.push(c);
}

const index = [];
for (const e of ents.values()) {
  // цепочка по каждому стату: значение «to» действует до следующего изменения того же стата
  const chains = {};
  for (const c of e.changes) {
    if (!c.from) continue;
    const sk = [c.mode, c.part || '', c.parent || '', c.stat || ''].join('|');
    (chains[sk] ||= []).push(c);
  }
  const history = [];
  for (const [sk, list] of Object.entries(chains)) {
    const [mode, part, parent, stat] = sk.split('|');
    list.sort((a, b) => a.patchKey - b.patchKey);
    const steps = list.map((c, i) => ({
      patch: c.patch, date: c.date?.slice(0, 10), from: c.from, to: c.to,
      validFrom: c.patch, validUntil: list[i + 1]?.patch || null, // null = действует сейчас
      textRu: c.textRu, url: c.url,
    }));
    history.push({ mode, part: part || null, partRu: list.find((c) => c.partRu)?.partRu || null, parent: parent || null, stat: stat || null, lastKnown: steps[steps.length - 1].to, sincePatch: steps[steps.length - 1].patch, steps }); // lastKnown = последнее ОФИЦИАЛЬНО записанное значение; стат могли переименовать/переделать позже — сверять с текущими данными Tencent
  }
  // изменения по патчам — целиком, с причиной (для «что изменилось у X в патче N»)
  const byPatch = {};
  for (const c of e.changes) {
    const b = (byPatch[c.patch] ||= { patch: c.patch, date: c.date?.slice(0, 10), url: c.url, mode: c.mode, why: c.whyRu || c.why || null, lines: [] });
    b.lines.push({ part: c.partRu || c.part, text: c.textRu || c.text, en: c.textRu ? c.text : undefined, mode: c.mode !== 'rift' ? c.mode : undefined });
  }
  const patchesList = Object.values(byPatch).sort((a, b) => patchKeyOf(a.patch) - patchKeyOf(b.patch));
  const last = patchesList[patchesList.length - 1];
  const doc = { key: e.key, section: e.section, en: e.en, ru: e.ru, history, patches: patchesList };
  writeFileSync(join(OUT, 'e', `${fileKey(e.key)}.json`), JSON.stringify(doc));
  index.push({ key: e.key, file: `e/${fileKey(e.key)}.json`, section: e.section, en: e.en, ru: e.ru, n: e.changes.length, lastPatch: last?.patch || null });
}
function patchKeyOf(p) { const m = String(p || '').match(/^(\d+)\.(\d+)([a-z]?)$/); return m ? +m[1] * 10000 + +m[2] * 100 + (m[3] ? m[3].charCodeAt(0) - 96 : 0) : -1; }

index.sort((a, b) => a.section.localeCompare(b.section) || String(a.en).localeCompare(String(b.en)));
writeFileSync(join(OUT, 'index.json'), JSON.stringify({ built: current.built, current: current.official.patch, entities: index }));

const sec = index.reduce((a, x) => ((a[x.section] = (a[x.section] || 0) + 1), a), {});
console.log(`Текущий патч: официально ${current.official.patch} (${current.official.date?.slice(0, 10)}), Tencent ${tencent || '—'}; анонсы новее: ${newer.map((p) => p.patch).join(', ') || 'нет'}`);
console.log(`Сущностей: ${index.length}`, sec);
