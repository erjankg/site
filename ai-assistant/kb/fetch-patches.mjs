// Скачивает архив официальных патч-нотов Wild Rift (en + ru) в kb/.cache/patches/.
// Список страниц берётся из официальной карты сайта. Уже скачанное повторно не качается.
//   node kb/fetch-patches.mjs           — докачать недостающее
//   node kb/fetch-patches.mjs --refresh — перекачать всё
import { mkdirSync, existsSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const DIR = join(dirname(fileURLToPath(import.meta.url)), '.cache', 'patches');
const BASE = 'https://wildrift.leagueoflegends.com';
const REFRESH = process.argv.includes('--refresh');
const UA = { 'user-agent': 'Mozilla/5.0 (compatible; pro-wildrift-kb/1.0)' };

mkdirSync(DIR, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// страницы, где есть изменения игры (патч-ноты, превью и статьи про геймплей патча)
const PATCH_RE = /\/en-us\/news\/game-updates\/([a-z0-9-]*patch[a-z0-9-]*)\/?$/;

export async function listPatchSlugs() {
  const xml = await (await fetch(`${BASE}/en-us/sitemap_loc.xml`, { headers: UA })).text();
  const slugs = new Set();
  for (const m of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const s = m[1].match(PATCH_RE);
    if (s) slugs.add(s[1]);
  }
  return [...slugs].sort();
}

export async function fetchPage(locale, slug) {
  const res = await fetch(`${BASE}/${locale}/news/game-updates/${slug}/`, { headers: UA });
  if (!res.ok) return { status: res.status };
  const html = await res.text();
  const m = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) return { status: 'no-data' };
  const page = JSON.parse(m[1]).props.pageProps.page;
  return {
    status: 200,
    slug,
    locale,
    url: `${BASE}/${locale}/news/game-updates/${slug}/`,
    title: page.title,
    date: page.displayedPublishDate || null,
    blades: (page.blades || []).filter((b) => !['riotbar', 'articleCardCarousel'].includes(b.type)),
  };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const slugs = await listPatchSlugs();
  console.log(`Страниц про патчи в карте сайта: ${slugs.length}`);
  let got = 0, skipped = 0;
  const failed = [];
  for (const slug of slugs) {
    for (const locale of ['en-us', 'ru-ru']) {
      const file = join(DIR, `${slug}.${locale}.json`);
      if (!REFRESH && existsSync(file)) { skipped++; continue; }
      try {
        const p = await fetchPage(locale, slug);
        if (p.status !== 200) { failed.push(`${locale} ${slug}: ${p.status}`); continue; }
        writeFileSync(file, JSON.stringify(p));
        got++;
      } catch (e) {
        failed.push(`${locale} ${slug}: ${e.message}`);
      }
      await sleep(250);
    }
  }
  console.log(`Скачано: ${got}, уже было: ${skipped}, не вышло: ${failed.length}`);
  if (failed.length) console.log(failed.join('\n'));
}
