// Draft pick slot row (team side). min: Yu
// Starts at bundle line 1352 and finishes on 1353 (boundary with next span).
import { cn } from "@/lib/utils"; // min: E
import { CHAMPION_BY_ID } from "@/data/champions"; // min: Se
import { ROLE_LABEL } from "@/data/roles"; // min: Ha
import { ChampionIcon } from "./ChampionIcon"; // min: Kp
import { RoleIcon } from "./RoleIcon"; // min: qa

type SlotState = "active" | "preview" | "filled" | (string & {});

interface DraftPickSlotProps {
  id?: string | null;
  state: SlotState;
  team: "blue" | "red";
  index: number;
  mirror?: boolean;
  /** Линия, на которую встаёт чемпион (по умолчанию — его основная роль). */
  role?: string;
}

// min: Yu
export function DraftPickSlot({ id, state, team, index, mirror, role }: DraftPickSlotProps) {
  const champ = id ? CHAMPION_BY_ID[id] : undefined;
  return (
    <div
      className={cn(
        "flex h-[72px] items-center gap-3 rounded-lg border px-3",
        mirror && "flex-row-reverse text-right",
        state === "active" || state === "preview"
          ? "border-accent/60 bg-accent/[0.06]"
          : state === "filled"
            ? "border-transparent glass-ctl"
            : "border-line",
      )}
    >
      {champ && (state === "filled" || state === "preview") ? (
        <ChampionIcon
          id={champ.id}
          size={48}
          className={cn(
            "ring-2 ring-offset-2 ring-offset-[var(--c-surface-1)]",
            state === "preview" ? "opacity-60 ring-accent/70" : team === "blue" ? "ring-blue/50" : "ring-red/50",
          )}
        />
      ) : (
        <span
          aria-hidden="true"
          className={cn(
            "grid size-12 shrink-0 place-items-center rounded-md border border-dashed text-sm",
            state === "active" ? "border-accent text-accent" : "border-line-strong text-txt-3",
          )}
        >
          {index + 1}
        </span>
      )}
      <div className="min-w-0 flex-1">
        {champ && state === "filled" ? (
          <>
            <div className="truncate font-display text-md font-bold leading-tight">{champ.name}</div>
            <div className={cn("mt-1 flex items-center gap-1.5 text-sm text-txt-2", mirror && "flex-row-reverse")}>
              <RoleIcon role={role ?? champ.roles[0]} className="size-3.5" />
              {ROLE_LABEL[role ?? champ.roles[0]]}
            </div>
          </>
        ) : champ && state === "preview" ? (
          <>
            <div className="truncate font-display text-md font-bold leading-tight text-txt-2">{champ.name}</div>
            <div className="mt-1 text-sm text-accent">не подтверждён</div>
          </>
        ) : (
          <div className={cn("text-base", state === "active" ? "text-accent" : "text-txt-3")}>
            {state === "active" ? "Выбирают…" : `Пик ${index + 1}`}
          </div>
        )}
      </div>
    </div>
  );
}
