// История значений по патчам, собранная из лога изменений (src/data/patch73.ts).
// Каждая строка вида «7.3d: Цена 3000 → 2400; HP 400 → 350» превращается в параметры:
//   параметр → цепочка шагов {патч, было, стало}. Значение на любом патче = «стало» последнего шага ≤ патча,
//   а до первого шага = его «было». Так можно сравнить ЛЮБЫЕ два патча диапазона, не только соседние.
// Чего тут нет: патчей до начала лога (7.3). Они добавятся, когда загрузим старые патчноуты.
import { patchLog, type ChangeType, type PatchChange } from "@/data/patch73";
import { getPatchChange, type PatchKind } from "@/lib/patchLookup";
import { splitChange, type ChangeDir } from "@/components/PatchLine";

export type DiffKind = PatchKind | "system";

// Все патчи диапазона: 7.3, 7.3a … 7.3f. Состояние −1 = «до 7.3».
const [FROM, TO] = patchLog.range;
const base = FROM.replace(/[a-z]$/, "");
const lastLetter = TO.match(/[a-z]$/)?.[0] ?? "";
const ALPHA = "abcdefghijklmnopqrstuvwxyz";
const extra = lastLetter ? ALPHA.indexOf(lastLetter) + 1 : 0;
export const PATCHES: string[] = [base, ...ALPHA.slice(0, extra).split("").map((l) => base + l)];
export const stateLabel = (s: number) => (s < 0 ? `до ${PATCHES[0]}` : PATCHES[s]);

export interface Step {
  s: number;
  before: string;
  after: string;
}
export interface Row {
  key: string;
  label: string;
  steps: Step[];
}
export interface Note {
  s: number;
  text: string;
}
export interface History {
  rows: Row[];
  notes: Note[];
  type: ChangeType | null;
  source: string | null;
}

const LABEL_RE = /^(.*?)(?=[(\d])/;

function parseDetails(details: string[]): { rows: Row[]; notes: Note[] } {
  const map = new Map<string, Row>();
  const notes: Note[] = [];
  for (const d of details) {
    const m = d.match(/^(\d+\.\d+[a-z]?):\s*(.*)$/);
    if (!m) continue;
    const s = PATCHES.indexOf(m[1]);
    if (s < 0) continue;
    for (const part of m[2].split(/;\s*/)) {
      const arrow = part.indexOf("→");
      if (arrow < 0) {
        if (part.trim()) notes.push({ s, text: part.trim() });
        continue;
      }
      const left = part.slice(0, arrow).trim();
      const after = part.slice(arrow + 1).trim();
      const lm = left.match(LABEL_RE);
      const label = (lm ? lm[1] : "").trim() || "Параметр";
      const before = lm ? left.slice(lm[0].length).trim() : left;
      const key = label.toLowerCase();
      const row = map.get(key) ?? { key, label, steps: [] };
      row.steps.push({ s, before, after });
      map.set(key, row);
    }
  }
  const rows = [...map.values()];
  rows.forEach((r) => r.steps.sort((a, b) => a.s - b.s));
  return { rows, notes: notes.sort((a, b) => a.s - b.s) };
}

const cache = new Map<string, History>();

function fromChange(c: PatchChange | null): History {
  if (!c) return { rows: [], notes: [], type: null, source: null };
  const { rows, notes } = parseDetails(c.details);
  return { rows, notes, type: c.type, source: c.source };
}

/** История одной сущности. name — английское имя (предмет/руна) или id чемпиона; для system — заголовок. */
export function historyOf(kind: DiffKind, name: string): History {
  const k = `${kind}:${name}`;
  const hit = cache.get(k);
  if (hit) return hit;
  let h: History;
  if (kind === "system") {
    const sys = patchLog.system.find((x) => x.title_ru === name);
    const { rows, notes } = sys ? parseDetails([`${sys.patch}: ${sys.summary_ru}`]) : { rows: [], notes: [] };
    h = { rows, notes, type: null, source: sys?.source ?? null };
  } else h = fromChange(getPatchChange(kind, name));
  cache.set(k, h);
  return h;
}

/** Значение параметра на состоянии s (−1 = до первого патча). */
export function valueAt(row: Row, s: number): string {
  let v = row.steps[0].before;
  for (const st of row.steps) if (st.s <= s) v = st.after;
  return v;
}

/** Менялся ли параметр между состояниями from → to (т.е. есть шаг в патчах from+1 … to). */
export const changedBetween = (row: Row, from: number, to: number) => row.steps.some((st) => st.s > from && st.s <= to);

const GROUP_RE = /\d+(?:[.,]\d+)?(?:\/\d+(?:[.,]\d+)?)*/;
const mean = (s: string) => {
  const g = s.match(GROUP_RE)?.[0];
  if (!g) return null;
  const n = g.split("/").map((x) => parseFloat(x.replace(",", ".")));
  return n.reduce((a, b) => a + b, 0) / n.length;
};

/** Разница в процентах по первому числовому набору («10/40/70/100» берётся средним). */
export function deltaPct(before: string, after: string): number | null {
  const a = mean(before);
  const b = mean(after);
  if (a == null || b == null || a === 0) return null;
  return Math.round(((b - a) / a) * 100);
}

/** Лучше / хуже / просто изменено (КД, цена, стоимость — «меньше = лучше»). */
export function dirOf(label: string, before: string, after: string): ChangeDir {
  return splitChange(`x: ${label} ${before} → ${after}`).dir;
}

/** Все сущности вида, у которых есть изменения в логе (для списка «менялись»). */
export function changedNames(kind: DiffKind): string[] {
  if (kind === "system") return patchLog.system.map((x) => x.title_ru);
  return patchLog[kind].map((x) => x.en);
}
