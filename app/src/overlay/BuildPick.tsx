// Какую сборку и какие руны своего чемпиона показывать на стриме: нажал на строку — список вариантов.
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { resolveImg, useImgPack } from "@/lib/resolveImg";
import { useHero, useMap } from "@/live/hooks";
import { iconOf, nameOf } from "@/live/resolve";
import type { HeroRankData, TRank, TRole } from "@/live/types";
import type { Pick } from "./overlay";

interface Row { id: string; ids: string[]; wr: number; pr: number }
type Kind = "build" | "runes";
const pct = (n: number) => n.toFixed(1).replace(".", ",") + "%";
const row = (ids: string[], r: { wr: number; pr: number }): Row => ({ id: ids.join("-"), ids, wr: r.wr, pr: r.pr });

/** Порядок рангов и «лучшая» — как в public/overlay/overlay.js (card) */
function variants(ranks: Partial<Record<TRank, HeroRankData>>, want: TRank, kind: Kind) {
  const order = [...new Set<TRank>([want, "master_plus", "diamond_plus", "challenger", "apex", "all"])];
  const of = (r?: HeroRankData) => (kind === "build" ? r?.core?.map((x) => row(x.items, x)) : r?.runes?.map((x) => row(x.runes, x))) ?? [];
  const recOf = (r?: HeroRankData) => {
    const c = r?.recommended?.core, u = r?.recommended?.runes;
    return kind === "build" ? c && row(c.items, c) : u && row(u.runes, u);
  };
  const best = order.map((k) => recOf(ranks[k])).find(Boolean) ?? null;
  const list = (order.map((k) => of(ranks[k])).find((l) => l.length) ?? []).filter((r) => r.id !== best?.id).sort((a, b) => b.pr - a.pr);
  const find = (id?: string) => (id ? order.map((k) => of(ranks[k]).find((r) => r.id === id)).find(Boolean) : null) ?? best;
  return { best, list: best ? [best, ...list] : list, find };
}

export function BuildPick({ heroId, role, rank, picks, onPick }: { heroId: string; role: TRole; rank: TRank; picks?: Record<string, Pick>; onPick: (key: string, pick: Pick) => void }) {
  const hero = useHero(heroId);
  const map = useMap();
  const [open, setOpen] = useState<Kind | null>(null);
  useImgPack();
  const r = hero.data?.roles.find((x) => x.role === role) ?? hero.data?.roles[0];
  const key = `${heroId}|${r?.role}`;
  const pick = picks?.[key] ?? {};
  return (
    <div className="mt-3 flex min-h-[104px] flex-col gap-2">
      {r && map.data && (["build", "runes"] as const).map((kind) => {
        const v = variants(r.ranks, rank, kind);
        const cur = v.find(pick[kind]);
        if (!cur) return null;
        const label = kind === "build" ? "Сборка" : "Руны";
        const icons = (x: Row) => x.ids.map((id, i) => {
          const e = map.data![kind === "build" ? "items" : "runes"][id];
          return <img key={i} src={resolveImg(iconOf(e))} alt={nameOf(e)} title={nameOf(e)} className={cn("size-7 shrink-0 object-cover sm:size-8", kind === "build" ? "rounded-md" : "rounded-full")} />;
        });
        return (
          <div key={kind}>
            <button type="button" aria-expanded={open === kind} aria-label={`${label}: выбрать другой вариант`} onClick={() => setOpen(open === kind ? null : kind)} className="press glass-ctl flex min-h-12 w-full items-center gap-2 rounded-md px-3 py-2">
              <span className="w-14 shrink-0 text-left text-sm font-semibold sm:w-16">{label}</span>
              <span className="flex min-w-0 flex-1 flex-wrap gap-1">{icons(cur)}</span>
              <span className="tnum text-sm font-bold">{pct(cur.wr)}</span>
              <ChevronDown className={cn("size-4 shrink-0 text-txt-3", open === kind && "rotate-180")} />
            </button>
            {open === kind && (
              <div role="radiogroup" aria-label={label} className="scroll-thin mt-1 flex max-h-72 flex-col gap-1 overflow-y-auto">
                {v.list.map((x) => (
                  <button key={x.id} type="button" role="radio" aria-checked={x.id === cur.id} onClick={() => (onPick(key, { ...pick, [kind]: x.id === v.best?.id ? undefined : x.id }), setOpen(null))} className={cn("press flex min-h-12 w-full shrink-0 items-center gap-2 rounded-md px-3 py-2", x.id === cur.id ? "bg-txt text-txt-inv" : "glass-ctl")}>
                    <span className="flex min-w-0 flex-1 flex-wrap gap-1">{icons(x)}</span>
                    <span className="tnum text-right text-sm">
                      <b className="block">{pct(x.wr)}</b>
                      {x.id === v.best?.id ? (kind === "build" ? "лучшая" : "лучшие") : `играют ${pct(x.pr)}`}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
