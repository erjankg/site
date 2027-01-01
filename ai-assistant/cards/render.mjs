// Карточки «что собирать» для Telegram-бота: один JPEG на чемпиона и линию + index.json.
//   node ai-assistant/cards/render.mjs ПАПКА [--only 10039,10038]
// Рисует обычный Chrome (на GitHub он уже установлен), данные — ветка data-hero-tech. Публикует ai-kb.yml → ветка data-ai-cards.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const OUT = process.argv[2];
if (!OUT) { console.error('куда складывать? node cards/render.mjs ПАПКА'); process.exit(2); }
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1].split(',') : null;
const RAW = 'https://raw.githubusercontent.com/erjankg/site';
const TABS = 4;
const ROLE = { Baron: 'Барон', Jungle: 'Лес', Mid: 'Мид', Dragon: 'Дракон', Support: 'Поддержка' };
mkdirSync(OUT, { recursive: true });

async function json(url) {
  for (let i = 0; ; i++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(30000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.json();
    } catch (e) {
      if (i === 2) throw new Error(`${url}: ${e.message}`);
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
}

// ── данные ──────────────────────────────────────────────────────────────────
const map = await json(`${RAW}/data-hero-tech/tencent-map.json`);
const index = await json(`${RAW}/data-hero-tech/index.json`);
// имя в словаре Tencent не по-русски → берём из слепка патча, у чемпиона ещё и официальное из клиента Riot
const isRu = (x) => /[а-яё]/i.test(x || '');
const { current } = await json(`${RAW}/data-patches/patches.json`);
for (const [kind, file] of [['heroes', 'champions'], ['items', 'items']]) {
  const snap = await json(`${RAW}/data-patches/patches/${current}/${file}.json`);
  for (const [id, x] of Object.entries(map[kind])) if (!isRu(x.ru) && isRu(snap[id]?.names?.ru)) x.ru = snap[id].names.ru;
}
// Иконки — своя копия с нашего сайта (ветка new-site, app/public/ic): сервер Tencent game.gtimg.cn с 30.12.2026 часто не отвечает
// машинам GitHub. Формула имени — как в app/scripts/fetch-icons.mjs. Копии ещё нет (новый предмет) — пробуем исходный адрес;
// молчит — значка нет, карточку с ним не рисуем.
const own = new Set(Object.entries(await json(`${RAW}/new-site/app/src/data/generated/local-icons.json`)).flatMap(([dir, list]) => list.map((f) => `${dir}-${f}`)));
const ownName = (url) => url.replace(/[?#].*$/, '').split('/').slice(-2).join('-').replace(/\.(png|jpe?g|webp)$/i, '').replace(/[^\w.-]/g, '_');
const alive = (url) => fetch(url, { signal: AbortSignal.timeout(10000) }).then(async (r) => r.ok && (await r.arrayBuffer()).byteLength > 0).catch(() => false);
await Promise.all(['items', 'runes'].flatMap((kind) => Object.values(map[kind])).filter((x) => x.icon).map(async (x) => {
  x.icon = own.has(ownName(x.icon)) ? `${RAW}/new-site/app/public/ic/${ownName(x.icon)}.webp` : (await alive(x.icon)) ? x.icon : null;
}));
const [ver] = await json('https://ddragon.leagueoflegends.com/api/versions.json');
const ddRu = (await json(`https://ddragon.leagueoflegends.com/cdn/${ver}/data/ru_RU/champion.json`)).data;
const dd = new Map(Object.keys(ddRu).map((k) => [k.toLowerCase(), k]));
for (const h of Object.values(map.heroes)) if (!isRu(h.ru)) h.ru = ddRu[dd.get(h.en.toLowerCase())]?.name || h.en;
// чемпион, которого нет в ПК-версии (Норра): портрет с нашего сайта
const artOf = (en) => (dd.has(en.toLowerCase()) ? `https://ddragon.leagueoflegends.com/cdn/img/champion/splash/${dd.get(en.toLowerCase())}_0.jpg` : `${RAW}/new-site/app/public/champions/${en}.png`);

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const pct = (x) => `${x.toFixed(1).replace('.', ',')}%`;
const day = (d) => String(d).split('-').reverse().join('.');
const img = (kind, id, px) => `<img src="${esc(map[kind][id].icon)}" class="${kind}" style="width:${px}px;height:${px}px">`;
const wr = (x, big) => `<div class="wr${big ? ' big' : ''}"><b class="${x.wr >= 50 ? 'good' : 'bad'}">${pct(x.wr)}</b><span>${x.pr < 1 ? 'побед · мало игр' : 'побед'}</span></div>`;
const known = (kind, ids) => ids?.length && ids.every((id) => map[kind][id]?.icon);

const CSS = `*{box-sizing:border-box;margin:0}body{width:1080px;background:#0f1013;color:#edeff2;font:500 28px Onest;position:relative}
.art{position:absolute;inset:0 0 auto;height:620px;background-size:cover;background-position:60% 20%}
.art:after{content:"";position:absolute;inset:0;background:linear-gradient(#0f101300 25%,#0f1013 100%)}
.in{position:relative;padding:330px 48px 24px;display:flex;flex-direction:column;gap:24px}
h1{font:800 92px/1 Manrope}h1.long{font-size:68px}.head{display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:8px}.sub{color:#a6acb5;font-size:30px;margin-top:12px}
.box{background:#16181cee;border:1px solid #262a30;border-radius:24px;padding:28px 32px}.t{color:#a6acb5;font-size:26px;margin-bottom:20px}
.row{display:flex;justify-content:space-between;align-items:center}.ics{display:flex;gap:20px;align-items:flex-start}.mid{align-items:center}
.it{width:184px;display:flex;flex-direction:column;align-items:center;gap:12px;text-align:center;font-size:24px;line-height:1.2}img{border-radius:16px}img.runes{border-radius:50%}
.wr{text-align:right;white-space:nowrap}.wr b{display:block;font:800 44px/1 Manrope}.wr span{color:#8a919b;font-size:24px}.big b{font-size:76px}.good{color:#4cc38a}.bad{color:#f07a73}
.foot{display:flex;justify-content:space-between;color:#8a919b;font-size:24px;margin-top:8px}`;

// портрет маленький (239 px): на всю ширину размылся бы — ставим справа, края растворяем
const SMALL_ART = ';background-size:auto 460px;background-position:88% 0;background-repeat:no-repeat;-webkit-mask-image:radial-gradient(circle at 71% 34%,#000 22%,transparent 44%)';

function html(hero, role, k, dates) {
  const { core, runes } = k.recommended;
  const name = map.heroes[hero.heroId].ru || hero.nameEN;
  const pop = [...(k.core || [])].filter((c) => known('items', c.items)).sort((a, b) => b.pr - a.pr)[0];
  const samePop = !pop || pop.items.join() === core.items.join();
  return `<!doctype html><meta charset=utf-8><link href="https://fonts.googleapis.com/css2?family=Onest:wght@400;500;600&family=Manrope:wght@800&display=block" rel=stylesheet><style>${CSS}</style>
<div class=art style="background-image:url('${artOf(hero.nameEN)}')${dd.has(hero.nameEN.toLowerCase()) ? '' : SMALL_ART}"></div><div class=in>
<div class=head><div><h1${name.length > 11 ? ' class=long' : ''}>${esc(name)}</h1><div class=sub>${ROLE[role]} · что собирать</div></div>${k.wr == null ? '' : `<div class="wr big"><b class="${k.wr >= 50 ? 'good' : 'bad'}">${pct(k.wr)}</b><span>побед у чемпиона</span></div>`}</div>
<div class=box><div class=t>Самая выигрышная сборка</div><div class=row><div class=ics>${core.items.map((i) => `<div class=it>${img('items', i, 128)}<span>${esc(map.items[i].ru || map.items[i].en)}</span></div>`).join('')}</div>${wr(core, true)}</div></div>
${samePop ? '' : `<div class=box><div class=t>Чаще всего собирают</div><div class=row><div class=ics>${pop.items.map((i) => img('items', i, 88)).join('')}</div>${wr(pop)}</div></div>`}
${known('runes', runes?.runes) ? `<div class=box><div class=t>Руны</div><div class=row><div class="ics mid">${runes.runes.map((i, n) => img('runes', i, n ? 76 : 104)).join('')}</div>${wr(runes)}</div></div>` : ''}
<div class=foot><span>pro-wildrift.com</span><span>Алмаз+ · данные Tencent за ${day(dates.core)}</span></div></div>`;
}

const jobs = [];
const heroes = index.champions.filter((h) => !only || only.includes(h.heroId));
for (let i = 0; i < heroes.length; i += 16) {
  await Promise.all(heroes.slice(i, i + 16).map(async (h) => {
    const f = await json(`${RAW}/data-hero-tech/${h.file}`);
    for (const r of f.roles || []) {
      const k = r.ranks?.diamond_plus;
      if (!ROLE[r.role] || !known('items', k?.recommended?.core?.items)) continue;
      jobs.push({ id: h.heroId, role: r.role, file: `${h.heroId}_${r.role}.jpg`, html: html(h, r.role, k, f.sources) });
    }
  }));
}
console.log(`карточек к отрисовке: ${jobs.length}`);

// ── Chrome по протоколу DevTools ────────────────────────────────────────────
const chrome = [process.env.CHROME, '/usr/bin/google-chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find((p) => p && existsSync(p));
if (!chrome) throw new Error('Chrome не найден (переменная CHROME)');
const proc = spawn(chrome, ['--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars', '--remote-debugging-port=0', `--user-data-dir=${mkdtempSync(join(tmpdir(), 'cards-'))}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const wsUrl = await new Promise((ok, no) => {
  let s = ''; proc.stderr.on('data', (d) => { s += d; const m = s.match(/ws:\/\/\S+/); if (m) ok(m[0]); });
  proc.on('exit', () => no(new Error('Chrome не запустился: ' + s.slice(-300)))); setTimeout(() => no(new Error('Chrome молчит 30 с')), 30000).unref();
});
const ws = new WebSocket(wsUrl);
await new Promise((ok) => { ws.onopen = ok; });
let seq = 0; const waiting = new Map();
ws.onmessage = (e) => { const m = JSON.parse(e.data); const w = waiting.get(m.id); if (w) { waiting.delete(m.id); m.error ? w.no(new Error(m.error.message)) : w.ok(m.result); } };
const cdp = (method, params = {}, sessionId) => new Promise((ok, no) => { const id = ++seq; waiting.set(id, { ok, no }); ws.send(JSON.stringify({ id, method, params, sessionId })); });

// ждём шрифты и картинки; вернёт высоту или имя того, что не загрузилось. Ждём не дольше 20 с: один зависший адрес не должен вешать всё.
// Не decode(): в скрытой вкладке Chrome его не выполняет никогда — на этом отрисовка 29.12.2026 и 01.01.2027 висела до отбоя через 20 минут.
const READY = `(async()=>{const wait=p=>Promise.race([p,new Promise((_,no)=>setTimeout(no,20000))]);await Promise.all([...document.querySelectorAll('link')].map(l=>l.sheet?0:wait(new Promise(r=>{l.onload=l.onerror=r})).catch(()=>{})));await wait(Promise.all(['500 28px Onest','800 92px Manrope'].map(f=>document.fonts.load(f,'Зед5%')))).catch(()=>{});
const u=document.querySelector('.art').style.backgroundImage.slice(5,-2);const a=new Image();a.src=u;const bad=[];await Promise.all([a,...document.images].map(i=>wait(new Promise((ok,no)=>{const t=()=>i.naturalWidth?ok():no();if(i.complete)t();else{i.onload=ok;i.onerror=no}})).catch(()=>bad.push(i.src))));
if(!document.fonts.check('800 92px Manrope','Зед'))bad.push('шрифт');return bad.length?bad.join(' '):document.querySelector('.in').offsetHeight})()`;
const done = {}; const failed = [];
async function tab() {
  const { targetId } = await cdp('Target.createTarget', { url: 'about:blank', newWindow: true }); // своё окно = страница видима, снимок не ждёт очереди
  const { sessionId } = await cdp('Target.attachToTarget', { targetId, flatten: true });
  const { frameTree } = await cdp('Page.getFrameTree', {}, sessionId);
  for (let j = jobs.shift(); j; j = jobs.shift()) {
    try {
      let h;
      for (let t = 0; t < 3 && typeof h !== 'number'; t++) {
        await cdp('Page.setDocumentContent', { frameId: frameTree.frame.id, html: j.html }, sessionId);
        h = (await cdp('Runtime.evaluate', { expression: READY, awaitPromise: true, returnByValue: true }, sessionId)).result.value;
      }
      if (typeof h !== 'number') throw new Error(`не загрузилось: ${h}`);
      await cdp('Emulation.setDeviceMetricsOverride', { width: 1080, height: h, deviceScaleFactor: 1, mobile: false }, sessionId);
      const { data } = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: 82 }, sessionId);
      writeFileSync(join(OUT, j.file), Buffer.from(data, 'base64'));
      (done[j.id] ||= []).push(j.role);
    } catch (e) { failed.push(`${j.file}: ${e.message}`); }
  }
}
await Promise.all(Array.from({ length: TABS }, tab));
await cdp('Browser.close').catch(() => {});
writeFileSync(join(OUT, 'index.json'), JSON.stringify({ date: index.sourceDates.core, cards: done, art: Object.fromEntries(index.champions.map((h) => [h.heroId, artOf(h.nameEN)])) }));
const n = Object.values(done).flat().length;
console.log(`готово: ${n}, не вышло: ${failed.length}`); failed.slice(0, 10).forEach((f) => console.log('  ' + f));
process.exit(n && failed.length <= n * 0.05 ? 0 : 1);
