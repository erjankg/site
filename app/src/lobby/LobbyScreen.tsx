// Лобби драфта «игрок против игрока» (v2). Логика — useLobby / useLobbyReview (Claude Code), здесь только вид.
//  • лобби: новая комната (по ссылке / открытая, сторона, таймер 30/45/60/90/без, глобал-баны), войти по коду,
//    открытые комнаты, мои драфты (история);
//  • приглашение мне — плашка сверху, где бы я ни был (принять / отклонить);
//  • комната, ждём соперника: хозяину — две ссылки (капитан / зрители), онлайн — позвать капитаном или зрителем,
//    настройки (меняются, пока соперник не пришёл);
//  • драфт: доски и пикер драфтера, таймер отдельным компонентом, глобал-баны полоской;
//  • конец: оценка ИИ («Итог»), разбор ходов, оценка 1–10; брошенный драфт закрыт, доска видна, какой была.
// В макете (VITE_LOCAL_IMG) сервера нет — «демо» с выдуманным соперником, помечено плашкой.
import { memo, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, Copy, Check, Eye, Lock, Globe, RefreshCw, Swords, Timer, LogOut, LogIn, Crown, Ban, Plus, History, UserPlus, UserRound, Trash2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { ChampionIcon } from "@/components/ChampionIcon";
import type { TRank } from "@/live/types";
import { loadDraftModel, type DraftModel } from "@/draft/model";
import { TOURNAMENT, currentStep, picksOf, type DraftState, type Side } from "@/draft/rules";
import { Frame, TeamColumn, TeamStrip, Picker, ActionBar, IconBtn, Seg, SIDE_RU, sideText, ForecastView, MoveReview, ChampSheet, ruName, champOf } from "@/draft/DraftScreen";
import { useLobby, useSecondsLeft } from "./useLobby";
import { useLobbyReview, type LobbyReview } from "./review";
import { MoveScore, useOwnMoveMark } from "@/draft/MoveScore";
import * as L from "./lobby";
import { useMediaQuery } from "@/app/useRailMode";
import { BackStep } from "@/look/BackStep";
import { ConfirmSheet } from "@/look/parts";

const DEMO = import.meta.env.VITE_LOCAL_IMG === "1";
const RANK: TRank = "challenger";

export const ERR_RU: Record<string, string> = {
  room_not_found: "Комната не найдена — проверь ссылку или код.",
  not_your_turn: "Сейчас не твой ход.",
  hero_taken: "Этого чемпиона уже взяли, забанили или он в глобал-бане.",
  pick_required: "Пик пропустить нельзя — выбери чемпиона.",
  unknown_hero: "Такого чемпиона нет в базе.",
  not_drafting: "Драфт ещё не начался или уже закончился.",
  cannot_close: "Начатый драфт закрыть нельзя.",
  network: "Нет связи с сервером. Проверь интернет и попробуй ещё раз.",
  no_profile: "Сначала введи ник.",
  bad_args: "Что-то пошло не так. Попробуй ещё раз.",
  not_signed_in: "Не удалось войти. Обнови страницу.",
  not_member: "Ты не участник этой комнаты.",
  not_done: "Оценивать можно, когда драфт закончится.",
  cannot_change: "Настройки уже не поменять — соперник пришёл.",
  cannot_invite: "Приглашать может только хозяин комнаты.",
  seat_taken: "Место капитана уже занято — можно позвать только зрителем.",
  too_many_invites: "Слишком много приглашений — подожди немного.",
  invite_expired: "Приглашение устарело.",
};
const SECONDS: { v: L.RoomSettings["seconds"]; l: string }[] = [
  { v: 30, l: "30 с" },
  { v: 45, l: "45 с" },
  { v: 60, l: "60 с" },
  { v: 90, l: "90 с" },
  { v: null, l: "Без" },
];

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

const useBoard = () => {
  const phone = useMediaQuery("(max-width: 599px)");
  return phone;
};

function useModel() {
  const [model, setModel] = useState<DraftModel | null>(null);
  useEffect(() => {
    let live = true;
    loadDraftModel(RANK).then((m) => live && setModel(m));
    return () => {
      live = false;
    };
  }, []);
  return model;
}

function LobbyBody({ lb, onExit }: { lb: Lobby; onExit: () => void }) {
  const model = useModel();
  const inRoom = lb.phase === "room";
  const live = inRoom && lb.room?.status === "drafting" && !!lb.mySide; // драфт идёт, я играю
  const [ask, setAsk] = useState(false);
  const leave = () => (inRoom ? lb.leave(false) : onExit());
  const exit = () => (live ? setAsk(true) : leave());
  const err = lb.actionError ?? (lb.phase !== "error" ? lb.error : null);
  const phone = useMediaQuery("(max-width: 599px)");
  const board = useBoard() && lb.phase === "room" && !!lb.room && lb.room.status !== "waiting";
  return (
    <Frame className={board ? "nw-frame" : undefined}>
      {/* «Назад» телефона из комнаты — в лобби, а посреди драфта сначала спрашивает */}
      {inRoom && <BackStep onBack={exit} />}
      {ask && live && (
        <ConfirmSheet
          title="Выйти из драфта?"
          text={`${lb.room?.move_seconds === null ? "Соперник останется ждать твоего хода." : "Таймер хода без тебя не остановится."} Вернуться можно в «Мои драфты» или по ссылке комнаты.`}
          yes="Выйти"
          no="Остаться"
          onYes={leave}
          onClose={() => setAsk(false)}
        />
      )}
      <div className="flex shrink-0 items-center gap-2">
        <IconBtn onClick={exit} label={lb.phase === "room" ? "Выйти в лобби" : "Назад — к выбору драфта"}>
          <ArrowLeft className="size-5" />
        </IconBtn>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-xl font-extrabold leading-tight"><span className="hidden sm:inline">Драфт против игрока</span><span className="sm:hidden">Против игрока</span></h1>
          <p className="truncate text-xs text-txt-3"><span className="sm:hidden">{DEMO ? <span className="font-semibold text-gold">демо — без сервера</span> : "оценка ИИ в конце"}</span><span className="hidden sm:inline">лобби · второй капитан и зрители · оценка ИИ после драфта</span></p>
        </div>
        {DEMO && !phone && <span className="shrink-0 rounded-md bg-gold/15 px-2 py-1 text-xs font-bold text-gold">демо — без сервера</span>}
        {lb.me?.nick && <Account lb={lb} />}
      </div>

      {/* Вернулся от Google, а этот Google уже привязан к другому аккаунту (например, входил раньше с телефона) */}
      {lb.me?.googleTaken && (
        <div role="alert" className="surface flex shrink-0 flex-wrap items-center gap-2 rounded-xl border border-gold/40 px-3 py-2">
          <span className="min-w-0 flex-1 text-sm">
            Этот Google уже привязан к другому аккаунту — например, ты входил раньше с телефона.{" "}
            <span className="text-txt-3">Можно войти в тот аккаунт; гость этого браузера останется как был.</span>
          </span>
          <button type="button" disabled={lb.busy} onClick={lb.switchToGoogle} className="press h-9 shrink-0 rounded-md bg-txt px-4 text-sm font-bold text-txt-inv">
            Войти в тот аккаунт
          </button>
        </div>
      )}

      {/* Приглашения мне — видно сразу, где бы я ни был в лобби */}
      {lb.incoming.map((inv) => (
        <div key={inv.id} role="alert" className="surface flex shrink-0 flex-wrap items-center gap-2 rounded-xl border border-gold/40 px-3 py-2">
          <UserPlus className="size-5 shrink-0 text-gold" />
          <span className="min-w-0 flex-1 text-sm">
            <b>{inv.fromNick ?? "Игрок"}</b> зовёт тебя {inv.role === "player" ? "вторым капитаном" : "зрителем"}
          </span>
          <button type="button" disabled={lb.busy} onClick={() => lb.declineInvite(inv)} className="press glass-ctl h-9 rounded-md px-3 text-sm font-semibold text-txt-2">
            Отклонить
          </button>
          <button type="button" disabled={lb.busy} onClick={() => lb.acceptInvite(inv)} className="press h-9 rounded-md bg-txt px-4 text-sm font-bold text-txt-inv">
            Принять
          </button>
        </div>
      ))}

      {err && (
        <p role="alert" className="surface shrink-0 rounded-xl border border-bad/40 px-3 py-2 text-sm text-bad">
          {ERR_RU[err] ?? ERR_RU.bad_args}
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
      {lb.phase === "need-nick" && <NickForm busy={lb.busy} onSave={lb.saveNick} google={lb.me?.guest ? <GoogleButton lb={lb} /> : null} />}
      {lb.phase === "home" && <Home lb={lb} model={model} />}
      {lb.phase === "room" && lb.room && lb.draft && <RoomView lb={lb} room={lb.room} draft={lb.draft} model={model} />}
    </Frame>
  );
}

// Ник в шапке: гость — кнопка «Войти через Google»; вошёл — ник и пометка «Google».
// Нажатие на ник — маленькое окно аккаунта, там «Удалить аккаунт» (с подтверждением).
function Account({ lb }: { lb: Lobby }) {
  const me = lb.me!;
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  return (
    <span className="relative flex shrink-0 items-center gap-1.5">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((v) => !v)}
        title="Аккаунт"
        className={cn("press flex h-10 items-center gap-1.5 rounded-md px-2.5 text-sm font-semibold sm:px-3", open ? "bg-txt text-txt-inv" : "glass-ctl")}
      >
        <UserRound className="size-4 sm:hidden" />
        <span className="hidden max-w-[10rem] truncate sm:inline">{me.nick}</span>
        <span className={cn("hidden rounded-[5px] px-1.5 py-0.5 text-xs font-bold sm:inline", open ? "bg-txt-inv/10 text-txt-inv/70" : me.guest ? "bg-txt/10 text-txt-3" : "bg-good/15 text-good")}>{me.guest ? "гость" : "Google"}</span>
      </button>
      {me.guest && <GoogleButton lb={lb} compact />}
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} role="presentation" />
          <BackStep onBack={() => setOpen(false)} />
          <div data-pop="" role="dialog" aria-label="Аккаунт" className="surface absolute right-0 top-12 z-50 flex w-[min(18rem,calc(100vw-2rem))] flex-col gap-2 rounded-xl p-3 shadow-pop">
            <div className="flex items-center gap-2">
              <span className="min-w-0 flex-1 truncate font-semibold">{me.nick}</span>
              <span className={cn("rounded-[5px] px-1.5 py-0.5 text-xs font-bold", me.guest ? "bg-txt/10 text-txt-3" : "bg-good/15 text-good")}>{me.guest ? "гость" : "Google"}</span>
            </div>
            <p className="text-xs text-txt-3">
              {me.guest ? "Ник и история драфтов хранятся только в этом браузере." : "Вход через Google: история драфтов с тобой на любом устройстве."}
            </p>
            <a href="#profile" className="press flex h-10 items-center justify-center gap-1.5 rounded-md bg-txt text-sm font-bold text-txt-inv">
              <UserRound className="size-4" />
              Мой профиль
            </a>
            <button
              type="button"
              disabled={lb.busy}
              onClick={() => {
                setOpen(false);
                setConfirm(true);
              }}
              className="press glass-ctl flex h-10 items-center justify-center gap-1.5 rounded-md text-sm font-semibold text-bad disabled:opacity-40"
            >
              <Trash2 className="size-4" />
              Удалить аккаунт
            </button>
          </div>
        </>
      )}
      {confirm && <DeleteConfirm nick={me.nick ?? ""} google={!me.guest} onDelete={lb.deleteAccount} onClose={() => setConfirm(false)} />}
    </span>
  );
}

