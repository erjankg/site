// min: ix — "Мета" mode of the tier-lists page
import { LoadFail } from "@/components/LoadFail";
import { useMemo, useState } from "react";
import { cn } from "@/lib/utils"; // min: E
import { Panel as Card } from "@/components/Panel"; // min: q
import { ChampAvatar as ChampIcon } from "@/components/ChampAvatar"; // min: Ie
import { WinRateValue as WinRate } from "@/components/WinRateValue"; // min: Lt
import { LANE_ROLE } from "@/live/resolve";
import { useLiveTierRows, LOW_SAMPLE_PR as LOW_PICK_RATE } from "@/live/tierRows";
import type { TRank, TRole } from "@/live/types";
import { TIERS } from "@/data/tiers"; // min: Ht, h5
import { TierDeltaBadge } from "./TierDeltaBadge"; // min: Ed
import { TierRows, TierRow } from "./TierRows"; // min: bc, wc
import { fix } from "@/look/parts";
import { remember, savedLane, savedRank } from "@/look/filters";
import { LaneRankRow, ListTop } from "@/look/list";
import { loc } from "@/i18n";

export function MetaTierList({ go }: { go: (route: string) => void }) {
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

  return (
    <div>
      <ListTop>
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
        {live.error ? <LoadFail inline /> : live.loading && <p className="mb-2 text-sm text-txt-3">Загружаю рейтинг…</p>}
        <TierRows>
          {TIERS.map((c) => {
            const m = rows.filter((u) => u.tier === c).sort((u, h) => h.wr - u.wr);
            return (
              <TierRow key={c} tier={c} count={m.length}>
                {m.length ? (
                  m.map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      // ПК: навёл — цифры; нажал (где угодно) — страница чемпиона
                      title={`${loc(u)} · винрейт ${fix(u.wr)}% · пик ${fix(u.pr)}% · бан ${fix(u.br)}%${u.pr < LOW_PICK_RATE ? " · мало игр, неточно" : ""}`}
                      onClick={() => go(`hero-${u.heroId}:wr`)}
                      className={cn("relative flex w-14 flex-col items-center gap-1 lg:w-[68px]", u.pr < LOW_PICK_RATE && "opacity-40")}
                    >
                      {/* как на вкладке «Чемпионы»: картинка приближается внутри рамки, сама иконка не растёт, без белой обводки */}
                      <span data-zoom="" className="block overflow-hidden rounded-md lg:[&_img]:!size-16">
                        <ChampIcon id={u.id} size={48} />
                      </span>
                      <TierDeltaBadge r={u} className="absolute -right-0.5 -top-1" />
                      <WinRate value={u.wr} className="text-xs" />
                    </button>
                  ))
                ) : (
                  <span className="py-3 text-sm text-txt-3">—</span>
                )}
              </TierRow>
            );
          })}
        </TierRows>
        {live.date && <p className="mt-3 text-xs text-txt-3">Данные Tencent от {live.date}. Тир учитывает винрейт, пик и бан — поэтому и с винрейтом 48% можно стоять высоко. Серым — мало игр, цифры неточные.</p>}
      </Card>
    </div>
  );
}
