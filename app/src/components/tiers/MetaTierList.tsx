// min: ix — "Мета" mode of the tier-lists page
import { useMemo, useState } from "react";
import { cn } from "@/lib/utils"; // min: E
import { Panel as Card } from "@/components/Panel"; // min: q
import { SegmentedControl as Segmented } from "@/components/SegmentedControl"; // min: Xe
import { RoleIcon } from "@/components/RoleIcon"; // min: qa
import { ChampAvatar as ChampIcon } from "@/components/ChampAvatar"; // min: Ie
import { TierBadge } from "@/components/TierBadge"; // min: Qt
import { WinRateValue as WinRate } from "@/components/WinRateValue"; // min: Lt
import { ROLES } from "@/data/roles"; // min: dt
import { RANKS } from "@/live/resolve";
import { useLiveTierRows, LOW_SAMPLE_PR as LOW_PICK_RATE, type LiveTierRow } from "@/live/tierRows";
import { useBuilds, useMap } from "@/live/hooks";
import type { TRank } from "@/live/types";
import { rankOption } from "@/components/rankOption"; // min: Cr, gc, po, _s, yr
import { TIERS } from "@/data/tiers"; // min: Ht, h5
import { TierDeltaBadge } from "./TierDeltaBadge"; // min: Ed
import { TierRows, TierRow } from "./TierRows"; // min: bc, wc
import { BuildPreview } from "./BuildPreview"; // min: lx
import { TierListRow } from "./TierListRow"; // min: dx
import { useNew } from "@/look/look";
import { fix } from "@/look/parts";
import { loc } from "@/i18n";

export function MetaTierList({ view: e }: { view: string }) {
  const nw = useNew(); // «Новый вид» — только в макете
  const [rank, setRank] = useState<TRank>("diamond_plus");
  const [role, setRole] = useState("mid");
  const live = useLiveTierRows(rank);
  const rows = useMemo(() => live.rows.filter((c) => c.role === role), [live.rows, role]);
  // Кнопки ролей — иконка и число чемпов (как на «Винрейте»)
  const roleCount = useMemo(() => {
    const m: Record<string, number> = {};
    for (const c of live.rows) m[c.role] = (m[c.role] ?? 0) + 1;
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
      <div className="grid gap-2 md:grid-cols-[auto_minmax(0,1fr)] md:items-center">
        <Segmented
          fullWidth={nw}
          className={nw ? "md:w-max" : undefined}
          label="Роль"
          value={role}
          onChange={setRole}
          options={ROLES.map((c) => ({
            value: c.key,
            label: (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <RoleIcon role={c.key} />
                  <span className="hidden xl:inline">{c.label}</span>
                  {roleCount[c.key] != null && <span className="tnum text-sm opacity-70">{roleCount[c.key]}</span>}
                </span>
              </>
            ),
            ariaLabel: c.label,
          }))}
        />
        <Segmented fullWidth className={nw ? "md:max-w-[440px]" : undefined} label="Ранг" value={rank} onChange={(v) => setRank(v as TRank)} options={RANKS.map(rankOption)} />
      </div>
      {/* Полоса выбранного чемпа — только когда чемп выбран (пустое поле-подсказку убрали по просьбе владельца) */}
      {d && (
      <div className="sticky top-[var(--sticky-top)] z-[6]">
        <div data-float="" className="surface flex h-[64px] items-center gap-3 rounded-lg px-3 shadow-raised">
          {d ? (
            <>
              <ChampIcon id={d.id} size={40} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <b className="truncate">{loc(d)}</b>
                  <TierBadge tier={d.tier} size="sm" />
                  <TierDeltaBadge r={d} />
                </span>
                <span className="tnum flex gap-3 text-xs text-txt-3">
                  <span>
                    WR <WinRate value={d.wr} className="text-xs" />
                  </span>
                  <span>{nw ? `Пик ${fix(d.pr, 1)}` : `пик ${d.pr}`}%</span>
                  <span>{nw ? `Бан ${fix(d.br, 1)}` : `бан ${d.br}`}%</span>
                </span>
              </span>
              <BuildPreview build={buildOf(d)} map={tmap.data} />
            </>
          ) : (
            null
          )}
        </div>
      </div>
      )}
      <Card>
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
    </>
  );
}
