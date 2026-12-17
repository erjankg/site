// min: Vo — useMediaQuery; min: zS — режим боковой панели (rail) по размеру окна.
import { useEffect, useState } from "react";

export function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatches(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [query]);
  return matches;
}

export type RailMode = "mini" | "expanded" | "compact";

export function useRailMode(): RailMode {
  const wide = useMediaQuery("(min-width: 1200px)");
  const landscapePhone = useMediaQuery("(max-height: 480px) and (orientation: landscape)");
  const under960 = useMediaQuery("(max-height: 959px)");
  const under840 = useMediaQuery("(max-height: 839px)");
  return landscapePhone || (wide ? under840 : under960) ? "mini" : wide ? "expanded" : "compact";
}
