// Champion page → «Сборка» tab: guide build (items), runes & spells, skill order grid.
// Source: index.html tool-lines 1713–1714.
import { useState } from "react";
import { cn } from "@/lib/utils"; // min: E
import { Panel } from "@/components/Panel"; // min: q
import { GameIcon } from "@/components/GameIcon"; // min: be
import { WinRateValue } from "@/components/WinRateValue"; // min: Lt
import { ROLE_LABEL } from "@/data/roles"; // min: Ha
import { ITEM_BY_EN, ROLE_BY_RU } from "@/data/calcLookups"; // min: Nx, Hx
import { EmptyCard, Footnote, formatIsoDate } from "./shared"; // min: Lr, E5, M5 (app-1715-1745)

// min: Jx — summoner spell key → RU
const SPELL_RU: Record<string, string> = {
  flash: "Скачок",
  ignite: "Воспламенение",
  smite: "Кара",
  teleport: "Телепорт",
  heal: "Исцеление",
  exhaust: "Изнурение",
  barrier: "Барьер",
  cleanse: "Очищение",
  ghost: "Призрак",
};

interface Named { en: string; ru?: string }

// min: Rs
const displayName = (e: Named) => e.ru ?? e.en;

interface Guide {
  patch: string;
  date: string;
  role?: string; // RU role, e.g. "Мид"
  builds: Array<{ items: { starting?: Named[]; core?: Named[]; boots?: Named[]; finalBuild?: Named[] } }>;
  runes: Named[];
  spells: Array<{ combo: string; wr: number; pr: number }>;
  skillOrder: Array<{ ability: string; levels: number[] }>;
}

// min: Qx
export function BuildTab({ g: e, role: a, go: n }: { g?: Guide; role?: string; go: (route: string) => void }) {
  if (!e || !e.builds.length) return <EmptyCard title="Сборка" text="Для этого чемпа в гайдах пока нет сборки." />;
  const t = e.builds[0].items,
    s = e.role ? ROLE_BY_RU[e.role] : void 0;
  return (
    <>
      <Footnote>
        Сборка из гайда · патч {e.patch} · {formatIsoDate(e.date)}
        {s && a && s !== a ? (
          <>
            {" · "}
            <b className="text-txt">сборка для роли «{ROLE_LABEL[s]}»</b> — под «{ROLE_LABEL[a]}» отдельной нет
          </>
        ) : null}
      </Footnote>
      <Panel title="Предметы">
        <div className="flex flex-col gap-5">
          <div className="grid grid-cols-[auto_auto] gap-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-5">
            {t.starting && <ItemRow title="Старт" items={t.starting} go={n} />}
            {t.core && <ItemRow title="Ядро — в таком порядке" items={t.core} arrows go={n} />}
            {t.boots && <ItemRow title="Ботинки" items={t.boots} go={n} />}
          </div>
          {t.finalBuild && (
            <div className="border-t border-line pt-4">
              <ItemRow title="Полная сборка" items={t.finalBuild} go={n} />
            </div>
          )}
        </div>
      </Panel>
      <RunesSpells g={e} />
      {e.skillOrder.length > 0 && <SkillOrder order={e.skillOrder} />}
    </>
  );
}

