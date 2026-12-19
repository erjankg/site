// Анимированные фоны — записи главного экрана Wild Rift (1920×864, 60 кадров/с, 1,5–4 МБ), бесшовные петли H.264.
// Файлы лежат в public/bg/ (на сайте — /bg/…). poster — первый кадр, виден, пока видео грузится.
export type BgVideo = { id: string; label: string; src: string; poster: string };
export const BG_VIDEOS: BgVideo[] = [
  { id: "rec4", label: "Треш «Полдень»", src: "bg/rec4.mp4", poster: "bg/rec4.jpg" },
  { id: "rec2", label: "Треш (зелёный)", src: "bg/rec2.mp4", poster: "bg/rec2.jpg" },
  { id: "rec3", label: "Багровый", src: "bg/rec3.mp4", poster: "bg/rec3.jpg" },
  { id: "rec1", label: "Изумрудный", src: "bg/rec1.mp4", poster: "bg/rec1.jpg" },
];
