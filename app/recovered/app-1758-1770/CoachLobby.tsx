// min: BS — страница «Коуч карта» (#coach): шапка лобби (демо) + тактическая доска.
import { useEffect, useState } from "react";
import { toast } from "sonner"; // min: ya
import { cn } from "@/lib/utils"; // min: E
import { Button } from "@/components/ui/Button"; // min: Z
import { Card } from "@/components/ui/Card"; // min: q
import { Segmented } from "@/components/ui/Segmented"; // min: Xe
import { ChampIcon } from "@/components/ChampIcon"; // min: Ie
import { PageHeader } from "@/components/PageHeader"; // min: wa
import { TacticsBoard } from "@/features/coach/TacticsBoard"; // min: yS (модуль предыдущего диапазона)
// Иконки: минифицированные имена, названия lucide — догадка по смыслу
import {
  Link as LinkIcon, // min: Qg
  UserPlus, // min: pl
  Crown, // min: G2 («ведущий»)
  Pencil, // min: Fg («рисует»)
  Eye, // min: Qp («смотрит»)
  Mic, // min: F2 (микрофон включён)
  MicOff, // min: W2 (микрофон выключен)
} from "lucide-react";
import { MOCK_USERS, LOBBY_FEED } from "./mockUsers";

type WhoDraws = "coach" | "all";

export function CoachLobby() {
  const team = MOCK_USERS.filter((u) => u.team);
  const [whoDraws, setWhoDraws] = useState<WhoDraws>("coach");
  const [followMe, setFollowMe] = useState(true);
  const [mic, setMic] = useState(false);
  const [feed, setFeed] = useState<string[]>(LOBBY_FEED.slice(0, 2));

  useEffect(() => {
    let i = 2;
    const id = window.setInterval(() => {
      setFeed((f) => [LOBBY_FEED[i % LOBBY_FEED.length], ...f].slice(0, 4));
      i++;
    }, 4e3);
    return () => window.clearInterval(id);
  }, []);

  const copyLink = () => {
    try {
      navigator.clipboard?.writeText("https://pro-wildrift.com/coach/WR-7K3F");
    } catch {}
    toast("Ссылка на лобби скопирована", { description: "Демо: WR-7K3F" });
  };

  return (
    <>
      <PageHeader
        title="Коуч карта"
        subtitle="Лобби для разбора: позови команду, веди план на карте — все видят в реальном времени. Макет, данные демо."
        actions={
          <span className="flex gap-2">
            <Button variant="secondary" onClick={copyLink}>
              <LinkIcon />
              Ссылка
            </Button>
            <Button variant="primary" onClick={() => (location.hash = "users")}>
              <UserPlus />
              Пригласить
            </Button>
          </span>
        }
      />
      <Card>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start">
          <div className="min-w-0 flex-1">
            <div className="mb-2 flex items-center gap-2">
              <span className="relative flex size-2.5">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-bad opacity-60" />
                <span className="relative inline-flex size-2.5 rounded-full bg-bad" />
              </span>
              <b>В эфире · лобби WR-7K3F</b>
              <span className="text-sm text-txt-3">{team.filter((u) => u.online).length + 1} онлайн</span>
            </div>
            <ul className="flex flex-wrap gap-1.5">
              <li className="glass-ctl flex items-center gap-2 rounded-md py-1 pl-1 pr-2.5">
                <ChampIcon id="Thresh" size={24} />
                <span className="text-sm font-semibold">Ты</span>
                <Crown className="size-3.5 text-txt-2" aria-label="ведущий" />
              </li>
              {team.map((u) => (
                <li
                  key={u.id}
                  className={cn("glass-ctl flex items-center gap-2 rounded-md py-1 pl-1 pr-2.5", !u.online && "opacity-50")}
                >
                  <ChampIcon id={u.champ} size={24} />
                  <span className="text-sm">{u.nick}</span>
                  {u.online ? (
                    whoDraws === "all" ? (
                      <Pencil className="size-3.5 text-txt-3" aria-label="рисует" />
                    ) : (
                      <Eye className="size-3.5 text-txt-3" aria-label="смотрит" />
                    )
                  ) : (
                    <span className="text-xs text-txt-3">ждём</span>
                  )}
                </li>
              ))}
            </ul>
          </div>
          <div className="grid shrink-0 gap-2 sm:grid-cols-[auto_auto_auto] sm:items-center lg:grid-cols-1">
            <Segmented
              label="Кто рисует"
              size="sm"
              value={whoDraws}
              onChange={setWhoDraws}
              options={[
                { value: "coach", label: "Только коуч" },
                { value: "all", label: "Все" },
              ]}
            />
            <div className="flex gap-2">
              <button
                type="button"
                aria-pressed={followMe}
                onClick={() => setFollowMe(!followMe)}
                className={cn("press h-9 flex-1 rounded-md px-3 text-sm", followMe ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}
              >
                Все смотрят за мной
              </button>
              <button
                type="button"
                aria-pressed={mic}
                aria-label={mic ? "Выключить микрофон" : "Включить микрофон"}
                onClick={() => setMic(!mic)}
                className={cn("press grid size-9 place-items-center rounded-md", mic ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}
              >
                {mic ? <Mic className="size-4" /> : <MicOff className="size-4" />}
              </button>
            </div>
          </div>
        </div>
        <ul
          aria-live="polite"
          className="mt-3 grid h-[88px] grid-rows-4 overflow-hidden border-t border-line pt-2 text-sm"
        >
          {feed.map((line, i) => (
            <li key={line + i} className={cn("truncate", i === 0 ? "text-txt" : "text-txt-3")}>
              {line}
            </li>
          ))}
        </ul>
      </Card>
      <TacticsBoard />
    </>
  );
}
