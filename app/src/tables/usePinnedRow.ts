// Click-to-pin row by delegated click on [data-id]; second click unpins. min: d5. Bundle line 1451.
import { useState, type MouseEvent } from "react";

// min: d5
export function usePinnedRow(): [string | null, (e: MouseEvent<HTMLElement>) => void] {
  const [pinned, setPinned] = useState<string | null>(null);
  return [
    pinned,
    (e) => {
      const id = (e.target as HTMLElement).closest<HTMLElement>("[data-id]")?.dataset.id;
      if (id) setPinned((cur) => (cur === id ? null : id));
    },
  ];
}
