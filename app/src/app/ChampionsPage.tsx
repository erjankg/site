// min: US — список чемпионов (#champions) с RoleChips и винрейтом Алмаз+ в иконке.
// min: NS — плитка-портрет чемпа.
import { useMemo, useState } from "react";
import { cn } from "@/lib/utils"; // min: E
import { useIndex } from "@/live/hooks";
import { useLiveTierRows } from "@/live/tierRows";
import { LANE_ROLE } from "@/live/resolve";
import { Panel as Card } from "@/components/Panel"; // min: q
import { SectionHeader as PageHeader } from "@/components/SectionHeader"; // min: wa
import { RoleFilter as RoleChips } from "@/tables/RoleFilter"; // min: Ac
import { ChampionIcon as ChampPortrait } from "@/components/ChampionIcon"; // min: Kp
import { FeedAd } from "./AdSlot";

// min: NS
const ChampTile = ({ id }: { id: string }) => <ChampPortrait id={id} className="rounded-md" />;

export function ChampionsPage() {
  const [role, setRole] = useState<string>("top");
  const [cols, setColsRaw] = useState<number>(() => {
    try {
      return Number(localStorage.getItem("wr-champ-cols")) || 0;
    } catch {
      return 0;
    }
  });
  const setCols = (n: number) => {
    setColsRaw(n);
    try {
      localStorage.setItem("wr-champ-cols", String(n));
    } catch {
      /* не критично */
    }
  };

  // Список и роли — из живого index.json; ключ чемпа = nameEN (иконка и ссылка #champion-<nameEN>).
  const index = useIndex();
  const live = useLiveTierRows("diamond_plus");
  const CHAMPIONS = useMemo(
    () =>
      (index.data?.champions ?? [])
        .map((c) => ({ id: c.nameEN, ru: c.nameRU || c.nameEN, roles: c.roles.map((r) => LANE_ROLE[r]) as string[] }))
        .sort((a, b) => a.ru.localeCompare(b.ru, "ru")),
    [index.data],
  );
  const DATA_DATE = live.date;

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: CHAMPIONS.length };
    for (const ch of CHAMPIONS) for (const r of ch.roles) c[r] = (c[r] ?? 0) + 1;
    return c;
  }, [CHAMPIONS]);

  // Винрейт берём из строки с максимальным пикрейтом (по выбранной роли или по всем)
  const wr = useMemo(() => {
    const out: Record<string, number> = {};
    const bestPr: Record<string, number> = {};
    for (const row of live.rows) {
      if (role !== "all" && row.role !== role) continue;
      if (bestPr[row.id] == null || row.pr > bestPr[row.id]) {
        bestPr[row.id] = row.pr;
        out[row.id] = row.wr;
      }
    }
    return out;
  }, [role, live.rows]);

  const list = role === "all" ? CHAMPIONS : CHAMPIONS.filter((c) => c.roles.includes(role));

  return (
    <>
      <PageHeader
        title="Чемпионы"
        subtitle="Нажми на чемпа — сборка, руны и матчапы. Цифра в иконке — винрейт (Алмаз+)."
        meta={DATA_DATE ? `WR Алмаз+ · данные ${DATA_DATE}` : "WR Алмаз+"}
      />
      <div className="sticky top-[var(--sticky-top)] z-[6]">
        <div className="surface rounded-lg p-1 shadow-raised">
          <RoleChips role={role} setRole={setRole} counts={counts} />
        </div>
      </div>
      <Card>
        {(index.loading || index.error) && (
          <p className={cn("mb-2 text-sm", index.error ? "text-bad" : "text-txt-3")}>
            {index.error ? "Не удалось загрузить список чемпионов. Обнови страницу чуть позже." : "Загружаю чемпионов…"}
          </p>
        )}
        <div className="mb-2 hidden items-center justify-end gap-1 sm:flex" role="radiogroup" aria-label="Сколько в строке">
          <span className="mr-1 text-xs text-txt-3">В строке</span>
          {[0, 6, 7, 8, 10].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={cols === n}
              onClick={() => setCols(n)}
              className={cn("press h-8 min-w-9 rounded-md px-2 text-sm", cols === n ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}
            >
              {n === 0 ? "авто" : n}
            </button>
          ))}
        </div>
        <div
          className={cn(
            "grid grid-cols-5 gap-1.5 sm:gap-2",
            cols ? "sm:[grid-template-columns:repeat(var(--cols),minmax(0,1fr))]" : "sm:grid-cols-[repeat(auto-fill,minmax(84px,1fr))]",
          )}
          style={cols ? ({ "--cols": cols } as React.CSSProperties) : undefined}
        >
          {list.map((c) => (
            <a
              key={c.id}
              href={`#champion-${c.id}`}
              className="flex min-w-0 flex-col items-center gap-1 rounded-md p-0.5 text-center sm:p-1.5"
            >
              <span className="relative block w-full max-w-[64px] overflow-hidden rounded-md sm:max-w-[92px]" data-zoom="">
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
