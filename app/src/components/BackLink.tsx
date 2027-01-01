// min: kc — "Назад" button: history.back() if we navigated inside the app, else onFallback().
// icon=true -> square icon button; default -> sticky glass pill above the page content.
import { ArrowLeft as ChevronLeft } from "lucide-react"; // min: Uu
import { goBack, historyDepth } from "@/lib/navMemory"; // min: xr

export function BackLink({
  fallback: e,
  onFallback: a,
  icon: n,
}: {
  fallback: string;
  onFallback: () => void;
  icon?: boolean;
}) {
  const t = (historyDepth() ?? 0) > 0;
  const onClick = () => goBack(a);
  return n ? (
    <button
      type="button"
      aria-label={t ? "Назад" : e}
      title={t ? "Назад" : e}
      onClick={onClick}
      className="press surface grid size-11 shrink-0 place-items-center rounded-lg shadow-raised"
    >
      <ChevronLeft className="size-5" />
    </button>
  ) : (
    <div className="sticky top-[calc(var(--sticky-top)+8px)] z-[8] -mb-3 w-fit sm:top-[calc(var(--sticky-top)+4px)]">
      <button
        type="button"
        onClick={onClick}
        className="press glass-ctl flex h-11 items-center gap-1.5 rounded-pill pl-3.5 pr-[18px] text-[15px] font-medium shadow-raised sm:h-9 sm:pl-2.5 sm:pr-3.5 sm:text-sm"
      >
        <ChevronLeft className="size-[18px] sm:size-4" />
        {t ? "Назад" : e}
      </button>
    </div>
  );
}
