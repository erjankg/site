// Floating input for the "Текст" tool, positioned over the board at the tap point.
// min: SS. Bundle line ~1762.
import { useEffect, useRef } from "react";

export function BoardTextInput({ at, onDone }: { at: { x: number; y: number }; onDone: (text: string) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return (
    <input
      ref={ref}
      aria-label="Текст на карте"
      placeholder="Текст…"
      maxLength={60}
      onKeyDown={(t) => {
        t.key === "Enter" && onDone((t.target as HTMLInputElement).value);
        t.key === "Escape" && onDone("");
      }}
      onBlur={(t) => onDone(t.target.value)}
      className="absolute z-10 h-9 w-44 -translate-x-1/2 -translate-y-1/2 rounded-sm border border-line-strong bg-[rgb(20_22_26)] px-2 text-base shadow-pop"
      style={{ left: at.x, top: at.y }}
    />
  );
}
