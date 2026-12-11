import { Check, X } from "lucide-react";
import { CHAMP_BY_ID } from "@/data/champions";
import { useDraft } from "@/draft/store";
import { SEQUENCE } from "@/draft/sequence";
import { Portrait } from "./Portrait";
import { Button } from "./ui/button";
import { cn, countRender } from "@/lib/utils";

/* Панель подтверждения. Всегда на месте и всегда одной высоты:
   пустая → «Выберите чемпиона», с выбором → портрет + имя + активная кнопка.
   Кнопка фиксированной ширины, крестик не исчезает, а прячется (invisible) —
   поэтому смена состояния НИЧЕГО не сдвигает. */
export function ConfirmBar({ compact, className }: { compact?: boolean; className?: string }) {
  countRender("confirmBar");
  const selected = useDraft((s) => s.selected);
  const step = useDraft((s) => s.step);
  const confirm = useDraft((s) => s.confirm);
  const clear = useDraft((s) => s.clearSelection);
  const st = SEQUENCE[step];
  const champ = selected ? CHAMP_BY_ID[selected] : undefined;

  const what = st ? (st.action === "ban" ? "бан" : "пик") : "";
  const who = st ? (st.team === "blue" ? "синих" : "красных") : "";

  return (
    <div
      role="region"
      aria-label="Подтверждение выбора"
      className={cn("flex h-16 shrink-0 items-center gap-3 rounded-2xl border bg-secondary/40 px-3", className)}
    >
      <span className="grid size-10 shrink-0 place-items-center">
        {champ ? (
          <Portrait id={champ.id} size={40} />
        ) : (
          <span aria-hidden="true" className="block size-10 rounded-full border border-dashed border-muted-foreground/30" />
        )}
      </span>

      <div className="min-w-0 flex-1">
        <p className={cn("truncate text-sm font-semibold", !champ && "text-muted-foreground")}>
          {champ ? `${champ.name} · ${champ.alt}` : st ? "Выберите чемпиона" : "Драфт завершён"}
        </p>
        <p className="truncate text-xs text-muted-foreground">
          {st ? `${what[0].toUpperCase()}${what.slice(1)} ${who}` : "Все 20 шагов сделаны"}
          {!compact && st && <span className="text-muted-foreground/70"> · Enter — подтвердить · Esc — снять</span>}
        </p>
      </div>

      {!compact && (
        <Button
          variant="ghost"
          size="icon"
          onClick={clear}
          aria-label="Снять выделение"
          tabIndex={champ ? 0 : -1}
          className={cn("shrink-0", !champ && "invisible")}
        >
          <X />
        </Button>
      )}

      <Button
        onClick={confirm}
        disabled={!champ}
        className={cn("shrink-0", compact ? "w-36" : "w-48")}
        aria-keyshortcuts="Enter"
      >
        <Check />
        {compact ? "Подтвердить" : `Подтвердить ${what || "выбор"}`}
      </Button>
    </div>
  );
}
