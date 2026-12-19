// Файлы из веток-ящиков репозитория. Основной адрес — raw.githubusercontent (отстаёт на минуты),
// jsDelivr держит старое до 12 часов, поэтому он только запасной: если GitHub не ответил.
const RAW = 'https://raw.githubusercontent.com/erjankg/site';
const SPARE = 'https://cdn.jsdelivr.net/gh/erjankg/site';
const CACHE = { cf: { cacheEverything: true, cacheTtlByStatus: { '200-299': 3600, '300-499': 60, '500-599': 0 } } };

export async function branchJson(branch, path) {
  let err;
  for (const url of [`${RAW}/${branch}/${path}`, `${SPARE}@${branch}/${path}`]) {
    try {
      const res = await fetch(url, CACHE);
      if (res.ok) return await res.json();
      err = `HTTP ${res.status}`;
    } catch (e) { err = e.message; }
    console.warn(`${url}: ${err}`);
  }
  throw new Error(`${branch}/${path}: ${err}`);
}
