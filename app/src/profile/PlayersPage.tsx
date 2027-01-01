// Вкладка «Пользователи» (#users): ники игроков сайта, поиск, кто сейчас на сайте. Нажал ник — карточка
// (роль, ранг, соцсети) и «Пригласить на драфт». Работает без входа. Логика — usePlayers() (lobby/profile.ts).
import { useEffect, useMemo } from "react";
import { EyeOff, Swords, UserRound, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { ListTop, SearchRow } from "@/look/list";
import { IconBtn } from "@/draft/DraftScreen";
import { usePlayers, socialUrl, type Profile } from "@/lobby/profile";
import { ERR_RU } from "@/lobby/LobbyScreen";
import { DEMO, DemoTag, NET_LIST, RankMark, RoleMark, SOCIAL } from "./bits";
import { RoleIcon } from "@/components/RoleIcon";
import { usePlayersDemo } from "./demo";

const useList = DEMO ? usePlayersDemo : usePlayers;

export function PlayersPage({ go }: { go: (route: string) => void }) {
  const pl = useList();
  // Кто сейчас на сайте — сверху (порядок внутри групп — как пришёл с сервера)
  const rows = useMemo(() => [...pl.list].sort((a, b) => Number(pl.online.has(b.id)) - Number(pl.online.has(a.id))), [pl.list, pl.online]);
  const invite = async (id: string) => {
    const room = await pl.invite(id);
    if (room) location.hash = "lobby-" + room.code;
  };
  return (
    <section className="mx-auto flex w-full max-w-[820px] flex-col gap-4">
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">Пользователи</h1>
          <p className="text-sm text-txt-2">Нажми на ник — откроется профиль и «Пригласить на драфт».</p>
        </div>
        <DemoTag />
      </div>

      {pl.error && pl.error !== "no_profile" && (
        <p role="alert" className="surface rounded-xl border border-bad/40 px-3 py-2 text-sm text-bad">
          {ERR_RU[pl.error] ?? ERR_RU.bad_args}
        </p>
      )}

      <div>
      <ListTop>
        <SearchRow label="Ник игрока" placeholder="Найти по нику…" q={pl.query} onQ={pl.search} />
      </ListTop>
      <div className="surface nw-body flex flex-col gap-3 p-3 sm:p-4">
        <div className="flex items-center gap-2 px-1 text-xs text-txt-3">
          <span className="size-2 rounded-full bg-good" aria-hidden="true" />
          сейчас на сайте: {rows.filter((r) => pl.online.has(r.id)).length}
        </div>
        {rows.length === 0 ? (
          <p className="py-10 text-center text-sm text-txt-3">{pl.busy ? "Загружаем…" : pl.query ? "Никого с таким ником." : "Пока никого нет."}</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {rows.map((r) => {
              const on = pl.online.has(r.id);
              return (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => pl.openPlayer(r.id)}
                    className="press glass-inset flex h-12 w-full items-center gap-3 rounded-lg px-3 text-left hover:bg-surface-2"
                  >
                    <span className="relative grid size-8 shrink-0 place-items-center rounded-full bg-surface-3 text-txt-3">
                      <UserRound className="size-4" />
                      {on && <span title="Сейчас на сайте" className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-bg bg-good" />}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm font-semibold">{r.nick}</span>
                    {r.mainRole && <RoleIcon role={r.mainRole} className="size-4 shrink-0 text-txt-2" />}
                    {r.maxRank && <RankMark rank={r.maxRank} className="hidden shrink-0 text-xs text-txt-2 sm:inline-flex" />}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        {pl.more && (
          <button type="button" disabled={pl.busy} onClick={pl.loadMore} className="press glass-ctl h-10 rounded-md text-sm font-semibold text-txt-2 disabled:opacity-40">
            {pl.busy ? "Загружаем…" : "Показать ещё"}
          </button>
        )}
      </div>
      </div>

      {pl.open && (
        <PlayerCard
          p={pl.open}
          online={pl.online.has(pl.open.id)}
          busy={pl.busy}
          needNick={pl.error === "no_profile"}
          onInvite={() => invite(pl.open!.id)}
          onClose={pl.closePlayer}
          go={go}
        />
      )}
    </section>
  );
}

function PlayerCard({ p, online, busy, needNick, onInvite, onClose, go }: { p: Profile; online: boolean; busy: boolean; needNick: boolean; onInvite: () => void; onClose: () => void; go: (r: string) => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  const nets = NET_LIST.filter((n) => p.socials[n]);
  return (
    <div data-scrim="" className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-3" onClick={onClose} role="presentation">
      <div data-sheet="auto" role="dialog" aria-label={`Профиль: ${p.nick}`} onClick={(e) => e.stopPropagation()} className="surface flex w-full max-w-sm flex-col gap-3 rounded-xl p-4 shadow-pop sm:p-5">
        <div className="flex items-center gap-3">
          <span className="relative grid size-12 shrink-0 place-items-center rounded-full bg-surface-3 text-txt-2">
            <UserRound className="size-6" />
            {online && <span className="absolute bottom-0 right-0 size-3.5 rounded-full border-2 border-bg bg-good" />}
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate font-display text-xl font-extrabold">{p.nick}</div>
            <div className={cn("text-xs", online ? "text-good" : "text-txt-3")}>{online ? "сейчас на сайте" : "не в сети"}</div>
          </div>
          <IconBtn onClick={onClose} label="Закрыть">
            <X className="size-5" />
          </IconBtn>
        </div>

        {!p.visible ? (
          <p className="glass-inset flex items-center gap-2 rounded-lg p-3 text-sm text-txt-3">
            <EyeOff className="size-4 shrink-0" />
            Игрок скрыл профиль — видно только ник.
          </p>
        ) : (
          <dl className="glass-inset grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-lg p-3 text-sm">
            <dt className="text-txt-3">Роль</dt>
            <dd>{p.mainRole ? <RoleMark role={p.mainRole} /> : <span className="text-txt-3">—</span>}</dd>
            <dt className="text-txt-3">Макс. ранг</dt>
            <dd>{p.maxRank ? <RankMark rank={p.maxRank} /> : <span className="text-txt-3">—</span>}</dd>
            {nets.length > 0 && (
              <>
                <dt className="text-txt-3">Соцсети</dt>
                <dd className="flex flex-wrap gap-1.5">
                  {nets.map((n) => {
                    const S = SOCIAL[n];
                    return (
                      <a key={n} href={socialUrl(n, p.socials[n]!)} target="_blank" rel="noopener noreferrer nofollow" title={`${S.label}: ${p.socials[n]}`} className="press glass-ctl flex h-8 items-center gap-1.5 rounded-md px-2 text-xs font-semibold text-txt-2 hover:text-txt">
                        <S.icon className="size-4" aria-hidden="true" />
                        {S.label}
                      </a>
                    );
                  })}
                </dd>
              </>
            )}
          </dl>
        )}

        {needNick ? (
          <div className="flex flex-col gap-2">
            <p className="text-sm text-txt-2">Чтобы пригласить, сначала впиши свой ник.</p>
            <button type="button" onClick={() => go("profile")} className="press h-11 rounded-md bg-txt px-4 text-sm font-bold text-txt-inv">
              В профиль
            </button>
          </div>
        ) : (
          <button type="button" disabled={busy} onClick={onInvite} className="press flex h-11 items-center justify-center gap-1.5 rounded-md bg-txt px-4 text-sm font-bold text-txt-inv disabled:opacity-40">
            <Swords className="size-4" />
            {busy ? "Создаём комнату…" : "Пригласить на драфт"}
          </button>
        )}
      </div>
    </div>
  );
}
