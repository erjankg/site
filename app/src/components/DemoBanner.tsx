// Плашка «ДЕМО» — числа примерные, реальные данные/расчёты подключит Claude Code.
export function DemoBanner({ text }: { text?: string }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-gold/40 bg-gold/10 px-3 py-2 text-xs text-gold">
      <span className="rounded-sm bg-gold px-1.5 py-0.5 text-[10px] font-bold text-txt-inv">ДЕМО</span>
      <span className="text-txt-2">{text ?? "Числа примерные — макет. Реальные данные и расчёты подключит Claude Code."}</span>
    </div>
  );
}
