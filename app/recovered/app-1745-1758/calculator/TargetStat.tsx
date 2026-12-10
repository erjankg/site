// min: m0 — плитка «Здоровье/Броня/Сопр. магии» цели
export function TargetStat({ l, v }: { l: string; v: string }) {
  return (
    <div className="glass-inset rounded-md px-1 py-2">
      <div className="text-xs text-txt-3">{l}</div>
      <div className="tnum font-semibold">{v}</div>
    </div>
  );
}
