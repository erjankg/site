// min: X9 — вкладка «Урон»: «Комбо» (итог, переключатели умений, АА ×N) + «По умениям» (строки с разбором)
import { useMemo, useState } from "react";
import { cn } from "@/lib/utils"; // min: E
import { Button } from "@/components/ui/button"; // min: Z
import { Panel as Card } from "@/components/Panel"; // min: q
import { Swords as SwordsIcon, Heart as HeartIcon, Sparkles as SparkIcon, Zap as CritIcon } from "lucide-react"; // min: Ka, Ug, Dt, qg
import { rankAtLevel, abilityUnlocked, cdWithHaste, abilityDamage, autoAttackHit } from "@/lib/calcFormulas"; // min: y5, v5, k5, Td, Id
import { ABILITY_LABEL, DMG_TYPE_CLASS, DMG_TYPE_LABEL, fmt } from "./calcData"; // min: N9, zd, D9, re
import { StatTile } from "./StatTile"; // min: St
import { AbilityIcon } from "./AbilityIcon"; // min: U9
import { loc } from "@/i18n";

type Row = {
  key: string;
  label: string;
  name: string;
  rank: string;
  cd: number | null;
  h: any | null; // результат Td/Id: { dmg, heal, raw, amp, dt, hits?, effArmor, effMr, parts[] }
  locked: boolean;
};

