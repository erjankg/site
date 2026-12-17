// Зелёный значок «моё улучшение №N» (Claude). Реестр — src/lib/mine.ts. Скрывается html[data-wr-mine=hide] (lab.css).
// abs — абсолютно в углу родителя (не ломает grid/flex); родителю нужен position: relative.
export function MineBadge({ n, className, abs }: { n: number; className?: string; abs?: boolean }) {
  return (
    <span
      className={["wr-mine", abs ? "wr-mine-abs" : "", className ?? ""].filter(Boolean).join(" ")}
      data-mine={n}
      title={`Улучшение Claude №${n}`}
      aria-hidden="true"
    >
      {n}
    </span>
  );
}
