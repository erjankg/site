// Описания умений на ru/en: patches/<current>/texts.json → spells[heroId][slot].
// Грузится, когда открыта страница чемпиона, один раз за сессию.
import { useEffect, useState } from "react";
import { loadPatchFile, once, ready } from "./store";

export type SpellText = { ru?: string; en?: string; missing?: boolean };
interface TextsFile {
  spells: Record<string, Record<string, SpellText>>;
}
interface PatchesFile {
  current: string;
}

const loadSpellTexts = () =>
  once("spellTexts", () =>
    loadPatchFile<PatchesFile>("patches.json")
      .then((x) => loadPatchFile<TextsFile>(`patches/${x.current}/texts.json`))
      .then((t) => t.spells ?? {}),
  );

/** Тексты умений чемпиона по heroId Tencent: slot → {ru, en}. null — ещё грузится или нет данных. */
export const useSpellTexts = (heroId: string): Record<string, SpellText> | null => useSpells(heroId).texts;
/** То же и «не загрузилось» — чтобы не висело вечное «Загружаю…». */
export function useSpells(heroId: string): { texts: Record<string, SpellText> | null; failed: boolean } {
  const [all, setAll] = useState<TextsFile["spells"] | null>(() => ready<TextsFile["spells"]>("spellTexts") ?? null);
  const [failed, setFailed] = useState(false);
  const [again, setAgain] = useState(0);
  useEffect(() => {
    let alive = true;
    const online = () => setAgain((n) => n + 1); // связь вернулась — пробуем ещё раз
    setFailed(false);
    loadSpellTexts().then(
      (s) => alive && setAll(s),
      () => {
        if (!alive) return;
        setFailed(true);
        window.addEventListener("online", online, { once: true });
      },
    );
    return () => {
      alive = false;
      window.removeEventListener("online", online);
    };
  }, [again]);
  const texts = all?.[heroId] ?? null;
  return { texts, failed: failed || (!!all && !texts) };
}
