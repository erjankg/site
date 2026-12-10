// min: kS — undo/redo-история доски (до 81 состояния в прошлом)
import { useCallback, useState } from "react";

export function useBoardHistory<T>(init: () => T) {
  const [st, setSt] = useState(() => ({ past: [] as T[], now: init(), future: [] as T[] }));
  const commit = useCallback(
    (next: T) => setSt((l) => (next === l.now ? l : { past: [...l.past.slice(-80), l.now], now: next, future: [] })),
    [],
  );
  const undo = useCallback(
    () =>
      setSt((i) =>
        i.past.length
          ? { past: i.past.slice(0, -1), now: i.past[i.past.length - 1], future: [i.now, ...i.future] }
          : i,
      ),
    [],
  );
  const redo = useCallback(
    () =>
      setSt((i) => (i.future.length ? { past: [...i.past, i.now], now: i.future[0], future: i.future.slice(1) } : i)),
    [],
  );
  return {
    board: st.now,
    commit,
    undo,
    redo,
    canUndo: st.past.length > 0,
    canRedo: st.future.length > 0,
  };
}
