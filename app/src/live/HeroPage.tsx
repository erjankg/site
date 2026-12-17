// Страница чемпиона на реальных данных (hero-tech/hero_<id>_stats.json).
// Пока: сводка WR/PR/BR по линии и рангу. Полные вкладки (матчапы/дуэты/сборки/…) — следующим заходом.
import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { BackLink } from "@/components/BackLink";
import { ChampAvatar } from "@/components/ChampAvatar";
import { RoleIcon } from "@/components/RoleIcon";
import { TierBadge } from "@/components/TierBadge";
import { useHero } from "./hooks";
import { LANE_LABEL, LANE_ROLE, RANKS, RANK_LABEL, dataDate } from "./resolve";
import type { TRank, TRole } from "./types";

const pct = (n: number | null | undefined) => (n == null ? "—" : n.toFixed(2).replace(/\.?0+$/, "") + "%");

export function HeroPage({ id, go }: { id: string; go: (r: string) => void }) {
  const hero = useHero(id);
  const roles = hero.data?.roles ?? [];

  // Линия по умолчанию — с наибольшим PR (Алмаз+); ранг — diamond_plus.
  const defLane = useMemo<TRole | null>(() => {
    if (!roles.length) return null;
    return [...roles].sort((a, b) => (b.ranks.diamond_plus?.pr ?? b.ranks.all?.pr ?? 0) - (a.ranks.diamond_plus?.pr ?? a.ranks.all?.pr ?? 0))[0].role;
  }, [roles]);
  const [laneSel, setLaneSel] = useState<TRole | null>(null);
  const [rank, setRank] = useState<TRank>("diamond_plus");
  const lane = laneSel ?? defLane;
  const roleObj = roles.find((r) => r.role === lane);
  const rankKeys = roleObj ? (Object.keys(roleObj.ranks) as TRank[]) : [];
  const rk = roleObj?.ranks[rank] ?? (lane ? roleObj?.ranks.all : undefined);

  if (hero.loading) return <p className="py-16 text-center text-sm text-txt-3">Загружаю чемпиона…</p>;
  if (hero.error || !hero.data)
    return (
      <>
        <BackLink fallback="Винрейт" onFallback={() => go("winrate")} />
        <p className="py-16 text-center text-sm text-bad">Не удалось загрузить чемпиона.</p>
      </>
    );

  const name = hero.data.nameEN;
  const srcDate = hero.data.sources?.rankList;

  return (
    <>
      <BackLink fallback="Винрейт" onFallback={() => go("winrate")} />

      <div className="surface flex items-center gap-4 rounded-xl p-4">
        <ChampAvatar id={name} size={72} className="!size-20" />
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">{name}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-txt-2">
            {roles.map((r) => (
              <span key={r.role} className="flex items-center gap-1">
                <RoleIcon role={LANE_ROLE[r.role]} className="size-4" />
                {LANE_LABEL[r.role]}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Линия + ранг */}
      <div className="flex flex-col gap-2">
        <div className="flex gap-1.5">
          {roles.map((r) => (
            <button
              key={r.role}
              type="button"
              onClick={() => setLaneSel(r.role)}
              className={cn("press h-9 rounded-md px-3 text-sm font-semibold", lane === r.role ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}
            >
              {LANE_LABEL[r.role]}
            </button>
          ))}
        </div>
        <div className="scroll-thin -mx-1 flex gap-1.5 overflow-x-auto px-1">
          {RANKS.filter((r) => rankKeys.includes(r.key)).map((r) => (
            <button
              key={r.key}
              type="button"
              onClick={() => setRank(r.key)}
              className={cn("press h-8 shrink-0 rounded-md px-2.5 text-xs font-semibold", rank === r.key ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* Сводка */}
      {rk ? (
        rk.notInRating ? (
          <div className="surface rounded-xl p-4 text-sm text-txt-2">
            Вне рейтинга Tencent на этой линии: WR/PR не публикуются, но матчапы и сборки есть (появятся во вкладках).
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-2">
            {[
              { k: "Винрейт", v: pct(rk.wr), big: true },
              { k: "Пикрейт", v: pct(rk.pr) },
              { k: "Бан", v: pct(rk.br) },
              { k: "Тир", v: rk.tier ?? "—", tier: rk.tier },
            ].map((s) => (
              <div key={s.k} className="surface flex flex-col items-center gap-1 rounded-lg p-3 text-center">
                <span className="caps text-[10px] text-txt-3">{s.k}</span>
                {s.tier ? <TierBadge tier={s.tier} /> : <span className={cn("tnum font-extrabold", s.big ? "text-xl text-good" : "text-lg")}>{s.v}</span>}
              </div>
            ))}
          </div>
        )
      ) : (
        <p className="text-sm text-txt-3">Мало данных на этой линии.</p>
      )}

      <p className="text-[11px] text-txt-3">Данные от {dataDate(srcDate)} · {lane ? LANE_LABEL[lane] : ""} · {RANK_LABEL[rank]}</p>

      <div className="surface rounded-xl p-4 text-sm text-txt-2">
        Матчапы, дуэты, сборки (связки предметов, ботинки, руны, заклинания), рекомендуемая сборка и «как меняется по рангам» —
        подключаю следующим заходом.
      </div>
    </>
  );
}
