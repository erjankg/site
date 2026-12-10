// min: J9 — вкладка «Авто-атаки»
import { cn } from "@/lib/utils"; // min: E
import { Card } from "@/components/ui/Card"; // min: q
import { SwordsIcon, CritIcon, SparkIcon, HeartIcon } from "@/components/icons"; // min: Ka, qg, Dt, Ug
import { autoAttackAvg } from "@/lib/calc"; // min: x5 — { dmg, p, normal:{dmg,parts}, critHit:{dmg} }
import { DMG_TYPE_CLASS, fmt } from "./calcData"; // min: zd, re
import { StatTile } from "./StatTile"; // min: St

export function AutoAttacksPanel({ A, T }: { A: any; T: any }) {
  const aa = autoAttackAvg(A, T);
  const dps = aa.dmg * A.as;
  const hits = Math.ceil(T.hpCur / Math.max(1, aa.dmg));
  return (
    <Card
      title="Авто-атаки"
      subtitle={`${T.name} · скорость атаки ${A.as.toFixed(3)}${A.as >= 2.5 ? " (потолок 2.5)" : ""}`}
    >
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <StatTile icon={<SwordsIcon className="size-4" />} l="Обычный удар" v={fmt(aa.normal.dmg)} />
        <StatTile icon={<CritIcon className="size-4" />} l="Крит" v={fmt(aa.critHit.dmg)} />
        <StatTile icon={<SparkIcon className="size-4" />} l={`Средний (${Math.round(aa.p * 100)}% крит)`} v={fmt(aa.dmg)} />
        <StatTile icon={<HeartIcon className="size-4" />} l="Урон в секунду" v={fmt(dps)} />
      </div>
      <p className="mt-3 text-base">
        Убьёт за <b>{hits}</b> ударов ≈ <b>{(hits / A.as).toFixed(1)} с</b> (без умений).
      </p>
      <div className="mt-3 text-sm">
        {aa.normal.parts.map((o: any) => (
          <div key={o.key} className="flex justify-between border-b border-line py-1">
            <span className="text-txt-2">
              {o.label}
              {o.demo ? " · демо" : ""}
            </span>
            <span className={cn("tnum", DMG_TYPE_CLASS[o.dt])}>{fmt(o.dmg)}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}
