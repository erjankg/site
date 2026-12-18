// Описания предметов для ИИ — из НАШЕЙ базы (Firestore items): статы и эффект на русском.
// Всё остальное (винрейты, матчапы, сборки, руны, напарники) ИИ читает живьём из ящика Tencent — см. src/data.js.
// Запуск: node ai-assistant/build-kb.mjs  →  ai-assistant/src/items.json (после правок предметов в админке)
import { writeFileSync } from 'node:fs';

const PROJECT = 'wildrift-stats-600c0';
const CAT_RU = { defensive: 'защита', magic: 'магия', support: 'поддержка', enchants: 'чары ботинок', boots: 'ботинки', physical: 'физ. урон' };

const richToPlain = (s) => String(s || '')
  .replace(/\[icon:[^\]]*\]/g, '')
  .replace(/\[([^\]|]*)\|[^\]]*\]/g, '$1')
  .replace(/\s{2,}/g, ' ')
  .trim();

function decode(v) {
  if (v == null) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  return null;
}

const items = [];
let pageToken = '';
do {
  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/items?pageSize=300`
    + (pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : '');
  const j = await fetch(url).then((r) => r.json());
  if (j.error) throw new Error(`Firestore items: ${j.error.message}`);
  for (const d of j.documents || []) {
    const f = {}; for (const k in d.fields || {}) f[k] = decode(d.fields[k]);
    items.push({
      ru: f.name_ru, en: f.name_en,
      category: CAT_RU[f.category] || f.category,
      cost: f.cost,
      stats: richToPlain(f.stats),
      effect: richToPlain(f.description_ru || f.description_en || ''),
      source: 'база предметов сайта',
    });
  }
  pageToken = j.nextPageToken || '';
} while (pageToken);

const out = new URL('./src/items.json', import.meta.url);
writeFileSync(out, JSON.stringify(items));
console.log(`✓ src/items.json: ${items.length} предметов`);
