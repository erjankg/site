// min: kc — "Назад" button: history.back() if we navigated inside the app, else onFallback().
// icon=true -> square icon button; default -> sticky glass pill above the page content.
import { ChevronLeft } from "lucide-react"; // min: Uu — exact lucide icon unverified (ChevronLeft/ArrowLeft)
import { historyDepth } from "@/lib/historyDepth"; // min: xr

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
  const onClick = () => {
    (historyDepth() ?? 0) > 0 ? history.back() : a();
  };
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
        className="press glass-ctl flex h-9 items-center gap-1.5 rounded-pill pl-2.5 pr-3.5 text-sm font-medium shadow-raised"
      >
        <ChevronLeft className="size-4" />
        {t ? "Назад" : e}
      </button>
    </div>
  );
}
