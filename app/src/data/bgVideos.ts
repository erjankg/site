// Анимированные фоны — записи Эржана из Wild Rift (2400×1080, 60 кадров/с, H.264 высокого качества, 4–12 МБ), бесшовные петли
// (последняя секунда плавно перетекает в первую).
// Файлы лежат в public/bg/ (на сайте — /bg/…). poster — первый кадр, виден, пока видео грузится.
export type BgVideo = { id: string; label: string; src: string; poster: string };
const v = (id: string, label: string): BgVideo => ({ id, label, src: `bg/${id}.mp4`, poster: `bg/${id}.jpg` });
export const BG_VIDEOS: BgVideo[] = [
  v("rec2", "Треш (зелёный)"),
  v("rec4", "Треш «Полдень»"),
  v("rec3", "Багровый"),
  v("rec1", "Изумрудный"),
  v("rec5", "Таверна"),
  v("rec6", "Зелёный жнец"),
  v("rec7", "Тёмно-синий"),
  v("rec8", "Кислотно-зелёный"),
  v("rec9", "Багровая магия"),
  v("rec10", "Огненный"),
  v("rec11", "Золотые нити"),
  v("rec12", "Призрачный"),
];
