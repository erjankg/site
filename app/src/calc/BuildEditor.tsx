// min: zm — редактор сборки: 3 пресета, имя (редактируемое), 7 слотов, стоимость, «Рекомендуемое»
import { useState } from "react";
import { cn } from "@/lib/utils"; // min: E
import { Button } from "@/components/ui/button"; // min: Z
import { GameIcon } from "@/components/GameIcon"; // min: be
import { itemsById as ITEMS } from "@/data/catalog";
import { itemPrice } from "@/calc/calcCatalog"; // min: Mn, Pc
import { Pencil as PencilIcon, ArrowLeftRight as BootIcon, Footprints, Sparkles as SparkIcon, Zap } from "lucide-react"; // min: Fg, I2, Dt
import { recommendedBuild, SLOT_LABELS } from "./buildPresets"; // min: Hd, Uo
import { loc } from "@/i18n";

export type Build = { name: string; items: (string | null)[] };

export function BuildEditor({
  champ,
  builds,
  cur,
  setCur,
  setBuilds,
  onSlot,
}: {
  champ: string;
  builds: Build[];
  cur: number;
  setCur: (i: number) => void;
  setBuilds: (b: Build[]) => void;
  onSlot: (slot: number) => void;
}) {
  const build = builds[cur];
  const cost = build.items.reduce((sum, id) => sum + (id ? itemPrice(ITEMS[id]) ?? 0 : 0), 0);
  const [editing, setEditing] = useState(false);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-1.5">
        {builds.map((_, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={cur === i}
            onClick={() => setCur(i)}
            className={cn(
              "press tnum size-10 rounded-sm font-semibold",
              cur === i ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2",
            )}
          >
            {i + 1}
          </button>
        ))}
        {editing ? (
          <input
            autoFocus
            defaultValue={build.name}
            maxLength={28}
            onBlur={(e) => {
              setBuilds(builds.map((b, i) => (i === cur ? { ...b, name: e.target.value || b.name } : b)));
              setEditing(false);
            }}
            onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
            className="glass-ctl h-10 min-w-0 flex-1 rounded-sm px-3 font-display font-bold uppercase"
          />
        ) : (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="press flex h-10 min-w-0 flex-1 items-center justify-end gap-2 rounded-sm px-2 font-display font-bold"
          >
            <span className="truncate">{build.name}</span>
            <PencilIcon className="size-4 shrink-0 text-txt-3" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {build.items.map((id, i) => {
          const item = id ? ITEMS[id] : null;
          return (
            <button
              key={i}
              type="button"
              onClick={() => onSlot(i)}
              title={item ? loc(item) : SLOT_LABELS[i]}
              aria-label={item ? `${SLOT_LABELS[i]}: ${loc(item)}` : `Слот ${SLOT_LABELS[i]}`}
              className={cn(
                "press relative grid aspect-square place-items-center overflow-hidden rounded-md",
                item ? "" : "glass-ctl border border-dashed border-line-strong",
                i === 6 && "ring-1 ring-gold/50",
              )}
            >
              {item ? (
                <GameIcon kind="items" name={item.en} size={56} className="size-full border-0" />
              ) : (
                <span className="grid place-items-center text-xs leading-tight text-txt-3">{i === 0 ? <Footprints className="size-4" /> : i === 6 ? <Zap className="size-4" /> : SLOT_LABELS[i]}</span>
              )}
              {i === 0 && item && (
                <span className="absolute left-0.5 top-0.5 grid size-4 place-items-center rounded-pill bg-black/70">
                  <BootIcon className="size-2.5" />
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-2">
        <span className="tnum text-sm text-txt-2">
          Стоимость: <b className="text-gold">{cost || "—"}</b>
        </span>
        <Button
          size="sm"
          variant="secondary"
          className="ml-auto"
          onClick={() => setBuilds(builds.map((b, i) => (i === cur ? { ...b, items: recommendedBuild(champ) } : b)))}
        >
          <SparkIcon /> Рекомендуемое
        </Button>
      </div>
    </div>
  );
}
