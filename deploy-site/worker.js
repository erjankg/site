// Сервер pro-wildrift.com (Cloudflare Worker). Сам сайт — статичные файлы (ASSETS).
// Воркер включается только на адресах из run_worker_first (wrangler.jsonc):
//   • страницы для Google /<lang>/… (seo.js), /sitemap.xml, /robots.txt;
//   • старые адреса старого сайта → постоянное перенаправление (301), чтобы не потерять позиции в Google.
import { render, sitemap, ROBOTS, base } from './seo.js';

const OLD_LANE = { top: 'top', jungle: 'jungle', mid: 'mid', bot: 'adc', adc: 'adc', support: 'support' };
const OLD_TOOLS = ['/drafter/', '/damage-calculator/', '/map-strategy/', '/coaching/'];
const redirect = (url, to) => Response.redirect(new URL(to, url).toString(), 301);
const html = (body, status = 200) => new Response(body, {
  status,
  headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=600, s-maxage=3600' },
});

async function oldUrl(url) {
  let p = url.pathname;
  if (!p.endsWith('/') && !/\.[a-z0-9]+$/i.test(p)) p += '/';
  if (p === '/champions/') return redirect(url, '/ru/champions/');
  let m = p.match(/^\/champions\/([a-z0-9-]+)\/$/);
  if (m) {
    const { names } = await base();
    const slugs = new Set(Object.values(names.heroes).map((h) => h.slug));
    const slug = slugs.has(m[1]) ? m[1] : names.oldChampionSlugs?.[m[1]];
    return redirect(url, slug ? `/ru/champions/${slug}/` : '/ru/champions/');
  }
  if (p === '/tier-list/') return redirect(url, '/ru/tier-list/');
  m = p.match(/^\/tier-list\/([a-z]+)\/$/);
  if (m) return redirect(url, OLD_LANE[m[1]] ? `/ru/tier-list/${OLD_LANE[m[1]]}/` : '/ru/tier-list/');
  m = p.match(/^\/(items|runes)\/([a-z0-9-]+)\/$/);
  if (m) return redirect(url, `/#${m[1] === 'items' ? 'item' : 'rune'}-${m[2]}`);
  if (p === '/items/' || p === '/runes/') return redirect(url, `/#${p.slice(1, -1)}`);
  if (OLD_TOOLS.includes(p)) return redirect(url, '/');
  return null;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const p = url.pathname;
    try {
      // Данные сайта через свой домен: из ящика data-hero-tech (GitHub), кэш Cloudflare 1 ч.
      // Свежее jsDelivr (тот держит файлы чемпионов до 12 ч) и без чужого адреса в сайте.
      if (p.startsWith('/data/')) {
        const file = p.slice(6);
        // Слепки патчей (история, сравнение «до/после») — ветка data-patches: /data/patches.json, /data/patches/7.3/items.json
        const isPatch = file === 'patches.json' || file === 'wr-calc.mjs' || /^patches\/\d+\.\d+[a-z]?\/[a-z]+\.json$/.test(file);
        if (!isPatch && (!/^[a-z0-9_\-/]+\.json$/i.test(file) || file.includes('..'))) return new Response('Not found', { status: 404 });
        const type = file.endsWith('.mjs') ? 'text/javascript; charset=utf-8' : 'application/json; charset=utf-8';
        const branch = isPatch ? 'data-patches' : 'data-hero-tech';
        // Списки — 5 минут: иначе новая версия сайта до часа получает старый список без новых полей. Ошибки не храним.
        const ttl = isPatch || ['patches.json', 'index.json', 'ratings.json', 'builds.json', 'wr-calc.mjs'].includes(file) ? 300 : 3600;
        // ?t= — номер отрезка времени: Cloudflare держал старую копию дольше срока, теперь новый отрезок = новый запрос.
        const r = await fetch(`https://raw.githubusercontent.com/erjankg/site/${branch}/${file}?t=${Math.floor(Date.now() / 1000 / ttl)}`, { cf: { cacheTtlByStatus: { '200-299': ttl, '300-599': 0 }, cacheEverything: true } });
        return new Response(r.body, { status: r.status, headers: { 'Content-Type': type, 'Cache-Control': r.ok ? `public, max-age=${Math.min(ttl, 900)}` : 'no-store' } });
      }
      // Свои иконки: имя файла = адрес картинки у Tencent/Riot, содержимое не меняется — браузер хранит неделю
      if (/^\/ic\/[\w.-]+\.webp$/.test(p)) {
        const r = await env.ASSETS.fetch(request);
        if (r.status === 200 && !(r.headers.get('Content-Type') || '').includes('image')) return new Response('Not found', { status: 404 });
        const h = new Headers(r.headers);
        h.set('Cache-Control', 'public, max-age=604800');
        return new Response(r.body, { status: r.status, headers: h });
      }
      // Арты чемпионов: берём у Riot (Data Dragon) один раз, дальше отдаём со своего домена; браузер хранит неделю
      const splash = p.match(/^\/splash\/(\w+_\d+)\.jpg$/);
      if (splash) {
        const r = await fetch(`https://ddragon.leagueoflegends.com/cdn/img/champion/splash/${splash[1]}.jpg`, { cf: { cacheTtlByStatus: { '200-299': 2592000, '300-599': 0 }, cacheEverything: true } });
        if (!r.ok || !(r.headers.get('Content-Type') || '').includes('image')) return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } });
        return new Response(r.body, { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=604800' } });
      }
      // Видео (фоны /bg, рендеры /renders): отдаём кусками (Range → 206) — без этого Safari не зацикливает видео.
      if (/^\/(bg|renders)\/[\w-]+\.mp4$/.test(p)) {
        const r = await env.ASSETS.fetch(new Request(url.toString()));
        if (!r.ok) return r;
        const buf = await r.arrayBuffer(), size = buf.byteLength;
        const h = { 'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'Cache-Control': 'public, max-age=604800' };
        const m = (request.headers.get('Range') || '').match(/^bytes=(\d*)-(\d*)$/);
        if (!m || (m[1] === '' && m[2] === '')) return new Response(buf, { headers: { ...h, 'Content-Length': String(size) } });
        let start = m[1] === '' ? size - Number(m[2]) : Number(m[1]);
        let end = m[1] !== '' && m[2] !== '' ? Math.min(Number(m[2]), size - 1) : size - 1;
        if (start < 0) start = 0;
        if (start >= size || start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
        return new Response(buf.slice(start, end + 1), { status: 206, headers: { ...h, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': String(end - start + 1) } });
      }
      if (p === '/robots.txt') return new Response(ROBOTS, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      if (p === '/sitemap.xml') return new Response(await sitemap(), { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
      // /en → /en/, /ru/champions/fiora → …/fiora/
      if (/^\/(en|ru|es|tr|pt)(\/.*)?$/.test(p) && !p.endsWith('/')) return redirect(url, p + '/');
      const page = await render(p);
      if (page) return html(page);
      const lang = p.match(/^\/(en|ru|es|tr|pt)\//)?.[1];
      if (lang) return html(await render(`/${lang}/`), 404); // нет такой страницы — честный 404 с главной внутри
      const old = await oldUrl(url);
      if (old) return old;
    } catch (e) {
      console.error(p, e?.message || e);
    }
    return env.ASSETS.fetch(request); // всё остальное — сам сайт (неизвестный адрес → главная SPA)
  },
};
