// Champion page (#champion-<id>[:tab]): header, sticky tab bar with back icon, role/rank pickers,
// 4 metrics with deltas, tab-bar position/style toggles, tab content + "По рангам" aside.
// Source: index.html tool-lines 1711–1713.
import { useMemo, useState, type ReactNode } from "react";
import { BookOpen, ChartColumn, Package, ScrollText, Sparkles, Star, Swords } from "lucide-react"; // min: C2, Jp, Wp, Yp, Dt, sw, Ka
import { cn } from "@/lib/utils"; // min: E
import { Button } from "@/components/ui/button"; // min: Z
import { Panel } from "@/components/Panel"; // min: q
import { EmptyState } from "@/components/EmptyState"; // min: bl
import { SegmentedControl } from "@/components/SegmentedControl"; // min: Xe
import { MineBadge } from "@/components/MineBadge";
import { TierBadge } from "@/components/TierBadge"; // min: Qt
import { WinRateValue } from "@/components/WinRateValue"; // min: Lt
import { RoleIcon } from "@/components/RoleIcon"; // min: qa
import { ChampAvatar } from "@/components/ChampAvatar"; // min: Ie
import { PatchBadge } from "@/components/PatchBadge"; // min: Ir
import { openCompare } from "@/lib/compareBus";
import { CompareButton } from "@/components/compare/CompareHost";
import { BackLink } from "@/components/BackLink"; // min: kc
import { rankOption } from "@/components/rankOption"; // min: gc
import { useLocalStorageString } from "@/hooks/useLocalStorageString"; // min: Rd
import { CHAMPION_BY_ID } from "@/data/champions"; // min: Se
import { ROLE_LABEL } from "@/data/roles"; // min: Ha
import { RANKS, getWinrateRows as tierRows, PREV_SNAPSHOT_LABEL as PREV_SNAPSHOT_DATE } from "@/data/winrates"; // min: Cr, po, _s
import { patchLog as patch73 } from "@/data/patch73"; // min: Ca
import { getPatchChange, CHANGE_TYPE_LABEL } from "@/lib/patchLookup"; // min: zp, Ks
import { CHAMP_DETAILS } from "@/data/calcLookups"; // min: Gx
import { PatchLine } from "@/components/PatchLine"; // min: R5
import { BeforeAfterModal } from "@/components/BeforeAfterModal"; // min: B5
import { EmptyCard } from "./shared"; // min: Lr
import { AbilitiesTab } from "./AbilitiesTab"; // min: qx
import { StatsTab } from "./StatsTab"; // min: n8
import { CountersTab } from "./CountersTab"; // min: t8
import { BuildTab } from "./BuildTab"; // min: Qx
import { RanksPanel } from "./RanksPanel"; // min: Ux

type Tab = "build" | "abilities" | "overview" | "counters" | "guides" | "patches";

interface Props {
  id: string;
  tab?: string;
  onTab: (t: Tab) => void;
  onBack: () => void;
  go: (route: string) => void;
  fav: boolean;
  onFav: () => void;
}

