// Живые данные вкладок «Патч» и «Сравнение» (адрес — PATCH_BASE: на боевом /data/, в превью ветка @data-patches).
//  patches.json → notes[] (все 152 патча, от старых к новым) для перемотки; list[] — только патчи с полными характеристиками.
//  patches/<патч>/notes.json — изменения патча (грузим при выборе патча).
//  patches/<current>/mechanics.json — история карты (360 КБ, грузим только при открытии раздела).
//  patches/<to>/changes.json + champions.json/items.json двух патчей — сравнение в цифрах через wr-calc.mjs.
import { useEffect, useState } from "react";
import { loadPatchFile } from "./store";
import { getLang } from "@/i18n";

export interface PatchNoteRef {
  patch: string;
  date: string;
  url?: string;
  count?: number;
  counts?: Partial<Record<NoteKind, number>>;
}
export interface PatchesFile {
  current: string;
  list: { patch: string }[];
  notes: PatchNoteRef[];
}

export type NoteKind = "champion" | "item" | "rune" | "spell" | "map" | "ranked" | "other";
export type NoteMode = "aram" | "arena" | "bandle" | "urf" | "mode";
export type NoteTag =
  | "dragon" | "elder" | "baron" | "herald" | "scuttle" | "jungle"
  | "minions" | "turrets" | "gold" | "xp" | "respawn" | "spawn";

// В файле пустых полей нет — любое поле, кроме kind/name/line, может отсутствовать.
export interface NoteRow {
  kind: NoteKind;
  mode?: NoteMode;
  id?: string;
  name: string;
  nameRu?: string;
  part?: string;
  partRu?: string;
  label?: string;
  before?: string;
  after?: string;
  line: string;
  lineRu?: string;
  parent?: string;
  parentRu?: string;
  why?: number;
  tags?: NoteTag[];
  // только в mechanics.json:
  patch?: string;
  date?: string;
}
export interface NotesFile {
  patch: string;
  date: string;
  url?: string;
  urls?: string[] | number;
  count: number;
  why?: { en: string; ru?: string }[];
  rows: NoteRow[];
}
export interface MechanicsFile {
  patch: string;
  count: number;
  rows: NoteRow[];
}

// ── changes.json (сравнение двух слепков) ──
export type ChangeType = "buff" | "nerf" | "adjust" | "new" | "removed";
export interface OfficialLine {
  patch: string;
  date?: string;
  part?: string;
  partRu?: string;
  line: string;
  lineRu?: string;
  inCalc?: boolean;
}
export interface ChangeEntry {
  kind: string;
  id: string;
  names?: Partial<Record<"en" | "ru" | "es" | "tr" | "pt", string>>;
  nameEN?: string;
  type: ChangeType;
  changes: { field?: string; label: string; before?: string | number | null; after?: string | number | null; dir?: string }[];
  official?: OfficialLine[];
}
export interface ChangesFile {
  from: string;
  to: string;
  entries: ChangeEntry[];
}

// ── слепки ──
export interface SnapItem {
  id: string;
  names?: Partial<Record<string, string>>;
  nameCN?: string;
  price?: number;
  category?: string;
  tier?: string;
  stats?: Record<string, number>;
  icon?: string;
}
export interface SnapChampion {
  id: string;
  nameEN: string;
  names?: Partial<Record<string, string>>;
  avatar?: string;
  [k: string]: unknown;
}
type Dict<T> = Record<string, T>;
const unwrap = <T,>(f: unknown, key: string): Dict<T> =>
  ((f as Record<string, unknown>)?.[key] as Dict<T>) ?? (f as Dict<T>);

export const loadPatches = () => loadPatchFile<PatchesFile>("patches.json");
export const loadNotes = (patch: string) => loadPatchFile<NotesFile>(`patches/${patch}/notes.json`);
export const loadMechanics = (current: string) => loadPatchFile<MechanicsFile>(`patches/${current}/mechanics.json`);
export const loadChanges = (patch: string) => loadPatchFile<ChangesFile>(`patches/${patch}/changes.json`);
export const loadSnapChampions = (patch: string) =>
  loadPatchFile<unknown>(`patches/${patch}/champions.json`).then((f) => unwrap<SnapChampion>(f, "champions"));
export const loadSnapItems = (patch: string) =>
  loadPatchFile<unknown>(`patches/${patch}/items.json`).then((f) => unwrap<SnapItem>(f, "items"));

