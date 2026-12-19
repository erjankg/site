// Анимированные фоны — записи Эржана из Wild Rift (2400×1080, 60 кадров/с, H.264 высокого качества, 4–12 МБ), бесшовные петли
// (последняя секунда плавно перетекает в первую).
// Файлы лежат в public/bg/ (на сайте — /bg/…). poster — первый кадр, виден, пока видео грузится.
// phone — отдельная версия для телефона в вертикальном положении: середина кадра, увеличенная ИИ (Real-ESRGAN) — чётче, чем растягивать.
export type BgVideo = { id: string; label: string; src: string; poster: string; phone?: { src: string; poster: string } };
// file — имя файла, если отличается от id (rec1–rec4 переименованы в *-hq, чтобы браузеры не держали старые мыльные копии из кэша)
const v = (id: string, label: string, file = id, phone = false): BgVideo => ({
  id, label, src: `bg/${file}.mp4`, poster: `bg/${file}.jpg`,
  ...(phone ? { phone: { src: `bg/${id}-phone.mp4`, poster: `bg/${id}-phone.jpg` } } : {}),
});
export const BG_VIDEOS: BgVideo[] = [
  v("rec2", "Треш (зелёный, по умолчанию)", "rec2-hq", true),
  v("rec4", "Треш «Полдень»", "rec4-hq"),
  v("rec3", "Багровый", "rec3-hq"),
  v("rec1", "Изумрудный", "rec1-hq"),
  v("rec5", "Таверна"),
  v("rec6", "Зелёный жнец"),
  v("rec7", "Тёмно-синий"),
  v("rec8", "Кислотно-зелёный"),
  v("rec9", "Багровая магия"),
  v("rec10", "Огненный"),
  v("rec11", "Золотые нити"),
  v("rec12", "Призрачный"),
];
