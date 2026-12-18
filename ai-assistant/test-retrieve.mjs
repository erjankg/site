// Проверка поиска по базе БЕЗ ключа ИИ: что найдёт и сколько отдаст.
// Запуск: node ai-assistant/test-retrieve.mjs [--full "вопрос"]
import { retrieve } from './src/retrieve.js';

const full = process.argv[2] === '--full';
const qs = full ? [process.argv.slice(3).join(' ')] : [
  'как играть Ари против Зеда?', 'кто контрит Ясуо на миде', 'что собирать на Джинкс',
  'что даёт кровопийца', 'какой лесник сейчас сильнейший в мастере', 'Мастер Йи против Аурелион Сола',
  'с кем лучше играть Ли Сину', 'привет, как дела', 'how to play Lee Sin jungle',
];
for (const q of qs) {
  const r = await retrieve(q);
  console.log(`\n«${q}»\n  найдено: ${JSON.stringify(r.matched)} · контекст ${(JSON.stringify(r.context).length / 1024).toFixed(1)} КБ · ${r.found ? 'ОК' : 'ничего'}`);
  if (full) console.log(JSON.stringify(r.context, null, 1));
}
