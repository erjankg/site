// min: ix — "Мета" mode of the tier-lists page
import { useMemo, useState } from "react";
import { cn } from "@/lib/utils"; // min: E
import { Panel as Card } from "@/components/Panel"; // min: q
import { ChampAvatar as ChampIcon } from "@/components/ChampAvatar"; // min: Ie
import { TierBadge } from "@/components/TierBadge"; // min: Qt
import { WinRateValue as WinRate } from "@/components/WinRateValue"; // min: Lt
import { LANE_ROLE } from "@/live/resolve";
import { useLiveTierRows, LOW_SAMPLE_PR as LOW_PICK_RATE, type LiveTierRow } from "@/live/tierRows";
import { useBuilds, useMap } from "@/live/hooks";
import type { TRank, TRole } from "@/live/types";
import { TIERS } from "@/data/tiers"; // min: Ht, h5
import { TierDeltaBadge } from "./TierDeltaBadge"; // min: Ed
import { TierRows, TierRow } from "./TierRows"; // min: bc, wc
import { BuildPreview } from "./BuildPreview"; // min: lx
import { TierListRow } from "./TierListRow"; // min: dx
import { fix } from "@/look/parts";
import { remember, savedLane, savedRank } from "@/look/filters";
import { LaneRankRow, ListTop } from "@/look/list";
import { loc } from "@/i18n";

export function MetaTierList({ view: e }: { view: string }) {
  const [rank, setRank] = useState<TRank>(() => savedRank() ?? "diamond_plus");
  const [lane, setLane] = useState<TRole>(() => savedLane() ?? "Baron");
  const role: string = LANE_ROLE[lane];
  const live = useLiveTierRows(rank);
  const rows = useMemo(() => live.rows.filter((c) => c.role === role), [live.rows, role]);
  // Кнопки ролей — иконка и число чемпов (как на «Винрейте»)
  const laneCount = useMemo(() => {
    const m: Record<string, number> = {};
    for (const c of live.rows) m[c.lane] = (m[c.lane] ?? 0) + 1;
    return m;
  }, [live.rows]);
  const builds = useBuilds();
  const tmap = useMap();
  // Для «Все ранги» сборок нет — берём Алмаз+.
  const buildOf = (u: LiveTierRow) =>
    builds.data?.builds[`${u.heroId}|${u.lane}|${rank === "all" ? "diamond_plus" : rank}`] ?? null;
  const [selId, setSelId] = useState<string | null>(null);
  const d = rows.find((c) => c.id === selId) ?? null;

  return (
    <>
      <div>
      <ListTop
        head={
          // Выбранный чемп — строкой под фильтром: остаётся на виду, пока листаешь
          d && (
            <div className="nw-top-pick">
              <ChampIcon id={d.id} size={40} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <b className="truncate">{loc(d)}</b>
                  <TierBadge tier={d.tier} size="sm" />
                  <TierDeltaBadge r={d} />
                </span>
                <span className="tnum flex gap-3 text-xs text-txt-2">
                  <span>
                    WR <WinRate value={d.wr} className="text-xs" />
                  </span>
                  <span>Пик {fix(d.pr, 1)}%</span>
                  <span>Бан {fix(d.br, 1)}%</span>
                </span>
              </span>
              <BuildPreview build={buildOf(d)} map={tmap.data} />
            </div>
          )
        }
      >
        <LaneRankRow
          lane={lane}
          onLane={(l) => {
            setLane(l);
            remember({ lane: l });
          }}
          count={laneCount}
          rank={rank}
          onRank={(r) => {
            setRank(r);
            remember({ rank: r });
          }}
        />
      </ListTop>
      <Card className="nw-body">
        {/* Откуда тир: это не наш расчёт, а «сила чемпиона» из официального приложения Tencent */}
        <p data-src="" className="mb-2 inline-flex items-center gap-1.5 rounded-md bg-gold/15 px-2.5 py-1 text-xs font-semibold text-gold">Тир-лист от Tencent</p>
        {(live.loading || live.error) && (
          <p className={cn("mb-2 text-sm", live.error ? "text-bad" : "text-txt-3")}>
            {live.error ? "Не удалось загрузить рейтинг. Обнови страницу чуть позже." : "Загружаю рейтинг…"}
          </p>
        )}
        <TierRows>
          {TIERS.map((c) => {
            const m = rows.filter((u) => u.tier === c).sort((u, h) => h.wr - u.wr);
            return (
              <TierRow key={c} tier={c} count={m.length}>
                {m.length ? (
                  e === "grid" ? (
                    m.map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        aria-pressed={selId === u.id}
                        title={`${loc(u)} · ${u.wr.toFixed(1)}%${u.pr < LOW_PICK_RATE ? " · мало игр, неточно" : ""}`}
                        onClick={() => setSelId(selId === u.id ? null : u.id)}
                        className={cn(
                          "relative flex w-14 flex-col items-center gap-1 lg:w-[68px]",
                          u.pr < LOW_PICK_RATE && selId !== u.id && "opacity-40",
                        )}
                      >
                        {/* как на вкладке «Чемпионы»: картинка приближается внутри рамки, сама иконка не растёт, без белой обводки */}
                        <span
                          data-zoom=""
                          className={cn("block overflow-hidden rounded-md lg:[&_img]:!size-16", selId === u.id && "[&_img]:![transform:translateZ(0)_scale(1.2)]")}
                        >
                          <ChampIcon id={u.id} size={48} />
                        </span>
                        <TierDeltaBadge r={u} className="absolute -right-0.5 -top-1" />
                        <WinRate value={u.wr} className="text-xs" />
                      </button>
                    ))
                  ) : (
                    <div className="flex w-full flex-col">
                      {m.map((u) => (
                        <TierListRow
                          key={u.id}
                          r={u}
                          sel={selId === u.id}
                          onSel={() => setSelId(selId === u.id ? null : u.id)}
                          build={buildOf(u)}
                          map={tmap.data}
                        />
                      ))}
                    </div>
                  )
                ) : (
                  <span className="py-3 text-sm text-txt-3">—</span>
                )}
              </TierRow>
            );
          })}
        </TierRows>
        {live.date && <p className="mt-3 text-xs text-txt-3">Данные Tencent от {live.date}. Тир учитывает винрейт, пик и бан — поэтому и с винрейтом 48% можно стоять высоко. Серым — мало игр, цифры неточные. Сборка — лучшая по данным{rank === "all" ? " Алмаз+" : ""}.</p>}
      </Card>
      </div>
    </>
  );
}
