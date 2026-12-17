// min: ii — заглушка рекламного слота (размеры по месту) + min: q5 — слот «в ленте».
import { cn } from "@/lib/utils"; // min: E
import { useVariants } from "./variants";

export type AdKind = "top" | "feed" | "side" | "sticky";

export function AdSlot({ kind, className }: { kind: AdKind; className?: string }) {
  const size = {
    top: "h-[100px] md:h-[90px]",
    feed: "h-[250px] sm:h-[120px]",
    side: "h-[600px] w-[300px]",
    sticky: "h-[50px]",
  }[kind];
  const label = {
    top: "728×90 ПК · 320×100 телефон",
    feed: "в ленте: 300×250 телефон · растяжка ПК",
    side: "300×600, липкая колонка ≥1600",
    sticky: "320×50, липкая над табами",
  }[kind];
  return (
    <div
      role="complementary"
      aria-label="Реклама"
      className={cn(
        "grid shrink-0 place-items-center rounded-lg border border-dashed border-line-strong bg-surface-2 text-center text-xs text-txt-3",
        size,
        className,
      )}
    >
      <span>
        Реклама
        <br />
        {label}
      </span>
    </div>
  );
}

// min: q5 — показывается внизу страниц, только если вариант рекламы = "feed"
export function FeedAd() {
  return useVariants().ads === "feed" ? <AdSlot kind="feed" /> : null;
}