// Подтверждение: удаление навсегда. Безопасная кнопка — белая, удаление — красная.
export function DeleteConfirm({ nick, google, onDelete, onClose }: { nick: string; google: boolean; onDelete: () => Promise<unknown>; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  // Окно стоит внутри карточки со стеклом (backdrop-filter), поэтому «на весь экран» для него — это размер карточки.
  // Выносим его в body — встаёт поверх страницы, как остальные окна.
  const win = (
    <div data-scrim="" className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-3" onClick={() => !busy && onClose()} role="presentation">
      <div data-sheet="auto" role="alertdialog" aria-modal="true" aria-labelledby="del-h" onClick={(e) => e.stopPropagation()} className="surface flex w-full max-w-md flex-col gap-3 rounded-xl p-4 shadow-pop sm:p-5">
        <div className="flex items-start gap-2">
          <h2 id="del-h" className="min-w-0 flex-1 font-display text-lg font-extrabold">Удалить аккаунт навсегда?</h2>
          <IconBtn onClick={onClose} label="Отмена">
            <X className="size-5" />
          </IconBtn>
        </div>
        <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-txt-2">
          <li>Сотрутся ник <b className="text-txt">{nick}</b>, профиль, история драфтов, оценки и приглашения{google ? ", вход через Google и тир-листы в аккаунте" : ""}.</li>
          <li>Начатые и ждущие комнаты закроются.</li>
          <li>У соперников драфты останутся, но без твоего ника.</li>
        </ul>
        <p className="text-sm font-semibold text-bad">Вернуть будет нельзя.</p>
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <button type="button" disabled={busy} onClick={onClose} className="press h-11 rounded-md bg-txt px-4 text-sm font-bold text-txt-inv disabled:opacity-40 sm:flex-1">
            Отмена
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onDelete();
              } finally {
                setBusy(false);
                onClose();
              }
            }}
            className="press flex h-11 items-center justify-center gap-1.5 rounded-md bg-bad px-4 sm:flex-1 text-sm font-bold text-white disabled:opacity-40"
          >
            <Trash2 className="size-4" />
            {busy ? "Удаляем…" : "Удалить навсегда"}
          </button>
        </div>
      </div>
    </div>
  );
  return createPortal(win, document.body);
}