// min: Vx
function RunesSpells({ g: e }: { g: Guide }) {
  const [a, n] = useState(0),
    t = e.runes[a],
    s = [...e.spells].sort((o, i) => i.pr - o.pr).slice(0, 3);
  return (
    <Panel title="Руны и заклинания">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {e.runes.map((o, i) => (
            <button
              key={o.en + i}
              type="button"
              aria-pressed={a === i}
              title={displayName(o)}
              onClick={() => n(i)}
              className={cn(
                "press grid place-items-center rounded-pill p-0.5 transition-transform",
                a === i && "scale-110 ring-2 ring-txt",
              )}
            >
              <GameIcon kind="runes" name={o.en} size={i === 0 ? 48 : 36} round />
            </button>
          ))}
        </div>
        <p className="h-5 truncate text-sm">
          <b>{t ? displayName(t) : ""}</b>
          {a === 0 ? <span className="text-txt-3"> · ключевая руна</span> : null}
        </p>
        <div className="border-t border-line pt-3">
          <span className="text-xs text-txt-3">Заклинания</span>
          <ul className="mt-1.5 grid grid-cols-3 gap-1.5">
            {s.map((o, i) => (
              <li
                key={o.combo}
                className={cn("flex flex-col items-center gap-1 rounded-md p-1.5", i === 0 ? "glass-inset" : "")}
                title={o.combo
                  .split(" + ")
                  .map((l) => SPELL_RU[l] ?? l)
                  .join(" + ")}
              >
                <span className="flex gap-0.5">
                  {o.combo.split(" + ").map((l) => (
                    <GameIcon key={l} kind="spells" name={l} size={32} />
                  ))}
                </span>
                <WinRateValue value={o.wr} className="text-xs" />
                <span className="tnum text-[10px] text-txt-3">{o.pr}% игр</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Panel>
  );
}

// min: zo
function ItemRow({
  title: e,
  items: a,
  arrows: n,
  go: t,
}: {
  title: string;
  items: Named[];
  arrows?: boolean;
  go: (route: string) => void;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span className="text-xs text-txt-3">{e}</span>
      <ol className="flex flex-wrap items-start gap-1.5 sm:gap-2">
        {a.map((s, o) => (
          <li key={s.en + o} className="flex items-start gap-1 sm:gap-2">
            <button
              type="button"
              title={displayName(s)}
              aria-label={displayName(s)}
              onClick={() => {
                const i = ITEM_BY_EN[s.en.split(" - ")[0]];
                i && t(`item-${i.id}`);
              }}
              className="flex flex-col items-center gap-1.5 text-center sm:w-[72px]"
            >
              <span className="block overflow-hidden rounded-md sm:hidden" data-zoom="">
                <GameIcon kind="items" name={s.en} size={44} patch />
              </span>
              <span className="hidden overflow-hidden rounded-md sm:block" data-zoom="">
                <GameIcon kind="items" name={s.en} size={52} patch />
              </span>
              <span className="hidden h-8 text-[11px] leading-4 text-txt-2 sm:line-clamp-2">{displayName(s)}</span>
            </button>
            {n && o < a.length - 1 && (
              <span aria-hidden="true" className="mt-3 text-sm text-txt-3 sm:mt-4">
                ›
              </span>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

// min: Ox
function SkillOrder({ order: e }: { order: Guide["skillOrder"] }) {
  const a = ["Q", "W", "E", "R"],
    n = Array.from({ length: 15 }, (_s, o) => o + 1),
    t = e
      .slice(0, 3)
      .map((s, o) => ({ k: a[o], last: Math.max(...s.levels) }))
      .sort((s, o) => s.last - o.last)
      .map((s) => s.k);
  return (
    <Panel title="Порядок прокачки" subtitle={`Максить: ${t.join(" → ")} · ульта на 5, 9, 13`}>
      <div
        role="table"
        aria-label="Порядок прокачки умений"
        className="grid gap-1"
        style={{ gridTemplateColumns: "28px repeat(15, minmax(0, 1fr))" }}
      >
        <span />
        {n.map((s) => (
          <span key={s} className="tnum text-center text-[10px] text-txt-3 sm:text-xs">
            {s}
          </span>
        ))}
        {e.slice(0, 4).map((s, o) => (
          <SkillOrderRow key={s.ability} k={a[o]} name={s.ability} levels={s.levels} />
        ))}
      </div>
    </Panel>
  );
}

// min: Wx
function SkillOrderRow({ k: e, name: a, levels: n }: { k: string; name: string; levels: number[] }) {
  return (
    <>
      <span title={a} className="grid h-7 place-items-center glass-ctl rounded-sm text-xs font-bold sm:h-8">
        {e}
      </span>
      {Array.from({ length: 15 }, (_t, s) => {
        const o = n.includes(s + 1);
        return (
          <span
            key={s}
            className={cn(
              "grid h-7 place-items-center rounded-sm text-[11px] font-bold sm:h-8",
              o ? (e === "R" ? "bg-gold/80 text-txt-inv" : "bg-txt text-txt-inv") : "glass-ctl",
            )}
          >
            {o ? e : ""}
          </span>
        );
      })}
    </>
  );
}
