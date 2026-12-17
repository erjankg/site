// min: I5 — true on phone in portrait; used to put the map into "lite" mode (no pinch/pan, page scroll works).
// Source: index.html line 1721.
import { useEffect, useState } from "react";

export function usePhonePortrait() {
  const q = "(max-width: 599px) and (orientation: portrait)";
  const [match, setMatch] = useState(() => typeof window !== "undefined" && window.matchMedia(q).matches);
  useEffect(() => {
    const t = window.matchMedia(q);
    const s = () => setMatch(t.matches);
    t.addEventListener("change", s);
    return () => t.removeEventListener("change", s);
  }, []);
  return match;
}
