// Search-key normalizer (strips diacritics, ё->е, й->и, keeps [a-zа-я0-9]). min: ca
export const normalizeSearch = (s: string): string =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/й/g, "и")
    .replace(/[^a-zа-я0-9]/g, "");
