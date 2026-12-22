// Чтение данных из репозитория GitHub по секретному ключу (репозиторий станет закрытым).
// Ключ GH_TOKEN хранится в Cloudflare (npx wrangler secret put GH_TOKEN), в коде его нет.
// Без ключа работает, пока репозиторий открыт. Ответы кладём в кэш Cloudflare сами (Cache API)
// под адресом без ключа: запросы с заголовком Authorization Cloudflare сам не кэширует.
const REPO = 'https://raw.githubusercontent.com/erjankg/site/';
const KEY_HOST = 'https://pro-wildrift.com/__gh/';
let TOKEN = '';

export const setToken = (t) => {
  TOKEN = t || '';
};

/** Файл ветки (data-hero-tech, data-patches…). ttl — секунды в кэше. Ошибки не кэшируются. */
export async function ghRaw(branch, file, ttl, ctx) {
  const key = new Request(KEY_HOST + branch + '/' + file);
  const cache = caches.default;
  const hit = await cache.match(key);
  if (hit) return hit;
  const r = await fetch(REPO + branch + '/' + file, { headers: TOKEN ? { Authorization: 'token ' + TOKEN } : {} });
  if (!r.ok) return new Response(null, { status: r.status === 404 ? 404 : 502 });
  const res = new Response(r.body, { headers: { 'Cache-Control': 's-maxage=' + ttl } });
  const put = cache.put(key, res.clone());
  if (ctx) ctx.waitUntil(put);
  else await put;
  return res;
}
