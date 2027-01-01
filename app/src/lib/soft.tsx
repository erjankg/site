import { Fragment, type ReactNode } from "react";

const VOWEL = /[аеёиоуыэюя]/i;
/** Места, где русское слово можно перенести: перед слогом «согласная + гласная», не ближе 4 букв к началу и 3 к концу. */
const syllables = (w: string) =>
  Array.from(w, (c, i) => (i > 3 && i < w.length - 2 && !VOWEL.test(c) && !/[ьъй]/i.test(c) && VOWEL.test(w[i + 1]) && VOWEL.test(w.slice(0, i)) ? "\u00AD" + c : c)).join("");

/** Название в узкой клетке. Длинное слово целиком уходит на свою строку, а если и там не помещается —
 *  переносится по слогам с чёрточкой («Скорострель-ная»). Не все телефоны знают русские слоги, поэтому отмечаем их сами. */
export const soft = (name: string): ReactNode =>
  name.split(" ").map((w, i) => (
    <Fragment key={i}>
      {i > 0 && " "}
      {/[а-яё]{10,}/i.test(w) ? <span className="inline-block max-w-full">{w.replace(/[а-яё]{10,}/gi, syllables)}</span> : w}
    </Fragment>
  ));
