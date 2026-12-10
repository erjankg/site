// Bottom-sheet / modal to pick a champion for a token. Role champs by default, search for any (max 30).
// min: Zm. Bundle line ~1762.
// NOTE: this modal uses `surface` + bg-black/50 (not the glass standard) — verbatim from build.
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom"; // min: ra
import { X } from "lucide-react"; // min: In
import { Button } from "@/components/ui/Button"; // min: Z
import { SearchField } from "@/components/ui/SearchField"; // min: Jt
import { ChampIcon } from "@/components/ChampIcon"; // min: Ie
import { RoleIcon } from "@/components/RoleIcon"; // min: qa
import { CHAMPIONS } from "@/data/champions"; // min: ma — [{ id, ru, roles, search }]
import { ROLES } from "@/data/roles"; // min: dt
import { normalizeSearch } from "@/lib/search"; // min: ca
import { cn } from "@/lib/utils"; // min: E
import type { Token } from "./boardConfig";

export function ChampPickerModal({
  tok,
  taken,
  onPick,
  onClose,
}: {
  tok: Token;
  taken: string[];
  onPick: (id: string | null) => void;
  onClose: () => void;
}) {
  const [q, setQ] = useState("");
  useEffect(() => {
    const d = (p: KeyboardEvent) => p.key === "Escape" && onClose();
    document.addEventListener("keydown", d);
    return () => document.removeEventListener("keydown", d);
  }, [onClose]);
  const list = useMemo(() => {
    const d = normalizeSearch(q);
    return (d ? CHAMPIONS.filter((c) => c.search.includes(d)) : CHAMPIONS.filter((c) => c.roles.includes(tok.role))).slice(0, 30);
  }, [q, tok.role]);
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-label="Выбрать чемпиона"
        onClick={(d) => d.stopPropagation()}
        className="surface pb-safe w-full max-w-lg rounded-t-xl border border-line-strong p-4 shadow-pop sm:rounded-xl"
      >
        <div className="mb-3 flex items-center gap-3">
          <RoleIcon role={tok.role} className="size-6 text-txt-2" />
          <div className="min-w-0 flex-1 font-display text-lg font-bold">
            {tok.team === "blue" ? "Синие" : "Красные"} · {ROLES.find((d) => d.key === tok.role)?.label}
          </div>
          <Button variant="ghost" size="icon-sm" aria-label="Закрыть" onClick={onClose}>
            <X />
          </Button>
        </div>
        <SearchField value={q} onValueChange={setQ} label="Поиск чемпиона" placeholder="Поиск: ари, ahri…" autoFocus />
        <div className="mt-3 grid grid-cols-6 gap-1.5 sm:grid-cols-6">
          {list.map((d) => (
            <button
              key={d.id}
              type="button"
              title={d.ru}
              disabled={taken.includes(d.id) && tok.champ !== d.id}
              onClick={() => onPick(d.id)}
              className={cn(
                "press flex flex-col items-center gap-1 rounded-md border p-1 disabled:opacity-30",
                tok.champ === d.id ? "border-txt" : "border-transparent",
              )}
            >
              <ChampIcon id={d.id} size={40} />
              <span className="w-full truncate text-center text-[11px] text-txt-2">{d.ru}</span>
            </button>
          ))}
        </div>
        <p className="mt-2 min-h-[1.25em] text-sm text-txt-3">
          {q
            ? list.length >= 30
              ? "Показаны первые 30 — уточни поиск"
              : list.length
                ? ""
                : "Никого не нашли"
            : "Чемпионы роли — или найди любого поиском"}
        </p>
        {tok.champ && (
          <Button variant="ghost" className="mt-1 w-full" onClick={() => onPick(null)}>
            Убрать чемпиона
          </Button>
        )}
      </div>
    </div>,
    document.body,
  );
}
