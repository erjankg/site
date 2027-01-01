// Поиск на планшете и ПК: поле в меню слева (или клавиши / и Ctrl+K) → окно с полем и списком. Стрелки выбирают, Enter открывает.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { FindPanel, useFinder } from "./FindPanel";

export function FindWindow({ go, onClose }: { go: (r: string) => void; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [cur, setCur] = useState(0);
  const finder = useFinder(q, go, onClose);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => setCur(0), [q]);
  return createPortal(
    <div data-scrim="" className="fixed inset-0 z-[60] flex items-start justify-center p-4 pt-[10vh]" onClick={onClose} role="presentation">
      <section role="dialog" aria-label="Поиск по сайту" data-sheet="tall" onClick={(e) => e.stopPropagation()} className="surface fd fw">
        <form
          role="search"
          className="fw-top"
          onSubmit={(e) => {
            e.preventDefault();
            const h = finder.list[cur];
            if (h) finder.open(h);
          }}
        >
          <Search className="size-5 shrink-0 text-txt-2" aria-hidden="true" />
          <input
            ref={input}
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
              e.preventDefault();
              const n = finder.list.length;
              if (n) setCur((c) => (c + (e.key === "ArrowDown" ? 1 : n - 1)) % n);
            }}
            type="text"
            autoComplete="off"
            spellCheck={false}
            placeholder="Найти чемпиона, предмет, руну, раздел…"
            aria-label="Поиск по сайту"
          />
          <button type="button" aria-label={q ? "Стереть" : "Закрыть"} onClick={() => (q ? (setQ(""), input.current?.focus()) : onClose())} className="press glass-ctl grid size-10 shrink-0 place-items-center rounded-md">
            <X className="size-5" />
          </button>
        </form>
        <FindPanel q={q} setQ={setQ} go={go} close={onClose} finder={finder} cursor={q.trim() ? cur : -1} />
      </section>
    </div>,
    document.body,
  );
}

/** Кнопка-поле в меню слева. small — планшет: иконка с подписью. */
export function FindField({ onOpen, small, collapsed }: { onOpen: () => void; small: boolean; collapsed: boolean }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const el = document.activeElement as HTMLElement | null;
      const typing = !!el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable);
      if (((e.key === "k" || e.key === "л") && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        onOpen();
      }
    };
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [onOpen]);
  return (
    <button type="button" onClick={onOpen} aria-label="Поиск по сайту" title="Поиск ( / )" className={cn("press fr-find", small && "fr-small", collapsed && !small && "fr-mini")}>
      <Search className="size-5 shrink-0" strokeWidth={1.9} />
      {!(collapsed && !small) && <span>Поиск</span>}
      {!small && !collapsed && <kbd>/</kbd>}
    </button>
  );
}
