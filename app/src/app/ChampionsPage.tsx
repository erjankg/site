// min: US — список чемпионов (#champions) с RoleChips и винрейтом Алмаз+ в иконке.
// min: NS — плитка-портрет чемпа.
import { useMemo, useState } from "react";
import { cn } from "@/lib/utils"; // min: E
import { useIndex } from "@/live/hooks";
import { useLiveTierRows } from "@/live/tierRows";
import { LANE_ROLE, LANES } from "@/live/resolve";
import { Panel as Card } from "@/components/Panel"; // min: q
import { SectionHeader as PageHeader } from "@/components/SectionHeader"; // min: wa
import { RoleFilter as RoleChips, type RoleFilterValue } from "@/tables/RoleFilter"; // min: Ac
import { remember, savedLane } from "@/look/filters";
import { ListTop } from "@/look/list";
import { ChampionIcon as ChampPortrait } from "@/components/ChampionIcon"; // min: Kp
import { FeedAd } from "./AdSlot";
import { fix, nameFit } from "@/look/parts";
import { byLoc, loc, useLang } from "@/i18n";

// min: NS
const ChampTile = ({ id }: { id: string }) => <ChampPortrait id={id} className="rounded-md" />;

export function ChampionsPage() {
  const [role, setRole] = useState<string>(() => LANE_ROLE[savedLane() ?? "Baron"]);
  // Список и роли — из живого index.json; ключ чемпа = nameEN (иконка и ссылка #champion-<nameEN>).
  const index = useIndex();
  const live = useLiveTierRows("diamond_plus");
  const lang = useLang();
  const CHAMPIONS = useMemo(
    () =>
      (index.data?.champions ?? [])
        .map((c) => ({ id: c.nameEN, en: c.nameEN, ru: c.nameRU || c.nameEN, roles: c.roles.map((r) => LANE_ROLE[r]) as string[] }))
        .sort(byLoc),
    [index.data, lang],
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
      <div>
      <ListTop>
        <RoleChips
          role={role as RoleFilterValue}
          setRole={(r) => {
            setRole(r);
            const l = LANES.find((x) => x.role === r);
            if (l) remember({ lane: l.key });
          }}
          counts={counts}
        />
      </ListTop>
      <Card className="nw-body">
        {(index.loading || index.error) && (
          <p className={cn("mb-2 text-sm", index.error ? "text-bad" : "text-txt-3")}>
            {index.error ? "Не удалось загрузить список чемпионов. Обнови страницу чуть позже." : "Загружаю чемпионов…"}
          </p>
        )}
        {/* Сетка сама подстраивается под ширину: чем шире экран, тем больше чемпов в строке. */}
        <div data-champ-grid="" className="grid grid-cols-[repeat(auto-fill,minmax(56px,1fr))] gap-1.5 sm:grid-cols-[repeat(auto-fill,minmax(72px,1fr))] sm:gap-2 lg:grid-cols-[repeat(auto-fill,minmax(84px,1fr))]">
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
                      "tnum absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/80 to-transparent pb-1 pt-4 text-center text-xs font-bold leading-none [text-shadow:0_1px_2px_rgb(0_0_0/0.95)] lg:pt-5 lg:text-[13px]",
                      // > 51 — зелёный, 49–51 — жёлтый, < 49 — красный
                      wr[c.id] > 51 ? "text-good" : wr[c.id] < 49 ? "text-bad" : "text-gold",
                    )}
                  >
                    {fix(wr[c.id], 1)}
                  </span>
                )}
              </span>
              <span data-name={nameFit(loc(c))} className="line-clamp-2 h-8 w-full text-xs leading-4 text-txt-2">{loc(c)}</span>
            </a>
          ))}
        </div>
      </Card>
      </div>
      <FeedAd />
    </>
  );
}
