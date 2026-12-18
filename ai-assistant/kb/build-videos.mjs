// Советы из видео (kb/sources/videos.json) → kb/out/box/v/facts.json
//   • patchAtDate — какой патч был живым в день выхода видео
//   • changedSince — если совет держится на механике (dependsOn), а её меняли ПОСЛЕ видео — список изменений
//   • pbe — тестовый сервер, не живая игра
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const BOX = join(HERE, 'out', 'box');
const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const src = read(join(HERE, 'sources', 'videos.json'));
const { patches } = read(join(HERE, 'out', 'patches.json'));
const { changes } = read(join(HERE, 'out', 'changes.json'));
const TM = read(join(HERE, '.cache', 'tencent-map.json'));
const index = read(join(BOX, 'index.json'));

const notes = patches.filter((p) => p.type === 'notes' && p.key > 0 && p.date);
const patchAt = (date) => [...notes].reverse().find((p) => p.date.slice(0, 10) <= date)?.patch || null;
const normEn = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]+/g, '');
const heroKey = new Map(Object.entries(TM.heroes).map(([id, h]) => [normEn(h.en), `champion:${id}`]));
const ALIAS = { WUKONG: 'MONKEYKING', KAISA: 'KAISA', DRMUNDO: 'DRMUNDO', JARVANIV: 'JARVANIV', REKSAI: 'REKSAI', KHAZIX: 'KHAZIX', VELKOZ: 'VELKOZ', NUNU: 'NUNU' };
const champKey = (en) => heroKey.get(normEn(en)) || heroKey.get(ALIAS[normEn(en)] || '') || null;

const videos = {};
for (const [id, v] of Object.entries(src.videos)) videos[id] = { ...v, url: `https://www.youtube.com/watch?v=${id}`, patchAtDate: patchAt(v.date) };

let stale = 0;
const facts = src.facts.map((f, i) => {
  const v = videos[f.v];
  const out = {
    id: `v${i + 1}`, video: f.v, author: v.author, who: v.who, date: v.date, patchAtDate: v.patchAtDate,
    topic: f.topic, tags: f.tags, champs: f.champs, champKeys: f.champs.map(champKey).filter(Boolean),
    text: f.text, confidence: f.pbe || v.pbe ? 'PBE — тестовый сервер, не живая игра' : 'совет игрока (мнение, не правило игры)',
  };
  if (f.pbe || v.pbe) out.pbe = true;
  if (f.dependsOn) {
    const re = new RegExp(f.dependsOn, 'i');
    const after = changes
      .filter((c) => c.mode === 'rift' && (c.section !== 'champion' || out.champKeys.includes(c.entityKey)) && c.date && c.date.slice(0, 10) > v.date && re.test(`${c.entity || ''} ${c.stat || ''} ${c.topic || ''} ${c.text}`))
      .sort((a, b) => b.patchKey - a.patchKey);
    if (after.length) {
      stale++;
      out.changedSince = { count: after.length, latest: after.slice(0, 5).map((c) => ({ patch: c.patch, what: c.entityRu || c.entity || c.topic, text: c.textRu || c.text })) };
    }
  }
  return out;
});

mkdirSync(join(BOX, 'v'), { recursive: true });
writeFileSync(join(BOX, 'v', 'facts.json'), JSON.stringify({ about: src._about, videos, conflicts: src.conflicts || [], facts }));
index.videos = { facts: facts.length, videos: Object.keys(videos).length, file: 'v/facts.json' };
writeFileSync(join(BOX, 'index.json'), JSON.stringify(index));
console.log(`Видео: ${Object.keys(videos).length}, советов: ${facts.length}, PBE: ${facts.filter((f) => f.pbe).length}, механику меняли после видео: ${stale}`);
console.log(Object.values(videos).map((v) => `${v.date} ${v.author} → патч ${v.patchAtDate}`).join('\n'));
