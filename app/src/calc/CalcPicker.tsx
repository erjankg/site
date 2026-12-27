// min: F9 — модалка выбора чемпиона / предмета / ботинок для калькулятора
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button"; // min: Z
import { SearchField } from "@/components/SearchField"; // min: Jt
import { ChampAvatar as ChampIcon } from "@/components/ChampAvatar"; // min: Ie
import { GameIcon } from "@/components/GameIcon"; // min: be
import { X as XIcon } from "lucide-react"; // min: In
import { CHAMPION_BY_ID as CHAMP_META } from "@/data/champions"; // min: Se
import { itemsById as ITEMS } from "@/data/catalog"; // min: Mn
import { normalizeSearch } from "@/lib/normalizeSearch"; // min: ca
import { CALC, CALC_IDS } from "./calcData"; // min: Oa, C9
import { loc } from "@/i18n";

export type PickState =
  | { kind: "champ" }
  | { kind: "tchamp" }
  | { kind: "boots" }
  | { kind: "item"; side: "t"; i: number };

export function CalcPicker({
  pick,
  onClose,
  onChamp,
  onItem,
}: {
  pick: PickState;
  onClose: () => void;
  onChamp: (id: string) => void;
  onItem: (id: string) => void;
}) {
  const [q, setQ] = useState("");
  const isChamp = pick.kind === "champ" || pick.kind === "tchamp";
  const champs = useMemo(() => {
    const c = normalizeSearch(q);
    return CALC_IDS.filter((m) => !c || (CHAMP_META[m]?.search ?? m.toLowerCase()).includes(c)).slice(0, 30);
  }, [q]);
  const src = pick.kind === "boots" ? CALC.BOOTS : CALC.ITEMS;
  const items = Object.entries(src).filter(([, c]: [string, any]) => !q || (c.n ?? "").toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/50 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-label="Выбор"
        onClick={(c) => c.stopPropagation()}
        className="surface pb-safe w-full max-w-xl rounded-t-xl border border-line-strong p-4 shadow-pop sm:rounded-xl"
      >
        <div className="mb-3 flex items-center gap-2">
          <span className="flex-1 font-display text-lg font-bold">
            {isChamp ? "Чемпион" : pick.kind === "boots" ? "Ботинки" : "Предмет"}
          </span>
          <Button variant="ghost" size="icon-sm" aria-label="Закрыть" onClick={onClose}>
            <XIcon />
          </Button>
        </div>
        <SearchField
          value={q}
          onValueChange={setQ}
          label="Поиск"
          placeholder={isChamp ? "ари, ahri…" : "грань, лич…"}
          autoFocus
        />
        {isChamp ? (
          <div className="mt-3 grid grid-cols-6 gap-1.5">
            {champs.map((c) => (
              <button key={c} type="button" onClick={() => onChamp(c)} className="press flex flex-col items-center gap-1 rounded-md p-1">
                <ChampIcon id={c} size={40} />
                <span className="w-full truncate text-center text-xs text-txt-2">{CHAMP_META[c] ? loc(CHAMP_META[c]) : c}</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="mt-3 grid grid-cols-6 gap-1.5 sm:grid-cols-8">
            {items.map(([c, m]: [string, any]) => (
              <button
                key={c}
                type="button"
                title={m.n}
                onClick={() => onItem(c)}
                className="press flex flex-col items-center gap-1 rounded-md p-1"
              >
                <GameIcon kind="items" name={ITEMS[m.img ?? ""]?.en ?? m.img ?? ""} size={40} />
                <span className="line-clamp-2 h-7 w-full text-center text-xs leading-[14px] text-txt-2">{m.n}</span>
              </button>
            ))}
          </div>
        )}
        <p className="mt-2 min-h-[1.25em] text-sm text-txt-3">
          {isChamp && champs.length >= 30 ? "Показаны первые 30 — уточни поиск" : ""}
        </p>
      </div>
    </div>
  );
}
