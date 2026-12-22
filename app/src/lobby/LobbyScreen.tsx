// Лобби драфта «игрок против игрока»: вход гостем (ник), создание комнаты (открытая / по ссылке, сторона),
// список открытых комнат, комната: ждём соперника → драфт (45 сек на ход) → итог. Зрители смотрят без пикера.
// Логика — useLobby (Claude Code). Доски, пики, баны и пикер — те же, что в драфтере.
// В макете (VITE_LOCAL_IMG) сервера нет — работает «демо» с выдуманным соперником, помечено плашкой.
import { memo, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Copy, Check, Eye, Lock, Globe, RefreshCw, Swords, Timer, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import type { TRank } from "@/live/types";
import { loadDraftModel, type DraftModel } from "@/draft/model";
import { TOURNAMENT, currentStep, type DraftState, type Side } from "@/draft/rules";
import { Frame, TeamColumn, TeamStrip, Picker, ActionBar, IconBtn, Seg, SIDE_RU, sideText } from "@/draft/DraftScreen";
import { useLobby, useSecondsLeft } from "./useLobby";
import * as L from "./lobby";

const DEMO = import.meta.env.VITE_LOCAL_IMG === "1";
const RANK: TRank = "challenger"; // как в драфтере по умолчанию — для иконок/имён и подсказок не нужен ранг

const ERR_RU: Record<L.LobbyError, string> = {
  room_not_found: "Комната не найдена — проверь ссылку или код.",
  not_your_turn: "Сейчас не твой ход.",
  hero_taken: "Этого чемпиона уже взяли или забанили.",
  pick_required: "Пик пропустить нельзя — выбери чемпиона.",
  unknown_hero: "Такого чемпиона нет в базе.",
  not_drafting: "Драфт ещё не начался или уже закончился.",
  cannot_close: "Начатый драфт закрыть нельзя — ходы идут по таймеру.",
  network: "Нет связи с сервером. Проверь интернет и попробуй ещё раз.",
  no_profile: "Сначала введи ник.",
  bad_args: "Что-то пошло не так. Попробуй ещё раз.",
  not_signed_in: "Не удалось войти. Обнови страницу.",
  not_member: "Ты не участник этой комнаты.",
};

type Lobby = ReturnType<typeof useLobby>;

export function LobbyScreen({ code, onExit }: { code: string | null; onExit: () => void }) {
  return DEMO ? <DemoLobby code={code} onExit={onExit} /> : <RealLobby code={code} onExit={onExit} />;
}
function RealLobby({ code, onExit }: { code: string | null; onExit: () => void }) {
  return <LobbyBody lb={useLobby(code)} onExit={onExit} />;
}
function DemoLobby({ code, onExit }: { code: string | null; onExit: () => void }) {
  return <LobbyBody lb={useLobbyDemo(code)} onExit={onExit} />;
}

function LobbyBody({ lb, onExit }: { lb: Lobby; onExit: () => void }) {
  const [model, setModel] = useState<DraftModel | null>(null);
  useEffect(() => {
    let live = true;
    loadDraftModel(RANK).then((m) => live && setModel(m));
    return () => {
      live = false;
    };
  }, []);

  const exit = () => (lb.phase === "room" ? lb.leave(false) : onExit());

  return (
    <Frame>
      <div className="flex shrink-0 items-center gap-2">
        <IconBtn onClick={exit} label={lb.phase === "room" ? "Выйти в лобби" : "Назад — выйти из лобби"}>
          <ArrowLeft className="size-5" />
        </IconBtn>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-xl font-extrabold leading-tight">Драфт с другом</h1>
          <p className="truncate text-xs text-txt-3">игрок против игрока · 45 секунд на ход</p>
        </div>
        {DEMO && <span className="shrink-0 rounded-md bg-gold/15 px-2 py-1 text-[11px] font-bold text-gold">демо — без сервера</span>}
        {lb.me?.nick && (
          <span className="glass-ctl hidden h-10 shrink-0 items-center rounded-md px-3 text-sm font-semibold sm:flex" title="Твой ник">
            {lb.me.nick}
          </span>
        )}
      </div>

      {lb.error && lb.phase !== "error" && (
        <p role="alert" className="surface shrink-0 rounded-xl border border-bad/40 px-3 py-2 text-sm text-bad">
          {ERR_RU[lb.error]}
        </p>
      )}

      {lb.phase === "loading" && <Center>Подключаемся…</Center>}
      {lb.phase === "error" && (
        <Center>
          <p className="text-bad">{ERR_RU[lb.error ?? "network"]}</p>
          <button type="button" onClick={() => location.reload()} className="press mt-3 h-10 rounded-md bg-txt px-4 text-sm font-bold text-txt-inv">
            Обновить
          </button>
        </Center>
      )}
      {lb.phase === "need-nick" && <NickForm busy={lb.busy} onSave={lb.saveNick} />}
      {lb.phase === "home" && <Home lb={lb} />}
      {lb.phase === "room" && lb.room && lb.draft && <RoomView lb={lb} room={lb.room} draft={lb.draft} model={model} />}
    </Frame>
  );
}

function Center({ children }: { children: React.ReactNode }) {
  return <div className="surface grid min-h-[40vh] flex-1 place-items-center rounded-xl p-6 text-center text-sm text-txt-2">{<div>{children}</div>}</div>;
}

// ── Ник гостя (2–24 символа) ──
function NickForm({ busy, onSave }: { busy: boolean; onSave: (n: string) => void }) {
  const [nick, setNick] = useState("");
  const ok = nick.trim().length >= 2 && nick.trim().length <= 24;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (ok) onSave(nick.trim());
      }}
      className="surface mx-auto flex w-full max-w-md flex-col gap-3 rounded-xl p-4 sm:p-5"
    >
      <h2 className="font-display text-lg font-bold">Как тебя зовут?</h2>
      <p className="text-sm text-txt-2">Ник увидит соперник и зрители. Почта и пароль не нужны — заходишь гостем.</p>
      <input
        autoFocus
        value={nick}
        onChange={(e) => setNick(e.target.value.slice(0, 24))}
        placeholder="Ник, 2–24 символа"
        aria-label="Ник"
        className="glass-ctl h-11 rounded-md px-3 text-base font-semibold outline-none"
      />
      <button type="submit" disabled={!ok || busy} className="press h-11 rounded-md bg-txt text-sm font-bold text-txt-inv disabled:opacity-40">
        {busy ? "Сохраняем…" : "Дальше"}
      </button>
    </form>
  );
}