function GoogleButton({ lb, compact }: { lb: Lobby; compact?: boolean }) {
  return (
    <button
      type="button"
      disabled={lb.busy}
      // Решение Эржана: «Войти через Google» в лобби ведёт в «Профиль» (там Google и One Tap)
      onClick={() => {
        void lb;
        location.hash = "profile";
      }}
      title="Ник, история и оценки останутся и будут видны с любого устройства"
      className={cn("press flex shrink-0 items-center justify-center gap-1.5 rounded-md bg-txt font-bold text-txt-inv disabled:opacity-40", compact ? "h-10 px-3 text-sm" : "h-11 px-4 text-sm")}
    >
      <LogIn className="size-4" />
      {compact ? (
        <>
          <span className="sm:hidden">Google</span>
          <span className="hidden sm:inline">Войти через Google</span>
        </>
      ) : (
        "Войти через Google"
      )}
    </button>
  );
}

function Center({ children }: { children: React.ReactNode }) {
  return <div className="surface grid min-h-[40vh] flex-1 place-items-center rounded-xl p-6 text-center text-sm text-txt-2"><div>{children}</div></div>;
}

// ── Ник гостя (2–24 символа) ──
export function NickForm({ busy, onSave, google }: { busy: boolean; onSave: (n: string) => void; google?: React.ReactNode }) {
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
      <p className="text-sm text-txt-2">Ник увидит соперник и зрители. Почта и пароль не нужны — можно зайти гостем.</p>
      <input autoFocus value={nick} onChange={(e) => setNick(e.target.value.slice(0, 24))} placeholder="Ник, 2–24 символа" aria-label="Ник" className="glass-ctl h-11 rounded-md px-3 text-base font-semibold outline-none" />
      <button type="submit" disabled={!ok || busy} className="press h-11 rounded-md bg-txt text-sm font-bold text-txt-inv disabled:opacity-40">
        {busy ? "Сохраняем…" : "Дальше"}
      </button>
      {google && (
        <>
          <span className="flex items-center gap-2 text-xs text-txt-3">
            <span className="h-px flex-1 bg-line" />
            или
            <span className="h-px flex-1 bg-line" />
          </span>
          {google}
          <p className="text-center text-xs text-txt-3">С Google ник и история драфтов будут с тобой на любом устройстве.</p>
        </>
      )}
    </form>
  );
}

// ── Настройки комнаты: кто может войти, таймер, глобал-баны (и сторона — только при создании) ──
function SettingsCard({
  model,
  vis,
  setVis,
  st,
  setSt,
  side,
  setSide,
  title,
  footer,
}: {
  model: DraftModel | null;
  vis: L.Visibility;
  setVis: (v: L.Visibility) => void;
  st: L.RoomSettings;
  setSt: (s: L.RoomSettings) => void;
  side?: Side;
  setSide?: (s: Side) => void;
  title: string;
  footer?: React.ReactNode;
}) {
  const [bans, setBans] = useState(false);
  return (
    <section className="surface flex flex-col gap-3 rounded-xl p-4">
      <h2 className="font-display text-base font-bold">{title}</h2>
      <div className="grid gap-1">
        <span className="text-xs text-txt-3">Кто может войти</span>
        <Seg
          label="Кто может войти"
          value={vis}
          onChange={setVis}
          options={[
            { v: "closed", l: <><Lock className="mr-1.5 size-4" />По ссылке</> },
            { v: "open", l: <><Globe className="mr-1.5 size-4" />Открытая</> },
          ]}
        />
      </div>
      {side && setSide && (
        <div className="grid gap-1">
          <span className="text-xs text-txt-3">Твоя сторона</span>
          <Seg
            label="Твоя сторона"
            value={side}
            onChange={setSide}
            options={[
              { v: "blue", l: "Синие", cls: "text-blue" },
              { v: "red", l: "Красные", cls: "text-red" },
            ]}
          />
        </div>
      )}
      <div className="grid gap-1">
        <span className="text-xs text-txt-3">Время на ход</span>
        <Seg label="Время на ход" value={st.seconds ?? 0} onChange={(v) => setSt({ ...st, seconds: (v || null) as L.RoomSettings["seconds"] })} options={SECONDS.map((x) => ({ v: x.v ?? 0, l: x.l }))} />
      </div>
      <div className="grid gap-1">
        <span className="text-xs text-txt-3">Глобал-бан — нельзя ни взять, ни забанить (забагован или только вышел)</span>
        <button type="button" onClick={() => setBans(true)} className="press glass-inset flex min-h-11 items-center gap-2 rounded-md px-2 py-1.5 text-left">
          <Ban className="size-4 shrink-0 text-txt-3" />
          {st.locked.length && model ? (
            <span className="flex min-w-0 flex-1 flex-wrap gap-1">
              {st.locked.map((h) => (
                <span key={h} title={ruName(model.keyOf[h])} className="overflow-hidden rounded-[5px]">
                  <ChampionIcon id={champOf(model.keyOf[h])?.id ?? model.keyOf[h]} size={28} className="grayscale" />
                </span>
              ))}
            </span>
          ) : (
            <span className="flex-1 text-xs text-txt-3">нет — нажми, чтобы добавить</span>
          )}
          <Plus className="size-4 shrink-0 text-txt-2" />
        </button>
      </div>
      {footer}
      {bans && model && (
        <ChampSheet
          title="Глобал-баны"
          hint="Нажми — добавить или убрать. Этих чемпионов нельзя взять и нельзя забанить."
          model={model}
          picked={st.locked}
          onToggle={(h) => setSt({ ...st, locked: st.locked.includes(h) ? st.locked.filter((x) => x !== h) : [...st.locked, h] })}
          onClose={() => setBans(false)}
        />
      )}
    </section>
  );
}

