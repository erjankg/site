// Выкладка нового сайта на pro-wildrift.com.
//   node deploy-site/deploy.mjs            — собрать свежую origin/new-site и выложить
//   node deploy-site/deploy.mjs --dry      — только собрать в deploy-site/dist, не выкладывать
// Что делает: берёт последнюю версию ветки new-site (код Claude Design) во временную папку,
// собирает app/ с адресом ящика данных, выключает служебную дизайн-полосу для посетителей,
// кладёт выключатель старого service worker и выкладывает на Cloudflare (wrangler deploy).
// Откат на старый сайт: см. deploy-site/README.md.
import { execSync } from 'node:child_process';
import { cpSync, rmSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '..');
const WORK = resolve(REPO, '..', '_site-build');           // временная копия ветки (вне репо)
const NPM_CACHE = resolve(REPO, '..', '_npm-cache');        // кэш npm на диске D (на C нет места)
const DIST = resolve(HERE, 'dist');
const DATA_BASE = '/data/'; // через свой домен (worker.js), не jsDelivr
const DRY = process.argv.includes('--dry');

const run = (cmd, cwd = REPO, env = {}) => execSync(cmd, { cwd, stdio: 'inherit', env: { ...process.env, ...env } });
const rmWork = () => {
  try { run(`git worktree remove --force "${WORK}"`); } catch {}
  if (existsSync(WORK)) rmSync(WORK, { recursive: true, force: true });
  run('git worktree prune');
};

run('git fetch -q origin new-site');
const sha = execSync('git rev-parse --short origin/new-site', { cwd: REPO }).toString().trim();
console.log(`→ new-site @ ${sha}`);
rmWork();
run(`git worktree add -q --detach "${WORK}" origin/new-site`);
try {
  const app = resolve(WORK, 'app');
  run(`npm ci --no-audit --no-fund --cache "${NPM_CACHE}"`, app);
  run('node scripts/gen-catalog.mjs', app); // предметы/руны/описания — из свежих данных на момент выкладки
  run('node scripts/fetch-icons.mjs', app, { SHARP_FROM: REPO }); // свои копии иконок: докачать новые из патча
  run('npx vite build', app, { VITE_DATA_BASE: DATA_BASE, VITE_OWN_SPLASH: '1' });

  rmSync(DIST, { recursive: true, force: true });
  cpSync(resolve(app, 'dist'), DIST, { recursive: true });
  cpSync(resolve(HERE, 'sw.js'), resolve(DIST, 'sw.js'));
  // Иконка сайта (вкладка, Google, телефон) и картинка превью — deploy-site/brand (пересоздать: node deploy-site/brand/make.mjs)
  for (const f of ['favicon.ico', 'icon.svg', 'icon-32.png', 'icon-48.png', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'og.jpg']) cpSync(resolve(HERE, 'brand', f), resolve(DIST, f));
  writeFileSync(resolve(DIST, 'site.webmanifest'), JSON.stringify({ name: 'PRO-WILDRIFT', short_name: 'PRO-WILDRIFT', start_url: '/', display: 'standalone', background_color: '#0B0D10', theme_color: '#0F1013', icons: [192, 512].map((n) => ({ src: `/icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })) }));

  // Для посетителей: дизайн-полоса и значки Claude выключены (свой выбор в браузере сохраняется;
  // Эржану полоса доступна по адресу с ?lab в конце, например https://pro-wildrift.com/#winrate?lab).
  const html = resolve(DIST, 'index.html');
  let h = readFileSync(html, 'utf8');
  const boot = `<script>try{[["wr-lab3","0"],["wr-lab-mine","hide"]].forEach(function(p){if(localStorage.getItem(p[0])===null)localStorage.setItem(p[0],p[1])})}catch(e){}</script>`;
  // метка владения сайтом для Google Search Console (ресурс https://pro-wildrift.com/ подтверждён ею со старого сайта)
  const verify = '<meta name="google-site-verification" content="TIUrZqRHsoStR6ASx-k6uKFFQsrSIJu7qYFuuSZ1z-g" />';
  h = h.replace('<head>', `<head>\n    ${verify}\n    ${boot}`);
  h = h.replace(/<title>[^<]*<\/title>/, '<title>PRO-WILDRIFT — винрейты, матчапы и сборки Wild Rift</title>\n    <meta name="description" content="Винрейт, пик и бан чемпионов Wild Rift по линиям и рангам, матчапы, дуэты и рекомендуемые сборки — официальная статистика Tencent, обновляется каждый день." />\n    <link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/icon-180.png"><link rel="manifest" href="/site.webmanifest">\n    <meta property="og:type" content="website" /><meta property="og:site_name" content="PRO-WILDRIFT" /><meta property="og:title" content="PRO-WILDRIFT — винрейты, матчапы и сборки Wild Rift" /><meta property="og:description" content="Винрейт, тир-лист, матчапы и сборки чемпионов Wild Rift — обновляется каждый день." /><meta property="og:url" content="https://pro-wildrift.com/" /><meta property="og:image" content="https://pro-wildrift.com/og.jpg" /><meta property="og:image:width" content="1200" /><meta property="og:image:height" content="630" /><meta name="twitter:card" content="summary_large_image" /><meta name="twitter:image" content="https://pro-wildrift.com/og.jpg" />\n    <script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"Organization","name":"PRO-WILDRIFT","url":"https://pro-wildrift.com/","logo":"https://pro-wildrift.com/icon-512.png"},{"@type":"WebSite","name":"PRO-WILDRIFT","url":"https://pro-wildrift.com/"}]}</script>');
  writeFileSync(html, h);
  writeFileSync(resolve(DIST, 'version.txt'), `new-site ${sha} · ${new Date().toISOString()}\n`);
  console.log(`✓ Собрано: ${DIST}`);
} finally {
  rmWork();
}

if (!DRY) run('npx wrangler deploy', HERE);