// min: jx
export function ChampionPage({ id: e, tab: a, onTab: n, onBack: t, go: s, fav: o, onFav: i }: Props) {
  const l = CHAMPION_BY_ID[e],
    d: any = (CHAMP_DETAILS as any)[e] ?? {},
    p = getPatchChange("champions", e),
    [c, m] = useState(!1),
    [u, h] = useState("diamond_plus"),
    w = useMemo(() => tierRows(u).filter((B) => B.id === e), [u, e]),
    f = useMemo(() => {
      const B = [...w].sort((H, J) => J.pr - H.pr).map((H) => H.role);
      return B.length ? B : l?.roles ?? [];
    }, [w, l]),
    [v, A] = useState<string | null>(null),
    g = v && f.includes(v) ? v : f[0],
    k = w.find((B) => B.role === g),
    y = (["build", "abilities", "overview", "counters", "guides", "patches"].includes(a ?? "") ? a : "build") as Tab,
    [S, x] = useLocalStorageString("wr-ctab-pos", "top"),
    [P, M] = useLocalStorageString("wr-ctab-style", "icons");

  if (!l) return <EmptyState title="Чемпион не найден" action={<Button onClick={t}>Назад</Button>} />;

  const N = [
    { value: "build", label: "Сборка", icon: Package },
    { value: "abilities", label: "Умения", icon: Sparkles },
    { value: "overview", label: "Статы", icon: ChartColumn },
    { value: "counters", label: "Контры", icon: Swords },
    { value: "guides", label: "Гайды", icon: BookOpen },
    { value: "patches", label: "Патчи", icon: ScrollText },
  ] as const;

  const C = (
    <div className="sticky top-[var(--sticky-top)] z-[7] flex flex-col gap-1">
      <div className="flex items-stretch gap-1.5">
        <BackLink icon fallback="Чемпионы" onFallback={t} />
        <div
          role="tablist"
          aria-label="Раздел чемпиона"
          data-tabs-var=""
          className="surface relative grid min-w-0 flex-1 grid-cols-6 gap-0.5 rounded-lg p-1 shadow-raised sm:max-w-3xl"
        >
          <MineBadge n={2} abs />
          {N.map((B) => {
            const H = y === B.value,
              J = B.icon;
            return (
              <button
                key={B.value}
                type="button"
                role="tab"
                aria-selected={H}
                onClick={() => n(B.value)}
                className={cn(
                  "press flex min-w-0 items-center justify-center rounded-[calc(var(--r-md)-4px)] [--press-r:calc(var(--r-md)-4px)]",
                  P === "icons"
                    ? "h-9 flex-col gap-0 text-[10px] leading-none sm:h-10 sm:flex-row sm:gap-1.5 sm:text-sm"
                    : "h-9 px-0.5 text-[11.5px] font-medium sm:text-sm",
                  H ? "bg-txt text-txt-inv" : "text-txt-2 hover:text-txt",
                )}
              >
                {P === "icons" && <J className="size-4 shrink-0" strokeWidth={H ? 2.2 : 1.75} />}
                <span className="max-w-full truncate">{B.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <>
      <Panel>
        <div className="flex flex-col gap-4">
          <div className="flex items-start gap-3 sm:gap-4">
            <ChampAvatar id={e} size={64} className="sm:hidden" />
            <span className="hidden sm:block">
              <ChampAvatar id={e} size={64} className="!size-20" />
            </span>
            <div className="min-w-0 flex-1">
              <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">{l.ru}</h1>
              {d.qual && <p className="text-base text-txt-3">{difficultyLabel(d.qual.difficult)}</p>}
              {p && (
                <a
                  href={`#champion-${e}:patches`}
                  className="mt-1 flex min-w-0 items-center gap-1.5 text-sm text-txt-2 hover:text-txt"
                >
                  <PatchBadge type={p.type} patch={p.patch} size={16} entity={{ kind: "champions", key: e }} />
                  <span className="truncate">
                    {CHANGE_TYPE_LABEL[p.type]} в {p.patch}: {p.summary_ru.replace(/^[\d.a-z]+:\s*/, "")}
                  </span>
                </a>
              )}
              {d.tags && d.tags.length > 0 && (
                <ul className="mt-2 hidden flex-wrap gap-1.5 sm:flex">
                  {d.tags.slice(0, 6).map((B: string) => (
                    <li key={B} className="glass-ctl rounded-sm px-2 py-0.5 text-xs text-txt-2">
                      {B}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <CompareButton kind="champions" keyName={e} />
            <Button
              variant="secondary"
              size="icon"
              aria-pressed={o}
              aria-label={o ? "Убрать из избранного" : "В избранное"}
              title={o ? "Убрать из избранного" : "В избранное"}
              onClick={i}
            >
              <Star className={cn(o && "fill-gold text-gold")} />
            </Button>
          </div>
        </div>
      </Panel>

      {S === "top" && C}

      <Panel>
        <div className="flex flex-col gap-3">
          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            {f.length > 1 ? (
              <SegmentedControl
                fullWidth
                label="Роль"
                value={g}
                onChange={A}
                options={f.map((B: string) => ({ value: B, label: ROLE_LABEL[B], icon: <RoleIcon role={B} /> }))}
              />
            ) : (
              <div className="flex h-11 items-center gap-2 text-txt-2">
                {g && (
                  <>
                    <RoleIcon role={g} />
                    {ROLE_LABEL[g]} — единственная роль
                  </>
                )}
              </div>
            )}
            <SegmentedControl fullWidth label="Ранг" value={u} onChange={h} options={RANKS.map(rankOption)} />
          </div>
          <dl data-metrics="" className="grid grid-cols-4 gap-1.5 sm:gap-2">
            <Metric label="Тир">
              {k ? <TierBadge tier={k.tier} size="sm" /> : "—"}
              {k && k.prevTier && k.prevTier !== k.tier && <TierMove from={k.prevTier} to={k.tier} />}
            </Metric>
            <Metric
              label={
                <>
                  <span className="sm:hidden">WR</span>
                  <span className="hidden sm:inline">Винрейт</span>
                </>
              }
              delta={k ? metricDelta(k.wr, k.prevWr) : null}
            >
              {k ? <WinRateValue value={k.wr} className="font-display text-lg sm:text-2xl" /> : "—"}
            </Metric>
            <Metric
              label={
                <>
                  <span className="sm:hidden">Пик</span>
                  <span className="hidden sm:inline">Пикрейт</span>
                </>
              }
              delta={k ? metricDelta(k.pr, k.prevPr) : null}
            >
              <span className="tnum font-display text-lg sm:text-2xl">{k ? `${k.pr}%` : "—"}</span>
            </Metric>
            <Metric
              label={
                <>
                  <span className="sm:hidden">Бан</span>
                  <span className="hidden sm:inline">Банрейт</span>
                </>
              }
              delta={k ? metricDelta(k.br, k.prevBr) : null}
              invert
            >
              <span className="tnum font-display text-lg sm:text-2xl">{k ? `${k.br}%` : "—"}</span>
            </Metric>
          </dl>
          {!k && (
            <p className="text-sm text-txt-3">
              Нет статистики для этой роли в ранге «{RANKS.find((B) => B.key === u)?.label}».
            </p>
          )}
        </div>
      </Panel>

      {S === "below" && C}

      <div className="-mt-3 flex items-center gap-1.5 text-xs text-txt-3 [&_[role=radiogroup]]:h-8 [&_button]:!h-7 [&_button]:!px-2 [&_button]:!text-xs">
        <span className="shrink-0">Вкладки:</span>
        <SegmentedControl
          size="sm"
          label="Где вкладки"
          value={S}
          onChange={x}
          options={[
            { value: "top", label: "Под именем" },
            { value: "below", label: "Под цифрами" },
          ]}
        />
        <SegmentedControl
          size="sm"
          label="Вид вкладок"
          value={P}
          onChange={M}
          options={[
            { value: "icons", label: "Иконки" },
            { value: "text", label: "Текст" },
          ]}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-6">
          {y === "build" && <BuildTab g={d.guide} role={g} go={s} />}
          {y === "abilities" && <AbilitiesTab id={e} abilities={d.abilities} lean={d.lean} />}
          {y === "overview" && <StatsTab id={e} role={g} qual={d.qual} tags={d.tags} />}
          {y === "counters" && <CountersTab data={d} role={g} go={s} />}
          {y === "guides" && (
            <EmptyCard
              title="Гайды"
              text="Текстовые гайды: план игры по стадиям, комбо, советы против популярных контрпиков. Появятся, когда будет кто писать (ты или инфлюенсеры через админку)."
            />
          )}
          {y === "patches" &&
            (p ? (
              <Panel
                title={`Изменения в ${patch73.range[0]}–${patch73.range[1]}`}
                subtitle="Из официальных патчноутов Riot. История старых патчей подключится позже."
              >
                <div className="mb-3 flex items-center gap-2">
                  <PatchBadge type={p.type} patch={p.patch} size={20} entity={{ kind: "champions", key: e }} />
                  <b>{CHANGE_TYPE_LABEL[p.type]}</b>
                  <span className="text-txt-3">· последнее в {p.patch}</span>
                </div>
                <ul className="flex flex-col gap-1.5">
                  {p.details.map((B: string) => (
                    <li key={B} className="glass-inset rounded-md px-3 py-2 text-base">
                      <PatchLine d={B} />
                    </li>
                  ))}
                </ul>
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  {p.details.some((B: string) => B.includes("→")) && (
                    <Button variant="secondary" size="sm" onClick={() => openCompare({ kind: "champions", key: e }, "patch")}>
                      Сравнить до и после
                    </Button>
                  )}
                  <a
                    href={p.source}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm text-txt-3 underline underline-offset-4"
                  >
                    Патчноут Riot
                  </a>
                </div>
                {c && (
                  <BeforeAfterModal
                    title={l?.ru ?? e}
                    details={p.details}
                    onClose={() => m(!1)}
                    onCalc={() => {
                      m(!1), s("calc");
                    }}
                  />
                )}
              </Panel>
            ) : (
              <EmptyCard
                title="История по патчам"
                text={`В патчах ${patch73.range[0]}–${patch73.range[1]} этого чемпиона не меняли.`}
              />
            ))}
        </div>
        <aside className="flex flex-col gap-6">
          <RanksPanel id={e} role={g} go={s} />
        </aside>
      </div>
    </>
  );
}

// min: zx
function difficultyLabel(e: number) {
  return e === 3 ? "сложный" : e === 2 ? "средней сложности" : e === 1 ? "простой" : "";
}

// min: o0 — delta vs previous snapshot, 1 decimal
const metricDelta = (e: number, a?: number | null) => (a == null ? null : Math.round((e - a) * 10) / 10);

// min: jo
function Metric({
  label: e,
  children: a,
  className: n,
  delta: t,
  invert: s,
}: {
  label: ReactNode;
  children: ReactNode;
  className?: string;
  delta?: number | null;
  invert?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex h-[64px] min-w-0 flex-col justify-between rounded-lg glass-inset px-2 py-2 sm:h-[76px] sm:px-3 sm:py-2.5",
        n,
      )}
    >
      <dt className="flex min-w-0 items-center justify-between gap-1 text-[11px] text-txt-3 sm:text-xs">
        <span className="truncate">{e}</span>
        {t != null && t !== 0 && (
          <span
            title={`Со снимка ${PREV_SNAPSHOT_DATE}`}
            className={cn("tnum shrink-0 font-semibold", s ? "text-txt-3" : t > 0 ? "text-good" : "text-bad")}
          >
            {t > 0 ? "▲" : "▼"}
            {Math.abs(t)}
          </span>
        )}
      </dt>
      <dd className="flex min-w-0 items-center gap-1 whitespace-nowrap">{a}</dd>
    </div>
  );
}

// min: Xx
function TierMove({ from: e, to: a }: { from: string; to: string }) {
  const n = ["S+", "S", "A", "B", "C", "D"],
    t = n.indexOf(a) < n.indexOf(e);
  return (
    <span
      title={`Было ${e} (снимок ${PREV_SNAPSHOT_DATE})`}
      className={cn("text-[11px] font-semibold !text-[11px]", t ? "text-good" : "text-bad")}
    >
      {t ? "▲" : "▼"}
      {e}
    </span>
  );
}
