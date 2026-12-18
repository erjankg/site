# Выкладка нового сайта на pro-wildrift.com

Новый сайт (код Claude Design, ветка `new-site`, папка `app/`) раздаётся Cloudflare Worker
`pro-wildrift-site` — только статичные файлы, бесплатно. Данные сайт берёт живьём из ящика
`data-hero-tech` (jsDelivr), ИИ-помощник — https://ai.pro-wildrift.com.

## Выложить свежую версию
```
node deploy-site/deploy.mjs          # собрать origin/new-site и выложить
node deploy-site/deploy.mjs --dry    # только собрать в deploy-site/dist
```
Скрипт: берёт последнюю `origin/new-site` во временную папку `../_site-build`, собирает с адресом
ящика данных, для посетителей выключает дизайн-полосу и значки Claude (Эржан видит полосу по адресу
с `?lab` в конце: `https://pro-wildrift.com/#winrate?lab`), ставит заголовок/описание страницы,
кладёт `sw.js`-выключатель старого service worker и делает `wrangler deploy`.
Какая версия на сайте: `https://pro-wildrift.com/version.txt`.

## Как было до переезда (2026-12-18)
`pro-wildrift.com` — 4 записи A → 185.199.108.153, .109.153, .110.153, .111.153 (GitHub Pages, серое облако);
`www` — CNAME → erjankg.github.io. Старый сайт = ветка `main` (корень репо) на GitHub Pages, она
продолжает собираться — её не трогали.

## Откат на старый сайт
1. Cloudflare → Workers & Pages → `pro-wildrift-site` → Settings → Domains & Routes → удалить
   `pro-wildrift.com` и `www.pro-wildrift.com`.
2. Cloudflare → pro-wildrift.com → DNS → вернуть записи из раздела выше (A ×4 и CNAME www).
Старый сайт снова отвечает через несколько минут.
