// String state persisted to localStorage (falls back to default on read error / empty). min: Rd. Bundle line 1458.
import { useEffect, useState } from "react";

// min: Rd
export function useLocalStorageString<T extends string = string>(key: string, fallback: NoInfer<T>) {
  const [value, setValue] = useState<T>(() => {
    try {
      return (localStorage.getItem(key) as T) || fallback;
    } catch {
      return fallback;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* ignore */
    }
  }, [key, value]);
  return [value, setValue] as const;
}
