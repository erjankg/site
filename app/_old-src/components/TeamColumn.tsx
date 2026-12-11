import { memo } from "react";
import { Flag } from "lucide-react";
import { CHAMP_BY_ID, ROLE_LABEL } from "@/data/champions";
import { useDraft, selSlot, selIsActive, selPreview } from "@/draft/store";
import { SLOTS_PER_TEAM, TEAM_LABEL, slotKey, type Team } from "@/draft/sequence";
import { Portrait } from "./Portrait";
import { RoleIcon } from "./RoleIcon";
import { cn, countRender } from "@/lib/utils";

/* Каждый слот подписан только на СВОЙ ключ → клик в сетке перерисовывает ровно один слот
   (+ слот, который стал активным). Выделенный, но не подтверждённый чемпион показывается
   «призраком» только в АКТИВНОМ слоте — размеры слота те же, ничего не двигается. */

const teamText = (t: Team) => (t === "blue" ? "text-blue" : "text-red");
const teamRing = (t: Team) => (t === "blue" ? "ring-blue/50" : "ring-red/50");
const teamBg = (t: Team) => (t === "blue" ? "bg-blue-soft" : "bg-red-soft");

export const PickSlot = memo(function PickSlot({ team, index, mirror }: { team: Team; index: number; mirror?: boolean }) {
  countRender("pickSlot");
  const key = slotKey(team, "pick", index);
  const id = useDraft(selSlot(key));
  const active = useDraft(selIsActive(key));
  const previewId = useDraft(selPreview(key));
  const preview = !id && previewId ? CHAMP_BY_ID[previewId] : undefined;
  const enemy = useDraft((s) => s.mySide !== team);
  const threat = useDraft((s) => (id ? !!s.threats[id] : false));
  const toggleThreat = useDraft((s) => s.toggleThreat);
  const champ = id ? CHAMP_BY_ID[id] : undefined;

  return (
    <li
      aria-current={active ? "step" : undefined}
      className={cn(
        "flex h-[72px] items-center gap-3 rounded-2xl border px-3 transition-colors",
        mirror && "flex-row-reverse text-right",
        active ? "border-accent/60 bg-accent/[0.06]" : champ ? "border-transparent bg-card" : "border-border/70 bg-transparent"
      )}
    >
      {champ ? (
        <Portrait id={champ.id} size={48} className={cn("ring-2 ring-offset-2 ring-offset-card", teamRing(team))} />
      ) : preview ? (
        <Portrait id={preview.id} size={48} className="opacity-60 ring-2 ring-accent/70 ring-offset-2 ring-offset-card" />
      ) : (
        <span
          aria-hidden="true"
          className={cn(
            "grid size-12 shrink-0 place-items-center rounded-full border border-dashed text-xs",
            active ? "border-accent text-accent" : "border-muted-foreground/30 text-muted-foreground/70"
          )}
        >
          {index + 1}
        </span>
      )}

      <div className="min-w-0 flex-1">
        {champ ? (
          <>
            <div className="truncate font-display text-[15px] font-bold leading-tight">{champ.name}</div>
            <div className={cn("mt-1 flex items-center gap-1.5 text-xs text-muted-foreground", mirror && "flex-row-reverse")}>
              <RoleIcon role={champ.roles[0]} className="size-3.5" />
              {ROLE_LABEL[champ.roles[0]]}
              {threat && (
                <span className="rounded-md bg-accent/15 px-1.5 py-px text-[11px] font-medium text-accent">угроза</span>
              )}
            </div>
          </>
        ) : preview ? (
          <>
            <div className="truncate font-display text-[15px] font-bold leading-tight text-foreground/70">{preview.name}</div>
            <div className="mt-1 text-xs text-accent">не подтверждён</div>
          </>
        ) : (
          <div className={cn("text-sm", active ? "text-accent" : "text-muted-foreground")}>
            {active ? "Выбирают…" : `Пик ${index + 1}`}
          </div>
        )}
      </div>

      {champ && enemy && (
        <button
          type="button"
          onClick={() => toggleThreat(champ.id)}
          aria-pressed={threat}
          aria-label={threat ? `Снять пометку угрозы с ${champ.name}` : `Отметить ${champ.name} как угрозу`}
          title={threat ? "Снять пометку" : "Отметить угрозу"}
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            threat ? "text-accent" : "text-muted-foreground/60 hover:bg-secondary hover:text-foreground"
          )}
        >
          <Flag className="size-4" fill={threat ? "currentColor" : "none"} />
        </button>
      )}
    </li>
  );
});

