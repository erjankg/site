// Champion page aside: "По рангам" — tier + WR of the selected role per rank, with tool icon buttons.
// Source: index.html tool-line 1713.
import { Calculator, Swords, Users } from "lucide-react"; // min: Up, Ka, yt
import { Button } from "@/components/ui/button"; // min: Z
import { Panel } from "@/components/Panel"; // min: q
import { TierBadge } from "@/components/TierBadge"; // min: Qt
import { WinRateValue } from "@/components/WinRateValue"; // min: Lt
import { RoleIcon } from "@/components/RoleIcon"; // min: qa
import { legQClass, textOnlyRank } from "@/components/rankOption";
import { cn } from "@/lib/utils";
import { RankIcon } from "@/components/RankIcon"; // min: hc
import { ROLE_LABEL } from "@/data/roles"; // min: Ha
import { RANKS, getWinrateRows as tierRows } from "@/data/winrates"; // min: Cr, po

// min: Ux
export function RanksPanel({ id: e, role: a, go: n }: { id: string; role?: string; go: (route: string) => void }) {
  const t = RANKS.map((s) => ({ r: s, row: tierRows(s.key).find((o) => o.id === e && o.role === a) }));
  return (
    <Panel
      inset
      title={
        <span className="flex items-center gap-2">
          По рангам
          {a && (
            <span className="flex items-center gap-1 text-sm font-normal text-txt-3">
              <RoleIcon role={a} className="size-4" />
              {ROLE_LABEL[a]}
            </span>
          )}
        </span>
      }
      actions={
        <span className="flex gap-1">
          <Button variant="secondary" size="icon-sm" title="Посчитать урон" aria-label="Посчитать урон" onClick={() => n("calc")}>
            <Calculator />
          </Button>
          <Button
            variant="secondary"
            size="icon-sm"
            title="Сравнить с другим чемпом"
            aria-label="Сравнить с другим чемпом"
            onClick={() => n("calc")}
          >
            <Users />
          </Button>
          <Button variant="secondary" size="icon-sm" title="Взять в драфт" aria-label="Взять в драфт" onClick={() => n("draft")}>
            <Swords />
          </Button>
        </span>
      }
    >
      <ul className="flex flex-col">
        {t.map(({ r: s, row: o }) => (
          <li key={s.key} className="flex h-11 items-center gap-3 border-t border-line first:border-t-0">
            <span className="flex flex-1 items-center gap-2 text-sm text-txt-2" title={s.label}>
              {s.key !== "all" && <RankIcon rank={s.key} size={22} />}
              {/* у рангов с иконкой подпись не нужна (только для экранного диктора); Leg Q и «Все» — текстом */}
              <span className={cn(legQClass(s.key), s.key !== "all" && !textOnlyRank(s.key) && "sr-only")}>{s.label}</span>
            </span>
            {o ? (
              <>
                <TierBadge tier={o.tier} size="sm" />
                <WinRateValue value={o.wr} className="w-14 text-right" />
              </>
            ) : (
              <span className="text-sm text-txt-3">нет данных</span>
            )}
          </li>
        ))}
      </ul>
    </Panel>
  );
}
