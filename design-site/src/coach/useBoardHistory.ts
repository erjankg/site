// Undo/redo history (keeps last 80 past states). min: kS. Bundle line ~1754.
import { useCallback, useState } from "react";

// min: kS
export function useBoardHistory<T>(init: () => T) {
  const [h, setH] = useState(() => ({ past: [] as T[], now: init(), future: [] as T[] }));
  const commit = useCallback(
    (i: T) => setH((l) => (i === l.now ? l : { past: [...l.past.slice(-80), l.now], now: i, future: [] })),
    [],
  );
  const undo = useCallback(
    () =>
      setH((i) => (i.past.length ? { past: i.past.slice(0, -1), now: i.past[i.past.length - 1], future: [i.now, ...i.future] } : i)),
    [],
  );
  const redo = useCallback(
    () => setH((i) => (i.future.length ? { past: [...i.past, i.now], now: i.future[0], future: i.future.slice(1) } : i)),
    [],
  );
  return { board: h.now, commit, undo, redo, canUndo: h.past.length > 0, canRedo: h.future.length > 0 };
}
