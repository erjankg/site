// Значки «усилено / ослаблено» на предметах и рунах. Лог в сборке (data/patch73.ts) кончается на 7.3f,
// всё, что вышло позже, дочитываем из живых заметок о патчах — тех же, что на странице «Патч».
// Новый большой патч (7.4…) — значки прошлого исчезают сами: показываем только изменения текущего.
import { useEffect, useSyncExternalStore } from "react";
import { patchLog, type ChangeType, type PatchChange } from "@/data/patch73";
import { getPatchChange, normalizeName, type PatchKind } from "@/lib/patchLookup";
import { splitChange } from "@/components/PatchLine";
import { loadNotes, loadPatches, type NotesFile } from "@/live/patchLive";
import { getLang } from "@/i18n";

const KINDS = { champion: "champions", item: "items", rune: "runes" } as const;
const family = (patch: string) => patch.match(/^\d+\.\d+/)?.[0] ?? patch;

let now = family(patchLog.range[patchLog.range.length - 1]);
const fresh = new Map<string, PatchChange>(); // "items|stormsurge" → последнее изменение
const subs = new Set<() => void>();
let ver = 0;

function add(f: NotesFile) {
  const groups = new Map<string, { kind: PatchKind; rows: NotesFile["rows"] }>();
  for (const r of f.rows) {
    const kind = KINDS[r.kind as keyof typeof KINDS];
    if (!kind || r.mode || !r.name) continue; // ARAM и другие режимы — не сюда
    const key = `${kind}|${normalizeName(r.name)}`;
    groups.set(key, { kind, rows: [...(groups.get(key)?.rows ?? []), r] });
  }
  const ru = getLang() === "ru";
  for (const [key, { kind, rows }] of groups) {
    const dirs = new Set(rows.map((r) => (r.before && r.after ? splitChange(`x: ${r.label ?? ""} ${r.before} → ${r.after}`).dir : "flat")));
    const type: ChangeType = dirs.size === 1 && dirs.has("up") ? "buff" : dirs.size === 1 && dirs.has("down") ? "nerf" : "adjust";
    const was = fresh.get(key) ?? getPatchChange(kind, rows[0].name);
    fresh.set(key, {
      en: rows[0].name,
      ru: rows[0].nameRu ?? rows[0].name,
      type,
      patch: f.patch,
      summary_ru: "",
      details: [...rows.map((r) => `${f.patch}: ${[ru ? r.partRu : r.part, (ru && r.lineRu) || r.line].filter(Boolean).join(": ")}`), ...(was?.details ?? [])],
      source: f.url ?? "",
      sources: [f.url ?? "", ...(was?.sources ?? [])].filter(Boolean),
    });
  }
}

let run: Promise<void> | null = null;
const load = () =>
  (run ??= (async () => {
    const p = await loadPatches();
    const list = p.notes.filter((n) => n.date > patchLog.fetched && family(n.patch) === family(p.current)).sort((a, b) => a.date.localeCompare(b.date));
    const files = await Promise.all(list.map((n) => loadNotes(n.patch)));
    files.forEach(add);
    now = family(p.current);
    ver++;
    subs.forEach((f) => f());
  })().catch(() => {
    run = null; // нет связи — попробуем на следующей странице
  }));

const patchOf = (line: string) => line.split(":")[0];
export const freshPatchChange = (kind: PatchKind, name: string): PatchChange | null => {
  const c = fresh.get(`${kind}|${normalizeName(name)}`) ?? getPatchChange(kind, name);
  // строки — от свежего патча к старым
  return c && family(c.patch) === now ? { ...c, details: [...c.details].sort((a, b) => patchOf(b).localeCompare(patchOf(a))) } : null;
};
const watch = (f: () => void) => {
  subs.add(f);
  return () => void subs.delete(f);
};
/** Последнее изменение предмета, руны или чемпиона в текущем большом патче; значок обновится сам, когда придут свежие заметки. */
export function usePatchChange(kind: PatchKind, name: string): PatchChange | null {
  useSyncExternalStore(watch, () => ver);
  useEffect(() => void load(), []);
  return freshPatchChange(kind, name);
}