// ── Лобби: создать комнату, войти по коду, открытые комнаты ──
function Home({ lb }: { lb: Lobby }) {
  const [vis, setVis] = useState<L.Visibility>("closed");
  const [side, setSide] = useState<Side>("blue");
  const [code, setCode] = useState("");
  const { refreshOpen } = lb;
  useEffect(() => {
    refreshOpen();
  }, [refreshOpen]);
  const codeOk = code.replace(/[^0-9a-f]/gi, "").length >= 4;
  return (
    <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <div className="flex flex-col gap-3">
        <section className="surface flex flex-col gap-3 rounded-xl p-4">
          <h2 className="font-display text-base font-bold">Новая комната</h2>
          <Seg
            label="Кто может войти"
            value={vis}
            onChange={setVis}
            options={[
              { v: "closed", l: <><Lock className="mr-1.5 size-4" />По ссылке</> },
              { v: "open", l: <><Globe className="mr-1.5 size-4" />Открытая</> },
            ]}
          />
          <p className="-mt-1 text-xs text-txt-3">{vis === "closed" ? "Войдёт только тот, кому ты дашь ссылку." : "Комната будет в списке — войти может любой."}</p>
          <Seg
            label="Твоя сторона"
            value={side}
            onChange={setSide}
            options={[
              { v: "blue", l: "Я за синих", cls: "text-blue" },
              { v: "red", l: "Я за красных", cls: "text-red" },
            ]}
          />
          <button type="button" disabled={lb.busy} onClick={() => lb.create(vis, side)} className="press flex h-11 items-center justify-center gap-2 rounded-md bg-txt text-sm font-bold text-txt-inv disabled:opacity-40">
            <Swords className="size-4" /> Создать комнату
          </button>
        </section>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (codeOk) lb.join(code.trim().toLowerCase());
          }}
          className="surface flex flex-col gap-2 rounded-xl p-4"
        >
          <h2 className="font-display text-base font-bold">Войти по коду</h2>
          <div className="flex gap-2">
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.slice(0, 32))}
              placeholder="Код из ссылки"
              aria-label="Код комнаты"
              className="glass-ctl h-11 min-w-0 flex-1 rounded-md px-3 font-mono text-sm outline-none"
            />
            <button type="submit" disabled={!codeOk || lb.busy} className="press h-11 shrink-0 rounded-md bg-txt px-4 text-sm font-bold text-txt-inv disabled:opacity-40">
              Войти
            </button>
          </div>
        </form>
      </div>
      <section className="surface flex min-h-[16rem] flex-col gap-2 rounded-xl p-4 lg:min-h-0">
        <div className="flex items-center gap-2">
          <h2 className="flex-1 font-display text-base font-bold">Открытые комнаты</h2>
          <IconBtn onClick={refreshOpen} label="Обновить список">
            <RefreshCw className={cn("size-4", lb.busy && "animate-spin")} />
          </IconBtn>
        </div>
        {lb.open.length === 0 ? (
          <p className="py-8 text-center text-sm text-txt-3">Сейчас открытых комнат нет. Создай свою — или позови друга по ссылке.</p>
        ) : (
          <ul className="scroll-thin flex min-h-0 flex-col gap-1.5 overflow-y-auto">
            {lb.open.map((r) => {
              const free = r.status === "waiting";
              return (
                <li key={r.id} className="glass-inset flex items-center gap-3 rounded-lg px-3 py-2">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-mono text-sm font-bold">{r.code}</span>
                    <span className="block truncate text-xs text-txt-3">
                      {free ? `ждёт соперника · хозяин за ${r.blue ? "синих" : "красных"}` : r.status === "drafting" ? `идёт драфт · ход ${r.actions.length + 1} из ${TOURNAMENT.length}` : "драфт окончен"}
                    </span>
                  </span>
                  <button type="button" disabled={lb.busy} onClick={() => lb.join(r.code)} className={cn("press flex h-9 shrink-0 items-center gap-1.5 rounded-md px-3 text-sm font-bold", free ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}>
                    {free ? (
                      "Играть"
                    ) : (
                      <>
                        <Eye className="size-4" /> Смотреть
                      </>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

// ── Комната ──
function RoomView({ lb, room, draft, model }: { lb: Lobby; room: L.Room; draft: DraftState; model: DraftModel | null }) {
  const [sel, setSel] = useState<string | null>(null);
  const step = currentStep(draft);
  const spectator = !lb.mySide;
  useEffect(() => setSel(null), [draft.actions.length]);

  const head = <RoomHead lb={lb} room={room} />;
  if (room.status === "waiting") return (
    <>
      {head}
      <Waiting lb={lb} room={room} />
    </>
  );
  if (room.status === "closed") return (
    <>
      {head}
      <Center>
        Комната закрыта.
        <button type="button" onClick={() => lb.leave(false)} className="press mt-3 block w-full rounded-md bg-txt px-4 py-2.5 text-sm font-bold text-txt-inv">
          В лобби
        </button>
      </Center>
    </>
  );
  if (!model) return (
    <>
      {head}
      <Center>Загружаем чемпионов…</Center>
    </>
  );

  const done = room.status === "done";
  const action = done ? (
    <div className="surface flex shrink-0 items-center gap-2.5 rounded-xl p-2 shadow-pop">
      <span className="min-w-0 flex-1 truncate px-1 text-sm font-bold">Драфт окончен</span>
      <button type="button" onClick={() => lb.leave(false)} className="press h-11 shrink-0 rounded-md bg-txt px-4 text-sm font-bold text-txt-inv">
        В лобби
      </button>
    </div>
  ) : lb.myTurn && step ? (
    <ActionBar kind={step.kind} side={step.side} sel={sel} model={model} onLock={() => sel && lb.pick(sel)} onSkip={() => lb.pick(null)} />
  ) : (
    <div className="surface flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-txt-2">
      {spectator ? <Eye className="size-4 shrink-0" /> : <Timer className="size-4 shrink-0" />}
      <span className="min-w-0 flex-1 truncate">
        {step ? (
          <>
            {spectator ? "Ходят" : "Ход соперника"}: <b className={sideText(step.side)}>{SIDE_RU[step.side]}</b> {step.kind === "ban" ? "банят" : "берут"}
          </>
        ) : (
          "…"
        )}
      </span>
    </div>
  );
  const picker = !spectator && !done && (
    <Picker st={draft} model={model} locked={!lb.myTurn || lb.busy} sel={sel} best={null} onSelect={setSel} />
  );
  const prev = (s: Side) => (lb.myTurn && step?.side === s ? sel : null);
  const who = (s: Side) => {
    const id = s === "blue" ? room.blue : room.red;
    const n = id ? lb.names[id] ?? "…" : "ждём…";
    return lb.mySide === s ? `${n} · ты` : n;
  };
  return (
    <>
      {head}
      {/* ПК: Синие | выбор | Красные — в один экран */}
      <div className={cn("hidden min-h-0 flex-1 gap-3 lg:grid", spectator || done ? "lg:grid-cols-2" : "lg:grid-cols-[minmax(210px,1fr)_minmax(0,2.6fr)_minmax(210px,1fr)]")}>
        <TeamColumn side="blue" st={draft} model={model} who={who("blue")} me={lb.mySide === "blue"} preview={prev("blue")} />
        {picker && (
          <div className="surface flex min-h-0 min-w-0 flex-col gap-3 rounded-xl p-3">
            {picker}
            {action}
          </div>
        )}
        <TeamColumn side="red" st={draft} model={model} who={who("red")} me={lb.mySide === "red"} preview={prev("red")} mirror />
      </div>
      {(spectator || done) && <div className="hidden lg:block">{action}</div>}
      {/* Планшет и телефон */}
      <div className="flex flex-col gap-3 lg:hidden">
        <TeamStrip side="blue" st={draft} model={model} who={who("blue")} me={lb.mySide === "blue"} preview={prev("blue")} />
        <TeamStrip side="red" st={draft} model={model} who={who("red")} me={lb.mySide === "red"} preview={prev("red")} />
        {picker && <div className="surface flex min-w-0 flex-col gap-3 rounded-xl p-3">{picker}</div>}
        <div className="sticky bottom-3 z-10">{action}</div>
      </div>
    </>
  );
}

// Шапка комнаты: игроки, чей ход + таймер, код/ссылка, зрители, кто я
function RoomHead({ lb, room }: { lb: Lobby; room: L.Room }) {
  const nick = (id: string | null) => (id ? lb.names[id] ?? "…" : "ждём…");
  const turn = lb.turn;
  return (
    <div className="surface flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 rounded-xl px-3 py-2">
      <div className="flex min-w-0 basis-full items-center gap-2 text-sm font-bold sm:basis-auto sm:flex-1">
        <span className={cn("min-w-0 truncate rounded-md px-2 py-1 text-blue", turn === "blue" && "bg-blue/15 ring-1 ring-blue/50")}>{nick(room.blue)}</span>
        <span className="shrink-0 text-xs text-txt-3">vs</span>
        <span className={cn("min-w-0 truncate rounded-md px-2 py-1 text-red", turn === "red" && "bg-red/15 ring-1 ring-red/50")}>{nick(room.red)}</span>
        {room.status === "drafting" && <TurnTimer room={room} mine={lb.myTurn} />}
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs text-txt-2">
        <span className="glass-ctl flex h-8 items-center gap-1 rounded-md px-2" title={room.visibility === "open" ? "Открытая — в общем списке" : "Закрытая — только по ссылке"}>
          {room.visibility === "open" ? <Globe className="size-3.5" /> : <Lock className="size-3.5" />}
          <span className="font-mono font-bold">{room.code}</span>
        </span>
        <span className="glass-ctl flex h-8 items-center gap-1 rounded-md px-2" title="Зрители сейчас">
          <Eye className="size-3.5" />
          {lb.viewers}
        </span>
        <span className={cn("flex h-8 items-center rounded-md px-2 font-semibold", lb.mySide ? (lb.mySide === "blue" ? "bg-blue/15 text-blue" : "bg-red/15 text-red") : "glass-ctl")}>
          {lb.mySide ? `Ты за ${lb.mySide === "blue" ? "синих" : "красных"}` : "Ты зритель"}
        </span>
        {lb.inviteLink && <CopyLink link={lb.inviteLink} compact />}
      </div>
    </div>
  );
}

// Таймер хода — отдельный компонент: каждую секунду перерисовывается только он
const TurnTimer = memo(function TurnTimer({ room, mine }: { room: L.Room; mine: boolean }) {
  const s = useSecondsLeft(room);
  if (s == null) return null;
  const low = s <= 10;
  return (
    <span className={cn("ml-1 flex shrink-0 items-center gap-1 rounded-md px-2 py-1 tabular-nums", low ? "bg-bad/20 text-bad" : mine ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")} title="Секунд на ход">
      <Timer className="size-3.5" />
      {s}
    </span>
  );
});

function CopyLink({ link, compact }: { link: string; compact?: boolean }) {
  const [done, setDone] = useState(false);
  const copy = () => {
    navigator.clipboard?.writeText(link).then(
      () => {
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      },
      () => {},
    );
  };
  return (
    <button type="button" onClick={copy} className={cn("press flex items-center gap-1.5 rounded-md font-semibold", compact ? "glass-ctl h-8 px-2 text-xs" : "h-11 bg-txt px-4 text-sm text-txt-inv")}>
      {done ? <Check className="size-4" /> : <Copy className="size-4" />}
      {done ? "Скопировано" : compact ? "Ссылка" : "Скопировать ссылку"}
    </button>
  );
}

function Waiting({ lb, room }: { lb: Lobby; room: L.Room }) {
  return (
    <div className="surface mx-auto flex w-full max-w-lg flex-col items-center gap-3 rounded-xl p-5 text-center">
      <h2 className="font-display text-lg font-bold">Ждём соперника</h2>
      <p className="text-sm text-txt-2">
        {room.visibility === "open" ? "Комната в общем списке — войти может любой. Или отправь ссылку другу:" : "Комната закрытая — отправь ссылку другу. Кто войдёт вторым, тот и соперник, остальные — зрители."}
      </p>
      {lb.inviteLink && (
        <div className="glass-inset w-full truncate rounded-md px-3 py-2 font-mono text-xs text-txt-2" title={lb.inviteLink}>
          {lb.inviteLink}
        </div>
      )}
      {lb.inviteLink && <CopyLink link={lb.inviteLink} />}
      <button type="button" disabled={lb.busy} onClick={() => lb.leave(true)} className="press glass-ctl flex h-10 items-center gap-1.5 rounded-md px-3 text-sm font-semibold text-txt-2">
        <LogOut className="size-4" /> Закрыть комнату
      </button>
      <p className="text-[11px] text-txt-3">Закрыть можно, пока соперник не пришёл. Начатый драфт не бросить: ходы идут по таймеру, вернуться можно по той же ссылке.</p>
    </div>
  );
}

// ══════════ ДЕМО для макета (без сервера) ══════════
// Те же поля и действия, что у useLobby. Соперник ходит сам через ~1,5 сек; зрителей трое; открытые комнаты выдуманы.
function useLobbyDemo(code: string | null): Lobby {
  const [me, setMe] = useState<L.Me>({ id: "me", nick: null } as L.Me);
  const [phase, setPhase] = useState<Lobby["phase"]>("need-nick");
  const [room, setRoom] = useState<L.Room | null>(null);
  const [model, setModel] = useState<DraftModel | null>(null);
  useEffect(() => {
    loadDraftModel(RANK).then(setModel);
  }, []);
  const mk = (p: Partial<L.Room>): L.Room => ({ id: "r" + Math.random(), code: "a1b2c3", host: "me", blue: "me", red: null, visibility: "closed", status: "waiting", actions: [], locked: [], step_deadline: null, created_at: "", updated_at: "", ...p });
  const open = useMemo<L.Room[]>(
    () => [mk({ code: "7f3e21", host: "x", blue: "x", visibility: "open" }), mk({ code: "c09d4a", host: "y", blue: "y", red: "z", visibility: "open", status: "drafting", actions: ["1", "2", "3"] })],
    [],
  );
  const deadline = () => new Date(Date.now() + L.MOVE_SECONDS * 1000).toISOString();
  const mySide: Side | null = room ? (room.blue === "me" ? "blue" : room.red === "me" ? "red" : null) : null;
  const turn = room?.status === "drafting" ? TOURNAMENT[room.actions.length]?.side ?? null : null;
  const myTurn = !!turn && turn === mySide;
  // соперник: через 1,5 сек приходит; на своём ходу через 1,5 сек берёт случайного свободного
  useEffect(() => {
    if (!room || !model) return;
    if (room.status === "waiting") {
      const t = setTimeout(() => setRoom((r) => r && { ...r, [r.blue ? "red" : "blue"]: "bot", status: "drafting", step_deadline: deadline() }), 1500);
      return () => clearTimeout(t);
    }
    if (room.status === "drafting" && turn && !myTurn) {
      const t = setTimeout(() => {
        setRoom((r) => {
          if (!r) return r;
          const taken = new Set([...r.actions, ...r.locked]);
          const free = model.heroes.filter((h) => !taken.has(h));
          const h = free[Math.floor(Math.random() * Math.min(free.length, 25))];
          const actions = [...r.actions, h];
          return { ...r, actions, status: actions.length >= TOURNAMENT.length ? "done" : "drafting", step_deadline: deadline() };
        });
      }, 1500);
      return () => clearTimeout(t);
    }
  }, [room, model, turn, myTurn]);
  const draft = useMemo(() => (room ? L.toDraft(room) : null), [room]);
  const noop = async () => null;
  return {
    phase,
    me,
    room,
    role: mySide ? "player" : room ? "spectator" : null,
    mySide,
    turn,
    myTurn,
    names: { me: me.nick ?? "Ты", bot: "Соперник (демо)", x: "Гость", y: "Ari_main", z: "Garen42" },
    viewers: room ? 3 : 0,
    open,
    error: null,
    busy: false,
    saveNick: async (n: string) => {
      setMe((m) => ({ ...m, nick: n }));
      if (code) {
        setRoom(mk({ code, blue: "bot", red: "me", status: "drafting", step_deadline: deadline() }));
        setPhase("room");
      } else setPhase("home");
    },
    create: async (visibility: L.Visibility, side: Side) => {
      setRoom(mk({ visibility, blue: side === "blue" ? "me" : null, red: side === "red" ? "me" : null }));
      setPhase("room");
    },
    join: async (c: string) => {
      const r = open.find((x) => x.code === c);
      setRoom(r && r.status === "drafting" ? { ...r, step_deadline: deadline() } : mk({ code: c, blue: "x", red: "me", status: "drafting", step_deadline: deadline() }));
      setPhase("room");
    },
    pick: async (h: string | null) => {
      setRoom((r) => {
        if (!r) return r;
        const actions = [...r.actions, h];
        return { ...r, actions, status: actions.length >= TOURNAMENT.length ? "done" : "drafting", step_deadline: deadline() };
      });
    },
    refreshOpen: noop,
    leave: async () => {
      setRoom(null);
      setPhase("home");
    },
    inviteLink: room ? L.inviteLink(room.code) : null,
    draft,
  } as unknown as Lobby;
}