// ── Лобби: создать комнату, войти по коду, открытые комнаты / мои драфты ──
function Home({ lb, model }: { lb: Lobby; model: DraftModel | null }) {
  const [vis, setVis] = useState<L.Visibility>("closed");
  const [side, setSide] = useState<Side>("blue");
  const [st, setSt] = useState<L.RoomSettings>(L.DEFAULT_SETTINGS);
  const [code, setCode] = useState("");
  const [tab, setTab] = useState<"open" | "history">("open");
  const { refreshOpen, loadHistory } = lb;
  useEffect(() => {
    if (tab === "open") refreshOpen();
    else loadHistory();
  }, [tab, refreshOpen, loadHistory]);
  const codeOk = code.replace(/[^0-9a-f]/gi, "").length >= 4;
  return (
    <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <div className="scroll-thin flex min-h-0 flex-col gap-3 lg:overflow-y-auto">
        <SettingsCard
          model={model}
          title="Новая комната"
          vis={vis}
          setVis={setVis}
          st={st}
          setSt={setSt}
          side={side}
          setSide={setSide}
          footer={
            <button type="button" disabled={lb.busy} onClick={() => lb.create(vis, side, st)} className="press flex h-11 items-center justify-center gap-2 rounded-md bg-txt text-sm font-bold text-txt-inv disabled:opacity-40">
              <Swords className="size-4" /> Создать комнату
            </button>
          }
        />
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (codeOk) lb.join(code.trim().toLowerCase());
          }}
          className="surface flex flex-col gap-2 rounded-xl p-4"
        >
          <h2 className="font-display text-base font-bold">Войти по коду</h2>
          <div className="flex gap-2">
            <input value={code} onChange={(e) => setCode(e.target.value.slice(0, 32))} placeholder="Код из ссылки" aria-label="Код комнаты" className="glass-ctl h-11 min-w-0 flex-1 rounded-md px-3 font-mono text-sm outline-none" />
            <button type="submit" disabled={!codeOk || lb.busy} className="press h-11 shrink-0 rounded-md bg-txt px-4 text-sm font-bold text-txt-inv disabled:opacity-40">
              Войти
            </button>
          </div>
        </form>
      </div>
      <section className="surface flex min-h-[16rem] flex-col gap-2 rounded-xl p-4 lg:min-h-0">
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <Seg
              label="Список"
              value={tab}
              onChange={setTab}
              options={[
                { v: "open", l: <><Globe className="mr-1.5 size-4" />Открытые</> },
                { v: "history", l: <><History className="mr-1.5 size-4" />Мои драфты</> },
              ]}
            />
          </div>
          <IconBtn onClick={tab === "open" ? refreshOpen : loadHistory} label="Обновить список">
            <RefreshCw className={cn("size-4", lb.busy && "animate-spin")} />
          </IconBtn>
        </div>
        {tab === "history" && lb.me?.guest && (
          <div className="glass-inset flex flex-wrap items-center gap-2 rounded-lg px-3 py-2">
            <span className="min-w-0 flex-1 basis-full text-xs text-txt-2 sm:basis-auto">Ты гость — история хранится только в этом браузере. Войди через Google — она останется с тобой на любом устройстве.</span>
            <GoogleButton lb={lb} />
          </div>
        )}
        {tab === "open" ? <OpenRooms lb={lb} /> : <HistoryList lb={lb} model={model} />}
      </section>
    </div>
  );
}

