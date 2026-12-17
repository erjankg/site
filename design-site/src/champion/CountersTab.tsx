// Champion page → «Контры» tab: matchup winrates (Diamond+, guides) + wildriftcounter editorial lists.
// Source: index.html line 1715.
import { cn } from "@/lib/utils"; // min: E
// External (outside 1715–1745):
//   Em  — normalizeLane(laneName) → role key
//   Ha  — role labels
//   Vp  — lucide icon (info-like) used in notice + Footnote
//   Ie  — ChampAvatar ({id,size})
//   Se  — champion meta map by id ({ru, roles, ...})
//   q   — Card
import { normalizeLane } from "@/data/calcLookups"; // min: Em
import { ROLE_LABEL as ROLE_LABELS } from "@/data/roles"; // min: Ha
import { Info as NoticeIcon } from "lucide-react"; // min: Vp
import { ChampAvatar } from "@/components/ChampAvatar"; // min: Ie
import { CHAMPION_BY_ID as CHAMPS } from "@/data/champions"; // min: Se
import { Panel as Card } from "@/components/Panel"; // min: q
import { EmptyCard, formatIsoDate } from "./shared"; // min: Lr, M5

// min: t8
export function CountersTab({ data, role, go }: { data: any; role?: string; go: (route: string) => void }) {
  const matchup = data.guide?.matchups.find((l: any) => normalizeLane(l.lane) === role);
  const editorial = data.counters
    ? (Object.entries(data.counters).find(([l]) => normalizeLane(l) === role)?.[1] as any)
    : undefined;
  return (
    <>
      <div className="flex items-start gap-3 rounded-lg border border-dashed border-line-strong p-3 text-sm text-txt-2">
        <NoticeIcon className="mt-0.5 size-4 shrink-0" />
        <span>
          Контрпики ещё дорабатываются. Сейчас показано то, что уже есть: винрейт в матчапе (Алмаз+, гайды) и списки редакции wildriftcounter
          {data.countersDate ? ` от ${formatIsoDate(data.countersDate)}` : ""}.
        </span>
      </div>
      {matchup ? (
        <div className="grid gap-6 md:grid-cols-2">
          <MatchupList title="Силён против" sub="его винрейт против них" list={matchup.best} good go={go} />
          <MatchupList title="Слаб против" sub="его винрейт против них" list={matchup.worst} go={go} />
        </div>
      ) : (
        <EmptyCard title="Матчапы" text={`Нет данных матчапов для роли «${role ? ROLE_LABELS[role] : "—"}».`} />
      )}
      {editorial && (
        <Card title="Мнение редакции" subtitle="wildriftcounter.com">
          <div className="grid gap-5 md:grid-cols-2">
            <ChampIdGrid title="Кого контрит" ids={editorial.vs} go={go} />
            <ChampIdGrid title="Кто контрит его" ids={editorial.by} go={go} />
          </div>
        </Card>
      )}
    </>
  );
}

// min: Tm
function MatchupList({
  title,
  sub,
  list,
  good,
  go,
}: {
  title: string;
  sub: string;
  list: { id: string; wr: number }[];
  good?: boolean;
  go: (r: string) => void;
}) {
  return (
    <Card title={title} subtitle={sub}>
      <ul className="flex flex-col">
        {list.map((o) => (
          <li key={o.id}>
            <button
              type="button"
              onClick={() => go(`champion-${o.id}`)}
              className="press flex h-12 w-full items-center gap-3 rounded-md px-2 text-left hover:bg-surface-2"
            >
              <ChampAvatar id={o.id} size={32} />
              <span className="min-w-0 flex-1 truncate">{CHAMPS[o.id]?.ru ?? o.id}</span>
              <span className={cn("tnum font-semibold", good ? "text-good" : "text-bad")}>{o.wr.toFixed(1)}%</span>
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}

// min: Im
function ChampIdGrid({ title, ids, go }: { title: string; ids: string[]; go: (r: string) => void }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm text-txt-2">{title}</span>
      <div className="flex flex-wrap gap-2">
        {ids.map((t) => (
          <button
            key={t}
            type="button"
            title={CHAMPS[t]?.ru ?? t}
            onClick={() => go(`champion-${t}`)}
            className="press rounded-md"
          >
            <ChampAvatar id={t} size={40} />
          </button>
        ))}
      </div>
    </div>
  );
}
