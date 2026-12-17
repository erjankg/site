// "Составы" card: 5 roles × blue/red; tap = pick champion, eye = hide token on current phase.
// min: PS. Bundle line ~1762.
import { Fragment } from "react";
import { EyeOff, Eye } from "lucide-react"; // min: j2, Qp
import { Panel as Card } from "@/components/Panel"; // min: q
import { ChampAvatar as ChampIcon } from "@/components/ChampAvatar"; // min: Ie
import { RoleIcon } from "@/components/RoleIcon"; // min: qa
import { CHAMPION_BY_ID } from "@/data/champions"; // min: Se
import { ROLES } from "@/data/roles"; // min: dt
import { cn } from "@/lib/utils"; // min: E
import { type Board, type Token } from "./boardConfig";

export function RosterPanel({
  board,
  hidden,
  onPick,
  onHide,
}: {
  board: Board;
  hidden: string[];
  onPick: (id: string) => void;
  onHide: (id: string) => void;
}) {
  const cell = (o: Token | undefined) => {
    if (!o) return <span />;
    const isHidden = hidden.includes(o.id);
    return (
      <div className={cn("glass-ctl flex min-w-0 items-center rounded-md", isHidden && "opacity-50")}>
        <button type="button" onClick={() => onPick(o.id)} className="press flex min-w-0 flex-1 items-center gap-1.5 rounded-md p-1 text-left">
          {o.champ ? (
            <ChampIcon id={o.champ} size={24} />
          ) : (
            <span className="grid size-6 shrink-0 place-items-center rounded-sm border border-dashed border-line-strong text-xs text-txt-3">?</span>
          )}
          <span className="min-w-0 truncate text-sm">
            {o.champ ? CHAMPION_BY_ID[o.champ]?.ru ?? o.champ : <span className="text-txt-3">выбрать</span>}
          </span>
        </button>
        <button
          type="button"
          aria-label={isHidden ? "Показать фишку" : "Убрать фишку с фазы"}
          onClick={() => onHide(o.id)}
          className="press grid size-8 shrink-0 place-items-center rounded-md text-txt-3"
        >
          {isHidden ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
    );
  };
  return (
    <Card title="Составы" subtitle="Тап — выбрать чемпиона. Глаз — убрать фишку с фазы.">
      <div className="grid grid-cols-[20px_minmax(0,1fr)_minmax(0,1fr)] items-center gap-1">
        <span />
        <span className="caps text-blue">Синие</span>
        <span className="caps text-red">Красные</span>
        {ROLES.map((o) => (
          <Fragment key={o.key}>
            <RoleIcon role={o.key} className="size-4 text-txt-3" />
            {cell(board.toks.find((i) => i.team === "blue" && i.role === o.key))}
            {cell(board.toks.find((i) => i.team === "red" && i.role === o.key))}
          </Fragment>
        ))}
      </div>
    </Card>
  );
}