export interface SnapRune {
  id: string;
  names?: Partial<Record<string, string>>;
  nameCN?: string;
  selectable?: boolean;
  icon?: string;
}
export const loadSnapRunes = (patch: string) =>
  loadPatchFile<unknown>(`patches/${patch}/runes.json`).then((f) => unwrap<SnapRune>(f, "runes"));

// ── history.json: цифры всех патчей с 7.0 (data-pipeline/build-history.mjs) ──
type HistoryKind = "champion" | "item" | "rune";
export interface HistoryFile {
  from: string;
  to: string;
  patches: { patch: string; date?: string }[]; // от нового к старому
  undo: Record<HistoryKind, Record<string, { p: string; k: string; v: unknown; approx?: boolean }[]>>;
  text: Record<HistoryKind, Record<string, { p: string; part?: string; partRu?: string | null; line: string; lineRu?: string | null; inCalc: boolean }[]>>;
  born: { item: Record<string, string> };
  varLabels: Record<string, string>;
}
export const loadHistory = (current: string) => loadPatchFile<HistoryFile>(`patches/${current}/history.json`);

// Простой хук над промисом (повторно не грузит: файлы кэшируются в loadPatchFile).
export interface Loaded<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}
const seen = new Map<string, unknown>(); // уже показанное: вернулся «Назад» — без «Загружаю…»
export function useLoad<T>(key: string | null, load: () => Promise<T>): Loaded<T> {
  const have = key ? (seen.get(key) as T | undefined) : undefined;
  const [st, setSt] = useState<Loaded<T>>({ data: have ?? null, loading: !!key && !have, error: null });
  const [again, setAgain] = useState(0);
  useEffect(() => {
    if (!key) {
      setSt({ data: null, loading: false, error: null });
      return;
    }
    const v = seen.get(key) as T | undefined;
    if (v) return setSt((s) => (s.data === v && !s.loading ? s : { data: v, loading: false, error: null }));
    let alive = true;
    const online = () => setAgain((n) => n + 1); // связь вернулась — пробуем ещё раз
    setSt((s) => ({ data: s.data, loading: true, error: null }));
    load().then(
      (data) => {
        seen.set(key, data);
        if (alive) setSt({ data, loading: false, error: null });
      },
      (e) => {
        if (!alive) return;
        setSt({ data: null, loading: false, error: String(e?.message ?? e) });
        window.addEventListener("online", online, { once: true });
      },
    );
    return () => {
      alive = false;
      window.removeEventListener("online", online);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, again]);
  return st;
}

// ── подписи ──
export const KIND_LABEL: Record<NoteKind, string> = {
  champion: "Чемпионы",
  item: "Предметы",
  rune: "Руны",
  spell: "Заклинания",
  map: "Карта",
  ranked: "Рейтинговые игры",
  other: "Прочее",
};
export const KIND_ORDER: NoteKind[] = ["champion", "item", "rune", "spell", "map", "ranked", "other"];
export const MODE_LABEL: Record<NoteMode, string> = {
  aram: "ARAM",
  arena: "Арена",
  bandle: "Бандл",
  urf: "URF",
  mode: "Другой режим",
};
export const TAG_LABEL: Record<NoteTag, string> = {
  baron: "Барон",
  dragon: "Драконы",
  elder: "Старший дракон",
  herald: "Герольд",
  scuttle: "Краб",
  jungle: "Лес",
  minions: "Миньоны",
  turrets: "Башни",
  gold: "Золото",
  xp: "Опыт",
  respawn: "Возрождение",
  spawn: "Появление",
};
export const TAG_ORDER = Object.keys(TAG_LABEL) as NoteTag[];

// Строка «Название: было → стало» на текущем языке (русский — lineRu, иначе line). Старый формат «A :: b >>> c» приводим к общему.
export function splitLine(r: NoteRow): { text: string; label?: string; before?: string; after?: string } {
  const text = (getLang() === "ru" ? r.lineRu || r.line : r.line || r.lineRu || "").replace(/\s*::\s*/, ": ").replace(/\s*>>>\s*/, " → ");
  if (r.before === undefined && r.after === undefined) return { text };
  const ai = text.lastIndexOf(" → ");
  if (ai < 0) return { text };
  const left = text.slice(0, ai);
  const ci = left.lastIndexOf(": ");
  if (ci < 0) return { text };
  return { text, label: left.slice(0, ci), before: left.slice(ci + 2), after: text.slice(ai + 3) };
}
