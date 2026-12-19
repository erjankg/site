// Описания умений на ru/en: patches/<current>/texts.json → spells[heroId][slot].
// Грузится, когда открыта страница чемпиона, один раз за сессию.
import { useEffect, useState } from "react";
import { loadPatchFile } from "./store";

export type SpellText = { ru?: string; en?: string; missing?: boolean };
interface TextsFile {
  spells: Record<string, Record<string, SpellText>>;
}
interface PatchesFile {
  current: string;
}

let p: Promise<TextsFile["spells"]> | null = null;
const loadSpellTexts = () =>
  (p ??= loadPatchFile<PatchesFile>("patches.json")
    .then((x) => loadPatchFile<TextsFile>(`patches/${x.current}/texts.json`))
    .then((t) => t.spells ?? {}));

/** Тексты умений чемпиона по heroId Tencent: slot → {ru, en}. null — ещё грузится или нет данных. */
export function useSpellTexts(heroId: string): Record<string, SpellText> | null {
  const [all, setAll] = useState<TextsFile["spells"] | null>(null);
  useEffect(() => {
    let alive = true;
    loadSpellTexts().then(
      (s) => alive && setAll(s),
      () => {},
    );
    return () => {
      alive = false;
    };
  }, []);
  return all?.[heroId] ?? null;
}
