// «Драфт» из меню — экран выбора режима:
//  • против ИИ — ИИ играет за соперника, в конце оценка ИИ;
//  • против игрока — лобби: позвать второго капитана и зрителей (ссылки или из онлайна), таймер, глобал-баны;
//  • драфт кэп — против ИИ с ИИ-помощником (советы, баны, разбор), пулы и тир-листы игроков. С игроком — пока нет.
import { ArrowLeft, ArrowRight, Bot, Crown, Swords, UsersRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { Frame, IconBtn } from "./DraftScreen";
import { useNew } from "@/look/look";
import { ChampArt } from "@/look/parts";

export function DraftHub({ go, onExit }: { go: (r: string) => void; onExit: () => void }) {
  const nw = useNew();
  // «Новый вид» (только макет): карточка — одна большая кнопка с артом; три режима видно сразу, без прокрутки
  if (nw)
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
          <ModeNew art="Orianna" icon={<Bot />} title="Против ИИ" text="ИИ играет за соперника. В конце — оценка драфта обеих команд." onClick={() => go("draft-ai")} />
          <ModeNew art="Yasuo" icon={<UsersRound />} title="Против игрока" text="Лобби: зови второго капитана и зрителей. Таймер и глобал-баны — твои." onClick={() => go("lobby")} />
          <ModeNew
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
  return (
    <Frame>
      <header className="flex shrink-0 items-center gap-2">
        <IconBtn onClick={onExit} label="Назад">
          <ArrowLeft className="size-5" />
        </IconBtn>
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">Драфт</h1>
          <p className="text-sm text-txt-3">выбери режим · турнирный порядок пиков и банов · оценка ИИ везде</p>
        </div>
      </header>
      <div className="grid min-h-0 flex-1 content-start gap-3 md:grid-cols-3">
        <Mode
          icon={<Bot className="size-7" />}
          title="Против ИИ"
          text="ИИ играет за соперника. Подсказок нет — в конце ИИ оценит драфт обеих команд."
          tags={["оценка ИИ"]}
          onClick={() => go("draft-ai")}
        />
        <Mode
          icon={<UsersRound className="size-7" />}
          title="Против игрока"
          text="Создаёшь лобби и зовёшь второго капитана и зрителей — по ссылке или из тех, кто сейчас онлайн. Таймер хода и глобал-баны настраиваешь сам."
          tags={["лобби", "зрители", "оценка ИИ"]}
          onClick={() => go("lobby")}
        />
        <Mode
          icon={<Crown className="size-7" />}
          title="Драфт кэп"
          text="Для капитана: ИИ-помощник советует пики и баны и разбирает каждый ход. Пулы игроков, тир-листы, фирлес-серия."
          tags={["ИИ-помощник", "пулы", "тир-листы"]}
          extra={
            <span className="flex flex-wrap gap-1.5">
              <span className="rounded-md bg-txt px-2 py-1 text-xs font-bold text-txt-inv">против ИИ</span>
              <span className="glass-ctl cursor-not-allowed rounded-md px-2 py-1 text-xs font-semibold text-txt-3" title="Драфт кэп против игрока пока не включён">
                против игрока — скоро
              </span>
            </span>
          }
          onClick={() => go("draft-cap")}
        />
      </div>
    </Frame>
  );
}

function ModeNew({ art, icon, title, text, note, onClick }: { art: string; icon: React.ReactNode; title: string; text: string; note?: string; onClick: () => void }) {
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

function Mode({ icon, title, text, tags, extra, onClick }: { icon: React.ReactNode; title: string; text: string; tags: string[]; extra?: React.ReactNode; onClick: () => void }) {
  return (
    <div className="surface group flex flex-col gap-3 rounded-xl p-4 sm:p-5">
      <div className="flex items-center gap-3">
        <span className="glass-ctl grid size-12 shrink-0 place-items-center rounded-lg text-txt">{icon}</span>
        <h2 className="font-display text-lg font-extrabold">{title}</h2>
      </div>
      <p className="text-sm leading-relaxed text-txt-2">{text}</p>
      <span className="flex flex-wrap gap-1.5">
        {tags.map((t) => (
          <span key={t} className="glass-inset rounded-md px-2 py-1 text-xs font-semibold text-txt-2">
            {t}
          </span>
        ))}
      </span>
      {extra}
      <button type="button" onClick={onClick} className={cn("press mt-auto flex h-11 items-center justify-center gap-2 rounded-md bg-txt text-sm font-bold text-txt-inv")}>
        <Swords className="size-4" /> Начать
      </button>
    </div>
  );
}
