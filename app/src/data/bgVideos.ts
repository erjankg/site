// Фон сайта — один у всех: живой Гекарим (запись Эржана из Wild Rift, бесшовная петля). Выбора фона нет.
// Под каждый экран — своя версия; телефонная и планшетная увеличены ИИ (Real-ESRGAN) — чётче, чем растягивать:
//   src    — ПК и всё горизонтальное (оригинал 2400×1080, 60 кадров/с);
//   phone  — телефон вертикально (1080×2160);
//   tablet — планшет вертикально (1620×2160).
// Файлы лежат в public/bg/ (на сайте — /bg/…). poster — первый кадр, виден, пока видео грузится или если оно не играет.
// Браузеры держат /bg/* в кэше неделю — заменённому файлу давать НОВОЕ имя.
type BgFile = { src: string; poster: string };
export const BG_VIDEO: BgFile & { phone: BgFile; tablet: BgFile } = {
  src: "bg/rec6-hq.mp4",
  poster: "bg/rec6-hq.jpg",
  phone: { src: "bg/rec6-phone.mp4", poster: "bg/rec6-phone.jpg" },
  tablet: { src: "bg/rec6-tablet.mp4", poster: "bg/rec6-tablet.jpg" },
};
