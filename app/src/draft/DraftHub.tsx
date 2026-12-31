// «Драфт» из меню — экран выбора режима:
//  • против ИИ — ИИ играет за соперника, в конце оценка ИИ;
//  • против игрока — лобби: позвать второго капитана и зрителей (ссылки или из онлайна), таймер, глобал-баны;
//  • драфт кэп — против ИИ с ИИ-помощником (советы, баны, разбор), пулы и тир-листы игроков. С игроком — пока нет.
import { ArrowLeft, ArrowRight, Bot, Crown, UsersRound } from "lucide-react";
import { Frame, IconBtn } from "./DraftScreen";
import { ChampArt } from "@/look/parts";

export function DraftHub({ go, onExit }: { go: (r: string) => void; onExit: () => void }) {
  // Карточка — одна большая кнопка с артом; на телефоне три режима видно сразу, без прокрутки
  return (
    <Frame>
      <header className="flex shrink-0 items-center gap-2.5">
        <IconBtn onClick={onExit} label="Назад">
          <ArrowLeft className="size-5" />
        </IconBtn>
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">Драфт</h1>
          <p className="text-[13px] text-txt-2">Турнирный порядок пиков и банов</p>
        </div>
      </header>
      <div className="grid min-h-0 content-start gap-2.5 md:grid-cols-3 md:gap-3">
        <Mode art="Orianna" icon={<Bot />} title="Против ИИ" text="ИИ играет за соперника. В конце — оценка драфта обеих команд." onClick={() => go("draft-ai")} />
        <Mode art="Yasuo" icon={<UsersRound />} title="Против игрока" text="Лобби: зови второго капитана и зрителей. Таймер и глобал-баны — твои." onClick={() => go("lobby")} />
        <Mode
          art="JarvanIV"
          icon={<Crown />}
          title="Драфт кэп"
          text="ИИ советует пики и баны и разбирает каждый ход. Пулы игроков, тир-листы, серия фирлес."
          note="Пока против ИИ, против игрока — скоро"
          onClick={() => go("draft-cap")}
        />
      </div>
    </Frame>
  );
}

function Mode({ art, icon, title, text, note, onClick }: { art: string; icon: React.ReactNode; title: string; text: string; note?: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="press surface nw-mode">
      <ChampArt id={art} />
      <span className="nw-mode-top">
        <span className="nw-mode-ic">{icon}</span>
        <span className="font-display text-xl font-extrabold tracking-tight">{title}</span>
      </span>
      <span className="nw-mode-txt">{text}</span>
      <span className="nw-mode-end">
        {note ? <small>{note}</small> : <span />}
        <span className="nw-mode-go">
          Начать <ArrowRight className="size-4" />
        </span>
      </span>
    </button>
  );
}
