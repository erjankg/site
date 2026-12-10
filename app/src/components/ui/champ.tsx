import { Lock } from "lucide-react";
import { CHAMP_BY_ID, ROLE_LABEL } from "@/data/champions";
import { Portrait } from "../Portrait";
import { RoleIcon } from "../RoleIcon";
import { cn } from "@/lib/utils";

/* Чемпион — три вида: аватар (в таблицах, списках), плитка (сетки, пикеры), слот (драфт, составы).
   Это ВИД без логики: состояние приходит пропом. Драфтер/пикеры подключают свою логику поверх. */

export function ChampAvatar({ id, size = 32, className }: { id: string; size?: 24 | 32 | 40 | 48 | 64; className?: string }) {
  return <Portrait id={id} size={size} rounded="xl" className={cn("rounded-sm", size >= 48 && "rounded-md", className)} />;
}

/** Ячейка «аватар + имя + подпись» — для первой колонки таблиц. Кликается на страницу чемпа. */
export function ChampCell({ id, name, sub, href }: { id: string; name: string; sub?: React.ReactNode; href?: string }) {
  const body = (
    <>
      <ChampAvatar id={id} size={32} />
      <span className="min-w-0">
        <span className="block truncate font-medium">{name}</span>
        {sub && <span className="block truncate text-sm text-txt-3">{sub}</span>}
      </span>
    </>
  );
  return href ? (
    <a href={href} className="-mx-2 flex min-w-0 items-center gap-3 rounded-sm px-2 py-1 hover:bg-surface-2">{body}</a>
  ) : (
    <span className="flex min-w-0 items-center gap-3">{body}</span>
  );
}

export type TileState = "free" | "selected" | "ban" | "blue" | "red" | "locked";
const TILE_REASON: Partial<Record<TileState, string>> = {
  ban: "забанен", blue: "у синих", red: "у красных", locked: "сыгран в серии",
};

/** Плитка сетки. Все состояния — без изменения размеров (кольцо = box-shadow). */
export function ChampTile({ id, state = "free", onClick }: { id: string; state?: TileState; onClick?: () => void }) {
  const c = CHAMP_BY_ID[id];
  const free = state === "free" || state === "selected";
  const reason = TILE_REASON[state];
  return (
    <button
      type="button"
      disabled={!free}
      onClick={onClick}
      aria-pressed={free ? state === "selected" : undefined}
      aria-label={`${c?.name ?? id}${reason ? ` — ${reason}` : ""}`}
      title={reason ? `${c?.name} — ${reason}` : c?.name}
      className={cn(
        "group flex w-full flex-col items-center gap-1.5 rounded-lg p-1.5 text-center transition-colors duration-fast",
        state === "free" && "hover:bg-surface-2",
        state === "selected" && "bg-surface-2",
        !free && "cursor-not-allowed"
      )}
    >
      <span className="relative block w-full">
        <Portrait
          id={id}
          rounded="xl"
          className={cn(
            "rounded-md transition-[opacity,filter,box-shadow] duration-fast",
            state === "free" && "group-hover:brightness-110",
            state === "selected" && "ring-2 ring-accent ring-offset-2 ring-offset-[var(--c-surface-1)]",
            state === "ban" && "opacity-30 grayscale",
            (state === "blue" || state === "red") && "opacity-35",
            state === "locked" && "opacity-25 grayscale"
          )}
        />
        {state === "ban" && (
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-md">
            <span className="absolute left-1/2 top-1/2 h-px w-[140%] -translate-x-1/2 -translate-y-1/2 -rotate-45 bg-txt/50" />
          </span>
        )}
        {(state === "blue" || state === "red") && (
          <span aria-hidden="true" className={cn("absolute bottom-1 left-1/2 h-1 w-6 -translate-x-1/2 rounded-pill", state === "blue" ? "bg-blue" : "bg-red")} />
        )}
        {state === "locked" && (
          <span aria-hidden="true" className="absolute right-1 top-1 grid size-5 place-items-center rounded-pill bg-bg">
            <Lock className="size-3 text-txt-3" strokeWidth={2} />
          </span>
        )}
      </span>
      <span className={cn("w-full truncate text-xs leading-tight", state === "selected" ? "font-semibold text-txt" : free ? "text-txt-2" : "text-txt-3")}>
        {c?.name ?? id}
      </span>
    </button>
  );
}

export type SlotState = "empty" | "active" | "preview" | "filled";

/** Слот состава. Высота фиксирована во всех состояниях. */
export function PickSlotView({
  id, state, team, index, mirror,
}: { id?: string; state: SlotState; team: "blue" | "red"; index: number; mirror?: boolean }) {
  const c = id ? CHAMP_BY_ID[id] : undefined;
  return (
    <div
      className={cn(
        "flex h-[72px] items-center gap-3 rounded-lg border px-3",
        mirror && "flex-row-reverse text-right",
        state === "active" || state === "preview" ? "border-accent/60 bg-accent/[0.06]" : state === "filled" ? "border-transparent bg-surface-2" : "border-line"
      )}
    >
      {c && (state === "filled" || state === "preview") ? (
        <Portrait
          id={c.id}
          size={48}
          className={cn(
            "ring-2 ring-offset-2 ring-offset-[var(--c-surface-1)]",
            state === "preview" ? "opacity-60 ring-accent/70" : team === "blue" ? "ring-blue/50" : "ring-red/50"
          )}
        />
      ) : (
        <span aria-hidden="true" className={cn("grid size-12 shrink-0 place-items-center rounded-pill border border-dashed text-sm", state === "active" ? "border-accent text-accent" : "border-line-strong text-txt-3")}>
          {index + 1}
        </span>
      )}
      <div className="min-w-0 flex-1">
        {c && state === "filled" ? (
          <>
            <div className="truncate font-display text-md font-bold leading-tight">{c.name}</div>
            <div className={cn("mt-1 flex items-center gap-1.5 text-sm text-txt-2", mirror && "flex-row-reverse")}>
              <RoleIcon role={c.roles[0]} className="size-3.5" />
              {ROLE_LABEL[c.roles[0]]}
            </div>
          </>
        ) : c && state === "preview" ? (
          <>
            <div className="truncate font-display text-md font-bold leading-tight text-txt-2">{c.name}</div>
            <div className="mt-1 text-sm text-accent">не подтверждён</div>
          </>
        ) : (
          <div className={cn("text-base", state === "active" ? "text-accent" : "text-txt-3")}>{state === "active" ? "Выбирают…" : `Пик ${index + 1}`}</div>
        )}
      </div>
    </div>
  );
}
