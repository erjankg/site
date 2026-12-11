// min: ES — страница «Пользователи» (#users): поиск игрока, фильтр, приглашения (макет, демо).
import { useMemo, useState } from "react";
import { toast } from "sonner"; // min: ya
import { cn } from "@/lib/utils"; // min: E
import { normalizeSearch } from "@/lib/normalizeSearch"; // min: ca
import { Button } from "@/components/ui/button"; // min: Z
import { Panel as Card } from "@/components/Panel"; // min: q
import { SegmentedControl as Segmented } from "@/components/SegmentedControl"; // min: Xe
import { SearchField as SearchInput } from "@/components/SearchField"; // min: Jt
import { ChampAvatar as ChampIcon } from "@/components/ChampAvatar"; // min: Ie
import { RankIcon as RankBadge } from "@/components/RankIcon"; // min: hc
import { SectionHeader as PageHeader } from "@/components/SectionHeader"; // min: wa
import { Swords, Radio as MapIcon, Link2 as LinkIcon, UserPlus } from "lucide-react"; // min: Ka, Ni, Qg, pl
import { MOCK_USERS, USER_ROLE_LABEL, type MockUser } from "./mockUsers";

type UserFilter = "all" | "friends" | "online" | "team";

// min: _m
const sendInvite = (u: MockUser, where: "draft" | "coach") =>
  toast(`${u.nick}: приглашение ${where === "draft" ? "в драфт" : "на коуч карту"} отправлено`, {
    description: "Демо: на боевом придёт уведомление на сайте",
  });

export function UsersPage({ go }: { go: (route: string) => void }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<UserFilter>("all");

  const list = useMemo(() => {
    const q = normalizeSearch(query);
    return MOCK_USERS.filter(
      (u) =>
        (!q || normalizeSearch(u.nick).includes(q)) &&
        (filter === "all" ||
          (filter === "friends" && u.friend) ||
          (filter === "online" && u.online) ||
          (filter === "team" && u.team)),
    ).sort((a, b) => Number(b.online) - Number(a.online) || a.nick.localeCompare(b.nick));
  }, [query, filter]);

  const copyInvite = () => {
    try {
      navigator.clipboard?.writeText("https://pro-wildrift.com/invite/WR-7K3F");
    } catch {}
    toast("Ссылка скопирована", { description: "Демо-ссылка на лобби WR-7K3F" });
  };

  return (
    <>
      <PageHeader
        title="Пользователи"
        subtitle="Найди игрока и позови в драфт или на коуч карту. Макет: ники и онлайн — демо."
      />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Card>
          <div className="flex flex-col gap-3">
            <SearchInput label="Ник игрока" placeholder="Ник игрока…" value={query} onValueChange={setQuery} />
            <Segmented
              label="Кого показать"
              size="sm"
              fullWidth
              value={filter}
              onChange={setFilter}
              options={[
                { value: "all", label: "Все" },
                { value: "friends", label: "Друзья" },
                { value: "online", label: "Онлайн" },
                { value: "team", label: "Команда" },
              ]}
            />
            <ul className="flex flex-col">
              {list.map((u) => (
                <li key={u.id} className="flex items-center gap-3 border-t border-line py-2 first:border-t-0">
                  <span className="relative shrink-0">
                    <ChampIcon id={u.champ} size={40} />
                    <span
                      aria-label={u.online ? "онлайн" : "не в сети"}
                      className={cn(
                        "absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-[rgb(14_16_20)]",
                        u.online ? "bg-good" : "bg-txt-3",
                      )}
                    />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <b className="truncate">{u.nick}</b>
                      <RankBadge rank={u.rank} size={16} />
                    </span>
                    <span className="block truncate text-xs text-txt-3">
                      {USER_ROLE_LABEL[u.role]}
                      {u.team ? ` · ${u.team}` : ""}
                      {u.online ? "" : " · не в сети"}
                    </span>
                  </span>
                  <span className="flex shrink-0 gap-1">
                    <Button
                      size="icon-sm"
                      variant="secondary"
                      aria-label={`Позвать ${u.nick} в драфт`}
                      title="В драфт"
                      onClick={() => sendInvite(u, "draft")}
                    >
                      <Swords />
                    </Button>
                    <Button
                      size="icon-sm"
                      variant="secondary"
                      aria-label={`Позвать ${u.nick} на коуч карту`}
                      title="На коуч карту"
                      onClick={() => sendInvite(u, "coach")}
                    >
                      <MapIcon />
                    </Button>
                  </span>
                </li>
              ))}
              {!list.length && <li className="py-6 text-center text-txt-3">Никого не нашли</li>}
            </ul>
          </div>
        </Card>
        <div className="flex flex-col gap-4">
          <Card inset title="Позвать по ссылке" subtitle="Друг без аккаунта тоже зайдёт — как зритель">
            <div className="flex flex-col gap-2">
              <Button variant="secondary" onClick={copyInvite}>
                <LinkIcon />
                Скопировать ссылку на лобби
              </Button>
              <Button variant="secondary" onClick={() => toast("Код друга: PW-48211", { description: "Демо" })}>
                <UserPlus />
                Добавить по коду друга
              </Button>
            </div>
          </Card>
          <Card inset title="Мои лобби">
            <ul className="flex flex-col gap-1.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => go("coach")}
                  className="press glass-ctl flex w-full items-center gap-2 rounded-md px-3 py-2 text-left"
                >
                  <MapIcon className="size-4 shrink-0" />
                  <span className="flex-1">Разбор: KG Wolves</span>
                  <span className="text-xs text-txt-3">4 онлайн</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => go("draft")}
                  className="press glass-ctl flex w-full items-center gap-2 rounded-md px-3 py-2 text-left"
                >
                  <Swords className="size-4 shrink-0" />
                  <span className="flex-1">Драфт Bo3 · фирлес</span>
                  <span className="text-xs text-txt-3">ждёт 1</span>
                </button>
              </li>
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
