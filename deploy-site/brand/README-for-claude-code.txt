Передаю от Claude Design. Файлы уже лежат в этой ветке (assets-videos-icon) по нужным путям.

1) Новые живые фоны — app/public/bg/rec5…rec12: ОРИГИНАЛЫ Эржана без пересжатия (HEVC, 2400×1080) + .jpg заставки.
   Добавь их в app/src/data/bgVideos.ts (названия пока условные, Эржан поправит):
   { id: "rec5",  label: "Таверна", src: "bg/rec5.mp4",  poster: "bg/rec5.jpg" },
   { id: "rec6",  label: "Зелёный жнец",          src: "bg/rec6.mp4",  poster: "bg/rec6.jpg" },
   { id: "rec7",  label: "Тёмно-синий",           src: "bg/rec7.mp4",  poster: "bg/rec7.jpg" },
   { id: "rec8",  label: "Кислотно-зелёный",      src: "bg/rec8.mp4",  poster: "bg/rec8.jpg" },
   { id: "rec9",  label: "Багровая магия",        src: "bg/rec9.mp4",  poster: "bg/rec9.jpg" },
   { id: "rec10", label: "Огненный",              src: "bg/rec10.mp4", poster: "bg/rec10.jpg" },
   { id: "rec11", label: "Золотые нити",          src: "bg/rec11.mp4", poster: "bg/rec11.jpg" },
   { id: "rec12", label: "Призрачный",            src: "bg/rec12.mp4", poster: "bg/rec12.jpg" },
   Проверь, что петли бесшовные (исходники записаны с экрана, могут быть не идеальны).

2) Новая иконка сайта (утверждена Эржаном: «P + WR» зелёным) — deploy-site/brand/
   icon.svg (скругление 112/512), icon-full.svg (без скругления — для apple-touch-icon, чтобы не было чёрных углов), icon-512.png.
   Буквы WR нарисованы линиями, шрифты не нужны. Запусти node deploy-site/brand/make.mjs.
   theme-color: #0b0d10

ВАЖНО: Эржан просит видео БЕЗ сжатия. Учти два момента и реши вместе с ним:
- HEVC не играет в Chrome/Firefox на многих ПК — нужен запасной вариант H.264 (<source> вторым) или перекодировка без потери качества.
- rec5.mp4 весит 11 МБ — больше правила «до 8 МБ».
