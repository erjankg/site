// min: US — список чемпионов (#champions) с RoleChips и винрейтом Алмаз+ в иконке.
// min: NS — плитка-портрет чемпа.
import { useMemo, useState } from "react";
import { cn } from "@/lib/utils"; // min: E
import { CHAMPIONS } from "@/data/champions"; // min: ma
import { getWinrateRows as statsForRank } from "@/data/winrates"; // min: po
import { SNAPSHOT_DATE_LABEL as DATA_DATE } from "@/data/winrates"; // min: Dr
import { Panel as Card } from "@/components/Panel"; // min: q
import { SectionHeader as PageHeader } from "@/components/SectionHeader"; // min: wa
import { RoleFilter as RoleChips } from "@/tables/RoleFilter"; // min: Ac
import { ChampionIcon as ChampPortrait } from "@/components/ChampionIcon"; // min: Kp
import { FeedAd } from "./AdSlot";

// min: NS
const ChampTile = ({ id }: { id: string }) => <ChampPortrait id={id} className="rounded-md" />;

export function ChampionsPage() {
  const [role, setRole] = useState<string>("top");

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: CHAMPIONS.length };
    for (const ch of CHAMPIONS) for (const r of ch.roles) c[r] = (c[r] ?? 0) + 1;
    return c;
  }, []);

  // Винрейт берём из строки с максимальным пикрейтом (по выбранной роли или по всем)
  const wr = useMemo(() => {
    const out: Record<string, number> = {};
    const bestPr: Record<string, number> = {};
    for (const row of statsForRank("diamond_plus")) {
      if (role !== "all" && row.role !== role) continue;
      if (bestPr[row.id] == null || row.pr > bestPr[row.id]) {
        bestPr[row.id] = row.pr;
        out[row.id] = row.wr;
      }
    }
    return out;
  }, [role]);

  const list = role === "all" ? CHAMPIONS : CHAMPIONS.filter((c) => c.roles.includes(role));

  return (
    <>
      <PageHeader
        title="Чемпионы"
        subtitle="Нажми на чемпа — сборка, руны и матчапы. Цифра в иконке — винрейт (Алмаз+)."
        meta={`WR Алмаз+ · ${DATA_DATE}`}
      />
      <div className="sticky top-[var(--sticky-top)] z-[6]">
        <div className="surface rounded-lg p-1 shadow-raised">
          <RoleChips role={role} setRole={setRole} counts={counts} />
        </div>
      </div>
      <Card>
        <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-[repeat(auto-fill,minmax(84px,1fr))] sm:gap-2">
          {list.map((c) => (
            <a
              key={c.id}
              href={`#champion-${c.id}`}
              className="flex min-w-0 flex-col items-center gap-1 rounded-md p-0.5 text-center sm:p-1.5"
            >
              <span className="relative block w-full max-w-[64px] overflow-hidden rounded-md" data-zoom="">
                <ChampTile id={c.id} />
                {wr[c.id] != null && (
                  <span
                    className={cn(
                      "tnum absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent pb-0.5 pt-2 text-center text-[10px] font-bold leading-none",
                      wr[c.id] >= 52 ? "text-good" : wr[c.id] < 48 ? "text-bad" : "text-white",
                    )}
                  >
                    {wr[c.id].toFixed(1)}
                  </span>
                )}
              </span>
              <span className="line-clamp-2 h-8 w-full text-[11px] leading-4 text-txt-2">{c.ru}</span>
            </a>
          ))}
        </div>
      </Card>
      <FeedAd />
    </>
  );
}