function OpenRooms({ lb }: { lb: Lobby }) {
  if (lb.open.length === 0) return <p className="py-8 text-center text-sm text-txt-3">Сейчас открытых комнат нет. Создай свою — или позови друга по ссылке.</p>;
  return (
    <ul className="scroll-thin flex min-h-0 flex-col gap-1.5 overflow-y-auto">
      {lb.open.map((r) => {
        const free = r.status === "waiting";
        return (
          <li key={r.id} className="glass-inset flex items-center gap-3 rounded-lg px-3 py-2">
            <span className="min-w-0 flex-1">
              <span className="block truncate font-mono text-sm font-bold">{r.code}</span>
              <span data-full="" className="block truncate text-xs text-txt-3">
                {free ? `ждёт соперника · хозяин за ${r.blue ? "синих" : "красных"}` : r.status === "drafting" ? `идёт драфт · ход ${r.actions.length + 1} из ${TOURNAMENT.length}` : "драфт окончен"}
                {r.move_seconds === null ? " · без таймера" : r.move_seconds ? ` · ${r.move_seconds} с на ход` : ""}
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
  );
}

// История: только драфты, где я играл. Пики обеих команд маленькими иконками; «Открыть» — доска и разбор ИИ
function HistoryList({ lb, model }: { lb: Lobby; model: DraftModel | null }) {
  return <HistoryRows items={lb.history} model={model} busy={lb.busy} onOpen={lb.openHistory} />;
}

// История драфтов против игроков — общая для лобби и «Профиля»
export function HistoryRows({ items, model, busy, onOpen }: { items: L.HistoryItem[]; model: DraftModel | null; busy?: boolean; onOpen: (h: L.HistoryItem) => void }) {
  if (items.length === 0) return <p className="py-8 text-center text-sm text-txt-3">Здесь будут драфты, которые ты сыграл против игроков.</p>;
  const icons = (hs: string[], side: Side) =>
    model && (
      <span className="flex gap-0.5">
        {hs.map((h) => (
          <span key={h} className={cn("overflow-hidden rounded-[4px] ring-1", side === "blue" ? "ring-blue/50" : "ring-red/50")} title={ruName(model.keyOf[h])}>
            <ChampionIcon id={champOf(model.keyOf[h])?.id ?? model.keyOf[h]} size={22} />
          </span>
        ))}
      </span>
    );
  return (
    <ul className="scroll-thin flex min-h-0 flex-col gap-1.5 overflow-y-auto">
      {items.map((h) => {
        const st = L.historyDraft(h);
        const other: Side = h.mySide === "blue" ? "red" : "blue";
        return (
          <li key={h.id} className="glass-inset flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-lg px-3 py-2">
            <span className="min-w-0 flex-1">
              <span data-full="" className="block truncate text-sm font-bold">
                против {h.opponentNick ?? <span className="text-txt-3">—</span>} · <span className={sideText(h.mySide)}>ты за {h.mySide === "blue" ? "синих" : "красных"}</span>
              </span>
              <span className="block truncate text-xs text-txt-3">
                {new Date(h.createdAt).toLocaleDateString("ru-RU", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} ·{" "}
                {h.status === "done" ? "доигран" : h.status === "closed" ? <span className="text-bad">не доигран</span> : "ещё идёт"}
              </span>
            </span>
            <span className="flex flex-col gap-0.5">
              {icons(picksOf(st, h.mySide), h.mySide)}
              {icons(picksOf(st, other), other)}
            </span>
            <button type="button" disabled={busy} onClick={() => onOpen(h)} className="press glass-ctl h-9 shrink-0 rounded-md px-3 text-sm font-semibold text-txt-2">
              Открыть
            </button>
          </li>
        );
      })}
    </ul>
  );
}

// ── Комната ──
function RoomView({ lb, room, draft, model }: { lb: Lobby; room: L.Room; draft: DraftState; model: DraftModel | null }) {
  const mark = useOwnMoveMark(draft, model, lb.mySide);
  const [sel, setSel] = useState<string | null>(null);
  const step = currentStep(draft);
  const spectator = !lb.mySide;
  const board = useBoard();
  useEffect(() => setSel(null), [draft.actions.length]);

  const head = <RoomHead lb={lb} room={room} />;
  if (room.status === "waiting")
    return (
      <>
        {head}
        <Waiting lb={lb} room={room} model={model} />
      </>
    );
  if (!model)
    return (
      <>
        {head}
        <Center>Загружаем чемпионов…</Center>
      </>
    );

  const done = room.status === "done";
  const closed = room.status === "closed";
  const finished = done || closed;
  const action = closed ? (
    <div data-float="" className="surface flex shrink-0 items-center gap-2.5 rounded-xl p-2 shadow-pop">
      <span className="min-w-0 flex-1 px-1 text-sm">
        <b>Драфт брошен — комната закрыта.</b> <span className="text-txt-3">Доска осталась, какой была.</span>
      </span>
      <button type="button" onClick={() => lb.leave(false)} className="press h-11 shrink-0 rounded-md bg-txt px-4 text-sm font-bold text-txt-inv">
        В лобби
      </button>
    </div>
  ) : done ? (
    <div data-float="" className="surface flex shrink-0 items-center gap-2.5 rounded-xl p-2 shadow-pop">
      <span className="min-w-0 flex-1 truncate px-1 text-sm font-bold">Драфт окончен</span>
      <button type="button" onClick={() => lb.leave(false)} className="press h-11 shrink-0 rounded-md bg-txt px-4 text-sm font-bold text-txt-inv">
        В лобби
      </button>
    </div>
  ) : lb.myTurn && step ? (
    <ActionBar kind={step.kind} side={step.side} sel={sel} model={model} onLock={() => sel && lb.pick(sel)} onSkip={() => lb.pick(null)} />
  ) : (
    <div data-float="" className="surface flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm text-txt-2">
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
  const picker = !spectator && !finished && <Picker st={draft} model={model} locked={!lb.myTurn || lb.busy} sel={sel} best={null} onSelect={setSel} compact={board} />;
  const prev = (s: Side) => (lb.myTurn && step?.side === s ? sel : null);
  const who = (s: Side) => {
    const id = s === "blue" ? room.blue : room.red;
    const n = id ? lb.names[id] ?? "…" : "ждём…";
    return lb.mySide === s ? `${n} · ты` : n;
  };
  // Посередине: во время драфта — пикер; после конца — оценка ИИ и разбор
  const middle = picker ? (
    <div className="surface flex min-h-0 min-w-0 flex-col gap-3 rounded-xl p-3">
      {picker}
      {action}
    </div>
  ) : done ? (
    <Review room={room} draft={draft} model={model} mySide={lb.mySide} />
  ) : null;
  if (board)
    return (
      <>
        {head}
        <MoveScore mark={mark} />
        {room.locked.length > 0 && <GlobalBans locked={room.locked} model={model} />}
        <TeamStrip side="blue" st={draft} model={model} who={who("blue")} me={lb.mySide === "blue"} preview={prev("blue")} />
        <TeamStrip side="red" st={draft} model={model} who={who("red")} me={lb.mySide === "red"} preview={prev("red")} />
        {picker ? <section className="surface nw-pane">{picker}</section> : done ? <div className="nw-helper"><Review room={room} draft={draft} model={model} mySide={lb.mySide} /></div> : <div className="flex-1" />}
        <div className="shrink-0">{action}</div>
      </>
    );
  return (
    <>
      {head}
      <MoveScore mark={mark} />
      {room.locked.length > 0 && <GlobalBans locked={room.locked} model={model} />}
      {/* ПК: Синие | выбор (или разбор) | Красные — в один экран */}
      <div className={cn("hidden min-h-0 flex-1 gap-3 lg:grid", middle ? "lg:grid-cols-[minmax(210px,1fr)_minmax(0,2.6fr)_minmax(210px,1fr)]" : "lg:grid-cols-2")}>
        <TeamColumn side="blue" st={draft} model={model} who={who("blue")} me={lb.mySide === "blue"} preview={prev("blue")} />
        {middle}
        <TeamColumn side="red" st={draft} model={model} who={who("red")} me={lb.mySide === "red"} preview={prev("red")} mirror />
      </div>
      {!picker && <div className="hidden lg:block">{action}</div>}
      {/* Планшет и телефон */}
      <div className="flex flex-col gap-3 lg:hidden">
        {/* планшет боком: команды рядом — сетке чемпов больше места */}
        <div className="grid gap-3 md:grid-cols-2">
          <TeamStrip side="blue" st={draft} model={model} who={who("blue")} me={lb.mySide === "blue"} preview={prev("blue")} />
          <TeamStrip side="red" st={draft} model={model} who={who("red")} me={lb.mySide === "red"} preview={prev("red")} />
        </div>
        {picker && <div className="surface flex min-w-0 flex-col gap-3 rounded-xl p-3">{picker}</div>}
        {done && <Review room={room} draft={draft} model={model} mySide={lb.mySide} />}
        <div className="sticky bottom-3 z-10">{action}</div>
      </div>
    </>
  );
}

function GlobalBans({ locked, model }: { locked: string[]; model: DraftModel }) {
  return (
    <section aria-label="Глобал-баны" className="surface flex shrink-0 flex-wrap items-center gap-x-2 gap-y-1.5 rounded-xl px-3 py-2">
      <span className="flex items-center gap-1 text-xs font-semibold text-txt-3">
        <Ban className="size-3.5" /> Глобал-баны · нельзя ни взять, ни забанить:
      </span>
      {locked.map((h) => (
        <span key={h} title={ruName(model.keyOf[h])} className="overflow-hidden rounded-[5px]">
          <ChampionIcon id={champOf(model.keyOf[h])?.id ?? model.keyOf[h]} size={22} className="grayscale" />
        </span>
      ))}
    </section>
  );
}

// Шапка комнаты: игроки, чей ход + таймер, код/вид, время на ход, зрители, кто я
function RoomHead({ lb, room }: { lb: Lobby; room: L.Room }) {
  const nick = (id: string | null) => (id ? lb.names[id] ?? "…" : "ждём…");
  const turn = lb.turn;
  const noTimer = room.move_seconds === null;
  return (
    <div className="surface flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 rounded-xl px-3 py-2">
      <div className="flex min-w-0 basis-full items-center gap-2 text-sm font-bold sm:flex-1 sm:basis-auto">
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
        <span className="glass-ctl flex h-8 items-center gap-1 rounded-md px-2" title="Время на ход">
          <Timer className="size-3.5" />
          {noTimer ? "без таймера" : `${room.move_seconds ?? L.MOVE_SECONDS} с`}
        </span>
        <span className="glass-ctl flex h-8 items-center gap-1 rounded-md px-2" title="Зрители сейчас">
          <Eye className="size-3.5" />
          {lb.viewers}
        </span>
        <span className={cn("flex h-8 items-center rounded-md px-2 font-semibold", lb.mySide ? (lb.mySide === "blue" ? "bg-blue/15 text-blue" : "bg-red/15 text-red") : "glass-ctl")}>
          {lb.mySide ? `Ты за ${lb.mySide === "blue" ? "синих" : "красных"}` : "Ты зритель"}
        </span>
      </div>
    </div>
  );
}

// Таймер хода — отдельный компонент: каждую секунду перерисовывается только он. Без таймера — ничего.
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

function CopyLink({ link, label, icon }: { link: string; label: string; icon: React.ReactNode }) {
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
    <div className="glass-inset flex items-center gap-2 rounded-md p-1.5 pl-2.5">
      <span className="shrink-0 text-txt-2">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-semibold">{label}</span>
        <span className="block truncate font-mono text-xs text-txt-3" title={link}>
          {link}
        </span>
      </span>
      <button type="button" onClick={copy} className={cn("press flex h-9 shrink-0 items-center gap-1.5 rounded-md px-3 text-sm font-semibold", done ? "bg-good/20 text-good" : "bg-txt text-txt-inv")}>
        {done ? <Check className="size-4" /> : <Copy className="size-4" />}
        <span className="hidden sm:inline">{done ? "Скопировано" : "Копировать"}</span>
      </button>
    </div>
  );
}

// Ждём соперника: хозяину — пригласить (2 ссылки + онлайн) и настройки; остальным — просто ждём
function Waiting({ lb, room, model }: { lb: Lobby; room: L.Room; model: DraftModel | null }) {
  const host = room.host === lb.me?.id;
  const [vis, setVisLocal] = useState<L.Visibility>(room.visibility);
  const [st, setStLocal] = useState<L.RoomSettings>({ seconds: (room.move_seconds === undefined ? L.MOVE_SECONDS : room.move_seconds) as L.RoomSettings["seconds"], locked: room.locked });
  const save = (v: L.Visibility, s: L.RoomSettings) => {
    setVisLocal(v);
    setStLocal(s);
    lb.saveSettings(v, s);
  };
  const [sent, setSent] = useState<Record<string, L.Role>>({});
  if (!host)
    return (
      <Center>
        <h2 className="font-display text-lg font-bold text-txt">Ждём начала драфта</h2>
        <p className="mt-1">Хозяин комнаты ждёт второго капитана. Как только он придёт — драфт начнётся.</p>
      </Center>
    );
  const invite = (id: string, role: L.Role) => {
    lb.sendInvite(id, role);
    setSent((s) => ({ ...s, [id]: role }));
  };
  return (
    <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <section className="surface flex min-h-0 flex-col gap-3 rounded-xl p-4">
        <h2 className="font-display text-base font-bold">Пригласить</h2>
        {lb.links && (
          <div className="flex flex-col gap-2">
            <CopyLink link={lb.links.captain} label="Второй капитан — займёт место соперника" icon={<Crown className="size-4" />} />
            <CopyLink link={lb.links.spectator} label={room.visibility === "open" ? "Зрители — смотреть (в открытой можно и сесть, пока место свободно)" : "Зрители — только смотреть"} icon={<Eye className="size-4" />} />
          </div>
        )}
        <h3 className="mt-1 flex items-center gap-2 text-sm font-bold">
          Сейчас в лобби <span className="text-xs font-normal text-txt-3">· {lb.online.length}</span>
        </h3>
        {lb.online.length === 0 ? (
          <p className="text-xs text-txt-3">Никого нет онлайн — отправь ссылку.</p>
        ) : (
          <ul className="scroll-thin flex min-h-0 flex-col gap-1 overflow-y-auto">
            {lb.online.map((u) => (
              <li key={u.id} data-invite="" className="glass-inset flex items-center gap-2 rounded-md px-2.5 py-1.5">
                <span className="size-2 shrink-0 rounded-full bg-good" aria-hidden />
                <span className="min-w-0 flex-1 truncate text-sm font-semibold">{u.nick}</span>
                {sent[u.id] ? (
                  <span className="text-xs text-good">позван {sent[u.id] === "player" ? "капитаном" : "зрителем"}</span>
                ) : (
                  <>
                    <button type="button" disabled={lb.busy} onClick={() => invite(u.id, "player")} className="press flex h-8 shrink-0 items-center gap-1 rounded-md bg-txt px-2.5 text-xs font-bold text-txt-inv">
                      <Crown className="size-3.5" /> Капитаном
                    </button>
                    <button type="button" disabled={lb.busy} onClick={() => invite(u.id, "spectator")} className="press glass-ctl flex h-8 shrink-0 items-center gap-1 rounded-md px-2.5 text-xs font-semibold text-txt-2">
                      <Eye className="size-3.5" /> Зрителем
                    </button>
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
      <div className="scroll-thin flex min-h-0 flex-col gap-3 lg:overflow-y-auto">
        <SettingsCard
          model={model}
          title="Настройки комнаты"
          vis={vis}
          setVis={(v) => save(v, st)}
          st={st}
          setSt={(s) => save(vis, s)}
          footer={
            <>
              <p className="text-xs text-txt-3">Поменять можно, пока соперник не пришёл.</p>
              <button type="button" disabled={lb.busy} onClick={() => lb.leave(true)} className="press glass-ctl flex h-10 items-center justify-center gap-1.5 rounded-md px-3 text-sm font-semibold text-txt-2">
                <LogOut className="size-4" /> Закрыть комнату
              </button>
            </>
          }
        />
      </div>
    </div>
  );
}

// ── После драфта: оценка ИИ («Итог»), моя оценка 1–10, разбор ходов ──
function useReviewDemo(room: L.Room, draft: DraftState, model: DraftModel): LobbyReview {
  const r = useLobbyReview(room, draft, model);
  const [ratings, setRatings] = useState<LobbyReview["ratings"]>({});
  return { ...r, ratings, error: null, rate: async (target, score, comment) => setRatings((s) => ({ ...s, [target]: { target, score, comment: comment ?? null } })) };
}
const useReview: (room: L.Room, draft: DraftState, model: DraftModel) => LobbyReview = DEMO ? useReviewDemo : useLobbyReview;

function Review({ room, draft, model, mySide }: { room: L.Room; draft: DraftState; model: DraftModel; mySide: Side | null }) {
  const rv = useReview(room, draft, model);
  const [tab, setTab] = useState<"sum" | "moves">("sum");
  return (
    <section className="surface flex min-h-0 min-w-0 flex-col gap-2 rounded-xl p-3">
      <Seg
        label="Разбор"
        value={tab}
        onChange={setTab}
        options={[
          { v: "sum", l: "Оценка ИИ" },
          { v: "moves", l: `Разбор ходов${rv.comments.length ? ` · ${rv.comments.length}` : ""}` },
        ]}
      />
      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto pr-1">
        {!rv.ready ? (
          <p className="py-8 text-center text-sm text-txt-3">ИИ разбирает драфт…</p>
        ) : tab === "sum" ? (
          <div className="flex flex-col gap-3">
            {rv.fc && <ForecastView fc={rv.fc} model={model} />}
            <RateRow label="Как тебе разбор ИИ?" value={rv.ratings.overall?.score} busy={rv.busy} onRate={(n) => rv.rate("overall", n)} />
          </div>
        ) : (
          <MoveReview comments={rv.comments} model={model} mySide={mySide} />
        )}
        {rv.error && <p className="mt-2 text-xs text-bad">{ERR_RU[rv.error] ?? ERR_RU.bad_args}</p>}
      </div>
    </section>
  );
}

function RateRow({ label, value, busy, onRate }: { label: string; value?: number; busy: boolean; onRate: (n: number) => void }) {
  return (
    <div className="glass-inset flex flex-col gap-1.5 rounded-lg p-2.5">
      <span className="flex flex-wrap items-center justify-between gap-1 text-xs text-txt-2">
        {label}
        {value != null && <span className="text-good">твоя оценка {value}/10 — можно поменять</span>}
      </span>
      <div className="grid grid-cols-10 gap-1" role="radiogroup" aria-label={label}>
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            disabled={busy}
            onClick={() => onRate(n)}
            className={cn("press h-9 min-w-0 rounded-md text-sm font-bold tabular-nums", value === n ? "bg-txt text-txt-inv" : "glass-ctl text-txt-2")}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}

// ══════════ ДЕМО для макета (без сервера) ══════════
// Те же поля и действия, что у useLobby. Соперник приходит через 8 сек и ходит через ~1,5 сек; трое онлайн;
// через 6 сек в лобби приходит приглашение; история — два выдуманных драфта. Всё помечено «демо».
function useLobbyDemo(code: string | null): Lobby {
  const [me, setMe] = useState<L.Me>({ id: "me", nick: null, guest: true } as L.Me);
  const [phase, setPhase] = useState<Lobby["phase"]>("need-nick");
  const [room, setRoom] = useState<L.Room | null>(null);
  const [incoming, setIncoming] = useState<L.Invite[]>([]);
  const model = useModel();
  const mk = (p: Partial<L.Room>): L.Room => ({ id: "r" + Math.random(), code: "a1b2c3", host: "me", blue: "me", red: null, visibility: "closed", status: "waiting", actions: [], locked: [], step_deadline: null, created_at: "", updated_at: "", move_seconds: 45, ...p });
  const open = useMemo<L.Room[]>(() => [mk({ code: "7f3e21", host: "x", blue: "x", visibility: "open", move_seconds: 60 }), mk({ code: "c09d4a", host: "y", blue: "y", red: "z", visibility: "open", status: "drafting", actions: ["1", "2", "3"] })], []);
  const history = useMemo<L.HistoryItem[]>(() => {
    if (!model) return [];
    const hs = model.heroes;
    const acts = (o: number) => TOURNAMENT.map((_, i) => hs[(i * 3 + o) % hs.length]);
    return [
      { id: "h1", code: "e1e1e1", status: "done", mySide: "blue", opponentNick: "Ari_main", actions: acts(1), locked: [], moveSeconds: 45, createdAt: new Date(Date.now() - 864e5).toISOString() },
      { id: "h2", code: "e2e2e2", status: "closed", mySide: "red", opponentNick: "Garen42", actions: acts(7).slice(0, 9), locked: [], moveSeconds: 60, createdAt: new Date(Date.now() - 3 * 864e5).toISOString() },
    ] as L.HistoryItem[];
  }, [model]);
  const deadline = (r?: L.Room | null) => (r?.move_seconds === null ? null : new Date(Date.now() + (r?.move_seconds ?? 45) * 1000).toISOString());
  const mySide: Side | null = room ? (room.blue === "me" ? "blue" : room.red === "me" ? "red" : null) : null;
  const turn = room?.status === "drafting" ? TOURNAMENT[room.actions.length]?.side ?? null : null;
  const myTurn = !!turn && turn === mySide;
  useEffect(() => {
    if (phase !== "home") return;
    const t = setTimeout(() => setIncoming((v) => (v.length ? v : [{ id: "inv1", roomId: "r9", fromUser: "y", fromNick: "Ari_main", role: "player", createdAt: new Date().toISOString() }])), 6000);
    return () => clearTimeout(t);
  }, [phase]);
  useEffect(() => {
    if (!room || !model) return;
    if (room.status === "waiting") {
      const t = setTimeout(() => setRoom((r) => r && { ...r, [r.blue ? "red" : "blue"]: "bot", status: "drafting", step_deadline: deadline(r) }), 8000);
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
          return { ...r, actions, status: actions.length >= TOURNAMENT.length ? "done" : "drafting", step_deadline: deadline(r) };
        });
      }, 1500);
      return () => clearTimeout(t);
    }
  }, [room, model, turn, myTurn]);
  const draft = useMemo(() => (room ? L.toDraft(room) : null), [room]);
  const noop = async () => null;
  const enterDemo = (r: L.Room) => {
    setRoom(r);
    setPhase("room");
  };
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
    actionError: null,
    busy: false,
    links: room && room.host === "me" ? { captain: L.inviteLink(room.code) + "-c", spectator: L.inviteLink(room.code) + "-s" } : null,
    history,
    online: [
      { id: "u1", nick: "Ari_main" },
      { id: "u2", nick: "Garen42" },
      { id: "u3", nick: "Ksante_otp" },
    ],
    incoming,
    saveNick: async (n: string) => {
      setMe((m) => ({ ...m, nick: n }));
      if (code) enterDemo(mk({ code, host: "bot", blue: "bot", red: "me", status: "drafting", step_deadline: deadline() }));
      else setPhase("home");
    },
    create: async (visibility: L.Visibility, side: Side, settings: L.RoomSettings = L.DEFAULT_SETTINGS) =>
      enterDemo(mk({ visibility, blue: side === "blue" ? "me" : null, red: side === "red" ? "me" : null, move_seconds: settings.seconds, locked: settings.locked })),
    join: async (c: string) => {
      const r = open.find((x) => x.code === c);
      enterDemo(r && r.status === "drafting" ? { ...r, step_deadline: deadline(r) } : mk({ code: c, host: "x", blue: "x", red: "me", status: "drafting", step_deadline: deadline() }));
    },
    pick: async (h: string | null) =>
      setRoom((r) => {
        if (!r) return r;
        const actions = [...r.actions, h];
        return { ...r, actions, status: actions.length >= TOURNAMENT.length ? "done" : "drafting", step_deadline: deadline(r) };
      }),
    refreshOpen: noop,
    loadHistory: noop,
    openHistory: async (h: L.HistoryItem) =>
      enterDemo(mk({ code: h.code, host: "x", blue: h.mySide === "blue" ? "me" : "x", red: h.mySide === "red" ? "me" : "x", status: h.status, actions: h.actions, locked: h.locked, move_seconds: h.moveSeconds })),
    saveSettings: async (visibility: L.Visibility, s: L.RoomSettings) => setRoom((r) => r && { ...r, visibility, move_seconds: s.seconds, locked: s.locked }),
    sendInvite: noop,
    acceptInvite: async (inv: L.Invite) => {
      setIncoming((v) => v.filter((x) => x.id !== inv.id));
      enterDemo(mk({ code: "f00d42", host: "y", blue: "y", red: "me", status: "drafting", step_deadline: deadline() }));
    },
    linkGoogle: async () => setMe((m) => ({ ...m, guest: false })),
    deleteAccount: async () => {
      await new Promise((r) => setTimeout(r, 600));
      setRoom(null);
      setMe({ id: "me2", nick: null, guest: true } as L.Me);
      setPhase("need-nick");
    },
    switchToGoogle: async () => setMe((m) => ({ ...m, guest: false, googleTaken: undefined })),
    declineInvite: async (inv: L.Invite) => setIncoming((v) => v.filter((x) => x.id !== inv.id)),
    leave: async () => {
      setRoom(null);
      setPhase("home");
    },
    inviteLink: room ? L.inviteLink(room.code) : null,
    draft,
  } as unknown as Lobby;
}