export const BanSlot = memo(function BanSlot({ team, index, size = 40 }: { team: Team; index: number; size?: number }) {
  countRender("banSlot");
  const key = slotKey(team, "ban", index);
  const id = useDraft(selSlot(key));
  const active = useDraft(selIsActive(key));
  const previewId = useDraft(selPreview(key));
  const name = id ? CHAMP_BY_ID[id]?.name : undefined;
  return (
    <li
      aria-current={active ? "step" : undefined}
      aria-label={name ? `Бан ${index + 1}: ${name}` : `Бан ${index + 1}: пусто`}
      title={name}
      className="relative"
      style={{ width: size, height: size }}
    >
      {id ? (
        <>
          <Portrait id={id} size={size} className="opacity-45 grayscale" />
          <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-full">
            <span className="absolute left-1/2 top-1/2 h-px w-[130%] -translate-x-1/2 -translate-y-1/2 -rotate-45 bg-foreground/60" />
          </span>
        </>
      ) : previewId ? (
        <Portrait id={previewId} size={size} className="opacity-50 ring-1 ring-accent" />
      ) : (
        <span
          aria-hidden="true"
          className={cn(
            "block size-full rounded-full border border-dashed",
            active ? "border-accent bg-accent/[0.08]" : "border-muted-foreground/30"
          )}
        />
      )}
    </li>
  );
});

export function TeamColumn({ team, mirror }: { team: Team; mirror?: boolean }) {
  countRender("teamColumn");
  const mine = useDraft((s) => s.mySide === team);
  const idx = Array.from({ length: SLOTS_PER_TEAM }, (_, i) => i);
  return (
    <section aria-label={`${TEAM_LABEL[team]} — ${mine ? "моя команда" : "соперник"}`} className="flex flex-col gap-4">
      <header className={cn("flex items-center justify-between gap-2", mirror && "flex-row-reverse")}>
        <div className={cn("flex items-center gap-2", mirror && "flex-row-reverse")}>
          <span aria-hidden="true" className={cn("size-2.5 rounded-full", team === "blue" ? "bg-blue" : "bg-red")} />
          <h2 className={cn("font-display text-lg font-bold", teamText(team))}>{TEAM_LABEL[team]}</h2>
        </div>
        <span className={cn("rounded-full px-2.5 py-1 text-xs", mine ? cn(teamBg(team), teamText(team)) : "text-muted-foreground")}>
          {mine ? "Моя команда" : "Соперник"}
        </span>
      </header>

      <div>
        <h3 className={cn("mb-2 text-xs text-muted-foreground", mirror && "text-right")}>Баны</h3>
        <ol className={cn("flex gap-2", mirror && "flex-row-reverse")}>
          {idx.map((i) => (
            <BanSlot key={i} team={team} index={i} />
          ))}
        </ol>
      </div>

      <div>
        <h3 className={cn("mb-2 text-xs text-muted-foreground", mirror && "text-right")}>Пики</h3>
        <ol className="flex flex-col gap-2">
          {idx.map((i) => (
            <PickSlot key={i} team={team} index={i} mirror={mirror} />
          ))}
        </ol>
      </div>
    </section>
  );
}

/* Компактная доска для телефона: оба состава всегда на виду, пока листаешь сетку. */
const MiniPick = memo(function MiniPick({ team, index }: { team: Team; index: number }) {
  countRender("miniPick");
  const key = slotKey(team, "pick", index);
  const id = useDraft(selSlot(key));
  const active = useDraft(selIsActive(key));
  const previewId = useDraft(selPreview(key));
  return (
    <li title={id ? CHAMP_BY_ID[id]?.name : undefined}>
      {id ? (
        <Portrait id={id} size={32} className={cn("ring-2", teamRing(team))} />
      ) : previewId ? (
        <Portrait id={previewId} size={32} className="opacity-60 ring-2 ring-accent/70" />
      ) : (
        <span
          aria-hidden="true"
          className={cn(
            "block size-8 rounded-full border border-dashed",
            active ? "border-accent bg-accent/[0.08]" : "border-muted-foreground/30"
          )}
        />
      )}
    </li>
  );
});

export function MiniBoard() {
  const idx = Array.from({ length: SLOTS_PER_TEAM }, (_, i) => i);
  return (
    <div className="grid gap-2 rounded-2xl bg-card p-3" aria-label="Составы">
      {(["blue", "red"] as Team[]).map((team) => (
        <div key={team} className="flex items-center gap-2">
          <span className={cn("w-[52px] shrink-0 text-xs font-medium", teamText(team))}>{TEAM_LABEL[team]}</span>
          <ol className="flex min-w-0 flex-1 justify-between gap-1" aria-label={`Пики: ${TEAM_LABEL[team]}`}>
            {idx.map((i) => (
              <MiniPick key={i} team={team} index={i} />
            ))}
          </ol>
          <ol className="flex shrink-0 gap-0.5 pl-1" aria-label={`Баны: ${TEAM_LABEL[team]}`}>
            {idx.map((i) => (
              <BanSlot key={i} team={team} index={i} size={12} />
            ))}
          </ol>
        </div>
      ))}
    </div>
  );
}
