// min: j9 — слот предмета цели (с кнопкой «Убрать»)
import { GameIcon } from "@/components/GameIcon"; // min: be
import { Plus as PlusIcon, X as XIcon } from "lucide-react"; // min: qs, In
import { itemsById as ITEMS } from "@/data/catalog"; // min: Mn
import { CALC } from "./calcData"; // min: Oa

export function TargetItemSlot({
  id,
  onClick,
  onClear,
  boots,
}: {
  id: string | null;
  onClick: () => void;
  onClear: () => void;
  boots?: boolean;
}) {
  const it = id ? (boots ? CALC.BOOTS[id] : CALC.ITEMS[id]) : null;
  const iconName = it?.img ? ITEMS[it.img]?.en ?? it.img : "";
  return (
    <span className="relative">
      <button
        type="button"
        onClick={onClick}
        title={it?.n ?? (boots ? "Ботинки" : "Пустой слот")}
        aria-label={it?.n ?? (boots ? "Выбрать ботинки" : "Выбрать предмет")}
        className="press glass-ctl grid aspect-square w-full place-items-center overflow-hidden rounded-md border border-dashed border-line-strong"
      >
        {it ? (
          <GameIcon kind="items" name={iconName} size={44} className="size-full border-0" />
        ) : (
          <PlusIcon className="size-4 text-txt-3" />
        )}
      </button>
      {it && (
        <button
          type="button"
          aria-label="Убрать"
          onClick={onClear}
          className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-pill bg-bg text-txt-2 ring-1 ring-line-strong"
        >
          <XIcon className="size-3" />
        </button>
      )}
    </span>
  );
}
