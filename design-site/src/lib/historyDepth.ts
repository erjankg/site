// min: xr + module-level side effect.
// Tracks in-app navigation depth in history.state.wr so BackLink knows whether history.back()
// stays inside the site. Each trusted hashchange to a fresh entry (no wr) gets depth+1.

// min: xr
export const historyDepth = (): number | null =>
  history.state && typeof history.state.wr == "number" ? history.state.wr : null;

if (typeof window < "u") {
  let e = historyDepth() ?? 0;
  historyDepth() === null && history.replaceState({ ...(history.state ?? {}), wr: 0 }, "");
  window.addEventListener("hashchange", (a) => {
    if (!a.isTrusted) return;
    const n = historyDepth();
    n === null ? ((e += 1), history.replaceState({ ...(history.state ?? {}), wr: e }, "")) : (e = n);
  });
}
