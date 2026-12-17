// Draft tile look settings (lab leftover). min: Aw (key)
// NOTE: in the bundle the IIFE result is DISCARDED (not assigned) — dead code kept by the minifier
// because of the localStorage side effect. Exported here only for reference.

export const TILE_LOOKS_KEY = "wr-tile-looks"; // min: Aw

export interface TileLooks {
  picked: string;
  ban: string;
  permaban: string;
  globalban: string;
  locked: string;
  zoom: string;
}

export function readTileLooks(): TileLooks {
  const defaults: TileLooks = {
    picked: "bar",
    ban: "slash",
    permaban: "lock",
    globalban: "globe",
    locked: "lock",
    zoom: "pop",
  };
  try {
    const looks = { ...defaults, ...JSON.parse(localStorage.getItem(TILE_LOOKS_KEY) || "{}") };
    if (looks.zoom !== "none") looks.zoom = "pop";
    return looks;
  } catch {
    return defaults;
  }
}

// Bundle: (() => { ...readTileLooks() })();  — evaluated at module load, result unused.
readTileLooks();