export function ComboPanel({
  C,
  A,
  T,
  lvl,
  crit,
  setCrit,
  kst,
}: {
  C: any;
  A: any;
  T: any;
  lvl: number;
  crit: boolean;
  setCrit: (v: boolean) => void;
  kst: any;
}) {
  const [openRow, setOpenRow] = useState<string | null>(null);
  const [enabled, setEnabled] = useState<Record<string, boolean>>({ Q: true, W: true, E: true, R: true, AA: true });
  const [aaCount, setAaCount] = useState(2);

  const rows = useMemo(() => {
    const out: Row[] = [];
    for (const ab of C.abils) {
      if (ab.k === "P" && !ab.ranks.some((H: any) => H.base || H.ad || H.ap || H.thp || H.bad)) continue;
      const rank = rankAtLevel(ab.ranks.length, lvl, ab.k === "R");
      const locked = !abilityUnlocked(ab.k, lvl);
      const cd = ab.cd?.length ? cdWithHaste(ab.cd[Math.min(rank, ab.cd.length - 1)], A.ah) : null;
      out.push({
        key: ab.k,
        label: ABILITY_LABEL[ab.k],
        name: loc(ab) || ab.name,
        rank: ab.k === "P" ? "" : `ранг ${rank + 1}/${ab.ranks.length}`,
        cd,
        h: locked ? null : abilityDamage(ab, rank, A, T, { crit }),
        locked,
      });
    }
    const aa = autoAttackHit(A, T, { crit });
    out.push({ key: "AA", label: "АА", name: crit ? "Автоатака (крит)" : "Автоатака", rank: "", cd: null, h: aa, locked: false });
    if (kst?.type === "proc" && kst.proc) {
      const p = kst.proc;
      const base = p.base[0] + ((p.base[1] - p.base[0]) * (lvl - 1)) / 14;
      const dt = p.dt === "adaptive" ? (A.ap >= A.adBonus ? "magic" : "phys") : p.dt;
      const rank = { base, ap: p.ap, ad: p.ad, ohp: p.ohp };
      const h = abilityDamage({ name: kst.n, ru: kst.n, dt, ranks: [rank] }, 0, A, T);
      out.push({
        key: "KS",
        label: "Руна",
        name: kst.n + (kst.demo ? " · демо" : ""),
        rank: kst.note,
        cd: null,
        h,
        locked: false,
      });
    }
    return out;
  }, [C, A, T, lvl, crit, kst]);

  const maxDmg = Math.max(1, ...rows.map((x) => x.h?.dmg ?? 0));
  const total = rows.reduce(
    (s, P) => s + (P.h && (enabled[P.key] ?? true) ? P.h.dmg * (P.key === "AA" ? aaCount : 1) : 0),
    0,
  );
  const heal = rows.reduce(
    (s, P) => s + (P.h && (enabled[P.key] ?? true) ? P.h.heal * (P.key === "AA" ? aaCount : 1) : 0),
    0,
  );
  const left = Math.max(0, T.hpCur - total);

  return (
    <>
      <Card title="Комбо" subtitle={`${T.name} · ${fmt(T.hpCur)} из ${fmt(T.hp)} ХП`}>
        <div className="grid grid-cols-3 gap-2">
          <StatTile icon={<SwordsIcon className="size-4" />} l="Урон комбо" v={fmt(total)} />
          <StatTile icon={<HeartIcon className="size-4" />} l="Останется ХП" v={left > 0 ? fmt(left) : "убит"} good={left === 0} />
          <StatTile icon={<SparkIcon className="size-4" />} l="Вампиризм" v={fmt(heal)} />
        </div>
        <div className="mt-3 h-3 overflow-hidden rounded-pill glass-inset" aria-hidden="true">
          <div
            className={cn("h-full rounded-pill", left === 0 ? "bg-good" : "bg-txt")}
            style={{ width: `${Math.min(100, (total / T.hpCur) * 100)}%` }}
          />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {rows.map(
            (x) =>
              x.h && (
                <button
                  key={x.key}
                  type="button"
                  aria-pressed={enabled[x.key] ?? true}
                  onClick={() => setEnabled({ ...enabled, [x.key]: !(enabled[x.key] ?? true) })}
                  className={cn(
                    "press h-9 rounded-sm px-3 text-sm font-semibold",
                    enabled[x.key] ?? true ? "bg-txt text-txt-inv" : "glass-ctl text-txt-3",
                  )}
                >
                  {x.label}
                </button>
              ),
          )}
          <span className="ml-auto flex items-center gap-2 text-sm text-txt-2">
            АА ×
            {[1, 2, 3, 4].map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={aaCount === n}
                onClick={() => setAaCount(n)}
                className={cn("press size-9 rounded-sm text-sm", aaCount === n ? "bg-txt text-txt-inv" : "glass-ctl")}
              >
                {n}
              </button>
            ))}
          </span>
        </div>
      </Card>

      <Card
        title="По умениям"
        actions={
          <Button size="sm" variant={crit ? "primary" : "ghost"} onClick={() => setCrit(!crit)}>
            <CritIcon /> Крит {crit ? "вкл" : "выкл"}
          </Button>
        }
        subtitle={`Броня цели после пробивания: ${fmt(rows[0]?.h?.effArmor ?? 0)} · сопр. магии: ${fmt(rows[0]?.h?.effMr ?? 0)}. Нажми строку — что сколько добавило.`}
      >
        <ul className="flex flex-col gap-1.5">
          {rows.map((x) => (
            <li key={x.key}>
              <button
                type="button"
                onClick={() => setOpenRow(openRow === x.key ? null : x.key)}
                aria-expanded={openRow === x.key}
                disabled={!x.h}
                className="press glass-inset grid w-full grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-3 rounded-md p-2 text-left disabled:opacity-50"
              >
                <AbilityIcon champ={C.dd} k={x.key} />
                <span className="min-w-0">
                  <span className="block truncate font-semibold">
                    {x.label !== x.name ? `${x.label} · ` : ""}
                    {x.name}
                  </span>
                  <span className="block truncate text-sm text-txt-3">
                    {x.locked
                      ? "откроется с 5 уровня"
                      : [x.rank, x.cd != null ? `КД ${x.cd.toFixed(1)} с` : "", x.h?.hits ? `${x.h.hits} попадания` : ""]
                          .filter(Boolean)
                          .join(" · ")}
                  </span>
                  {x.h && (
                    <span className="mt-1 block h-1 overflow-hidden rounded-pill bg-[rgb(255_255_255/0.08)]">
                      <span className="block h-full rounded-pill bg-txt/80" style={{ width: `${(x.h.dmg / maxDmg) * 100}%` }} />
                    </span>
                  )}
                </span>
                <span className="text-right">
                  <span className={cn("tnum block font-display text-xl font-bold", x.h && DMG_TYPE_CLASS[x.h.dt])}>
                    {x.h ? fmt(x.h.dmg) : "—"}
                  </span>
                  <span className="tnum block text-xs text-txt-3">
                    {x.h ? `${((x.h.dmg / T.hp) * 100).toFixed(1)}% ХП · ${DMG_TYPE_LABEL[x.h.dt]}` : ""}
                  </span>
                </span>
              </button>
              {openRow === x.key && x.h && (
                <div className="mt-1 rounded-md border border-line px-3 py-2 text-sm">
                  {x.h.parts.map((M: any) => (
                    <div key={M.key} className="flex justify-between gap-3 py-0.5">
                      <span className="text-txt-2">
                        {M.label}
                        {M.crit ? " · крит" : ""}
                        {M.demo ? " · демо" : ""}
                        {M.approx ? " · ≈" : ""}
                      </span>
                      <span className="tnum">
                        <span className="text-txt-3">
                          {fmt(M.raw)} × {M.mult.toFixed(2)} ={" "}
                        </span>
                        <b className={DMG_TYPE_CLASS[M.dt]}>{fmt(M.dmg)}</b>
                      </span>
                    </div>
                  ))}
                  <div className="mt-1 flex justify-between border-t border-line pt-1 text-txt-3">
                    <span>
                      До защиты {fmt(x.h.raw)}
                      {x.h.amp !== 1 ? ` · усиления ×${x.h.amp.toFixed(2)}` : ""}
                    </span>
                    <span>вампиризм {fmt(x.h.heal)}</span>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
