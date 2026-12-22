// Логика экранов лобби (игрок против игрока). Вид — Claude Design; здесь только состояние и действия.
// Обновление комнаты меняет только комнату; отсчёт секунд — отдельный хук useSecondsLeft, чтобы каждую
// секунду перерисовывался один таймер, а не весь экран.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Side } from "@/draft/rules";
import * as L from "./lobby";

export type LobbyPhase = "loading" | "need-nick" | "home" | "room" | "error";

export interface LobbyView {
  phase: LobbyPhase;
  me: L.Me | null;
  /** Текущая комната (после создания или входа по ссылке). */
  room: L.Room | null;
  role: L.Role | null;
  /** За какую сторону играю я (null — зритель). */
  mySide: Side | null;
  /** Чей сейчас ход (null — драфт не идёт). */
  turn: Side | null;
  myTurn: boolean;
  /** Ники игроков по id. */
  names: Record<string, string>;
  /** Сколько зрителей сейчас смотрят. */
  viewers: number;
  /** Открытые комнаты для списка (обновляется по refreshOpen). */
  open: L.Room[];
  /** Последняя ошибка-код (экран переводит в слова). Сбрасывается следующим действием. */
  error: L.LobbyError | null;
  /** Ошибка настроек / приглашений (свои коды: cannot_change, seat_taken, invite_expired …). */
  actionError: L.LobbyError | L.ActionError | null;
  busy: boolean;
  /** Две ссылки — только у хозяина комнаты: капитана (место игрока) и зрителей. */
  links: { spectator: string; captain: string } | null;
  /** Мои драфты (где я играл) — загружается по loadHistory(). */
  history: L.HistoryItem[];
  /** Кто сейчас в лобби (кроме меня) — для приглашения. */
  online: L.OnlineUser[];
  /** Входящие приглашения (не старше 15 минут). */
  incoming: L.Invite[];
}

export function useLobby(code: string | null) {
  const [v, setV] = useState<LobbyView>({ phase: "loading", me: null, room: null, role: null, mySide: null, turn: null, myTurn: false, names: {}, viewers: 0, open: [], error: null, actionError: null, busy: false, links: null, history: [], online: [], incoming: [] });
  const watch = useRef<L.Watch | null>(null);
  const patch = useCallback((p: Partial<LobbyView>) => setV((s) => ({ ...s, ...p })), []);

  // Ники уже известных игроков — чтобы не спрашивать сервер повторно.
  const known = useRef<Record<string, string>>({});
  const learnNames = useCallback(async (ids: (string | null)[]) => {
    const miss = ids.filter((id): id is string => !!id && !(id in known.current));
    if (!miss.length) return;
    const n = await L.nicks(miss);
    Object.assign(known.current, n);
    setV((s) => ({ ...s, names: { ...known.current } }));
  }, []);

  const onRoom = useCallback(
    (room: L.Room) => {
      setV((s) => {
        const mySide = s.me ? L.sideOf(room, s.me.id) : null;
        const turn = L.turnSide(room);
        return { ...s, room, mySide, turn, myTurn: !!turn && turn === mySide };
      });
      learnNames([room.blue, room.red]).catch(() => {}); // пришёл второй игрок — подтянуть его ник
    },
    [learnNames],
  );

  // Номер последнего входа: устаревший вход (ушёл из комнаты, перешёл в другую, экран закрыт) не подписывается.
  const gen = useRef(0);
  const enter = useCallback(
    async (room: L.Room, me: L.Me) => {
      const my = ++gen.current;
      watch.current?.stop();
      watch.current = null;
      // В адресе — текущая комната: перезагрузил страницу — вернулся в неё же (без перерисовки экрана).
      history.replaceState(history.state, "", "#" + L.LOBBY_ROUTE + room.code);
      const role = await L.roleIn(room.id, me.id);
      await learnNames([room.blue, room.red]);
      if (my !== gen.current) return;
      const mySide = L.sideOf(room, me.id);
      const turn = L.turnSide(room);
      const links = room.host === me.id ? await L.roomLinks(room.id).catch(() => null) : null;
      if (my !== gen.current) return;
      setV((s) => ({ ...s, phase: "room", room, role, mySide, turn, myTurn: !!turn && turn === mySide, error: null, links }));
      const w = await L.watchRoom(room, { id: me.id, role }, { room: onRoom, viewers: (n) => patch({ viewers: n }) });
      if (my !== gen.current) return w.stop();
      watch.current = w;
    },
    [onRoom, patch, learnNames],
  );

  // Ошибку показываем кодом; при ошибке сети — тоже код, экран сам скажет «нет связи».
  const run = useCallback(
    async <T,>(fn: () => Promise<T>): Promise<T | null> => {
      patch({ busy: true, error: null });
      try {
        return await fn();
      } catch (e) {
        patch({ error: L.lobbyCode(e) });
        return null;
      } finally {
        patch({ busy: false });
      }
    },
    [patch],
  );

  // Действия настроек и приглашений: своя ошибка (actionError), экран лобби не уходит в «ошибку».
  const act = useCallback(
    async <T,>(fn: () => Promise<T>): Promise<T | null> => {
      patch({ busy: true, actionError: null });
      try {
        return await fn();
      } catch (e) {
        patch({ actionError: L.actionCode(e) });
        return null;
      } finally {
        patch({ busy: false });
      }
    },
    [patch],
  );

  // Вход гостем при открытии; есть код в ссылке и ник — сразу в комнату.
  useEffect(() => {
    let dead = false;
    (async () => {
      try {
        const me = await L.signIn();
        if (dead) return;
        patch({ me });
        if (!me.nick) return patch({ phase: "need-nick" });
        if (code) {
          const room = await L.joinRoom(code);
          if (!dead) await enter(room, me);
        } else patch({ phase: "home" });
      } catch (e) {
        if (!dead) patch({ phase: code && e instanceof L.LobbyFail && e.code === "room_not_found" ? "home" : "error", error: L.lobbyCode(e) });
      }
    })();
    return () => {
      dead = true;
      gen.current++;
      watch.current?.stop();
      watch.current = null;
    };
  }, [code, enter, patch]);

  const saveNick = useCallback(
    (nick: string) =>
      run(async () => {
        const n = await L.setNick(nick);
        const me = { ...v.me!, nick: n };
        patch({ me });
        if (code) await enter(await L.joinRoom(code), me);
        else patch({ phase: "home" });
      }),
    [run, patch, enter, code, v.me],
  );

  /** Создать комнату: видимость, сторона, настройки (таймер / без таймера, глобал-баны). */
  const create = useCallback(
    (visibility: L.Visibility, side: Side, settings: L.RoomSettings = L.DEFAULT_SETTINGS) =>
      run(async () => {
        const room = await L.createRoom(visibility, side, settings);
        await enter(room, v.me!);
        return room;
      }),
    [run, enter, v.me],
  );

  const join = useCallback((c: string) => run(async () => enter(await L.joinRoom(c), v.me!)), [run, enter, v.me]);

  /** Мой ход: id чемпиона или null — пропустить бан. */
  const pick = useCallback(
    (hero: string | null) =>
      run(async () => {
        if (!v.room) return;
        const r = await L.move(v.room.id, hero);
        watch.current?.feed(r);
      }),
    [run, v.room],
  );

  /** Поменять настройки (хозяин, пока соперник не пришёл). */
  const saveSettings = useCallback(
    (visibility: L.Visibility, settings: L.RoomSettings) =>
      act(async () => {
        if (!v.room) return;
        watch.current?.feed(await L.setRoomSettings(v.room.id, visibility, settings));
      }),
    [act, v.room],
  );

  const loadHistory = useCallback(() => run(async () => patch({ history: await L.myHistory() })), [run, patch]);
  /** Открыть драфт из истории: доска и разбор ИИ (по коду комнаты). */
  const openHistory = useCallback((h: L.HistoryItem) => run(async () => enter(await L.joinRoom(h.code), v.me!)), [run, enter, v.me]);

  // Кто онлайн и входящие приглашения — пока экран лобби открыт и ник есть.
  const meId = v.me?.id;
  const meNick = v.me?.nick;
  const invWatch = useRef<L.InviteWatch | null>(null);
  useEffect(() => {
    if (!meId || !meNick) return;
    let stop = false;
    const ws: L.Watch[] = [];
    L.watchOnline({ id: meId, nick: meNick }, (online) => patch({ online })).then((w) => (stop ? w.stop() : ws.push(w)));
    L.watchInvites(meId, (incoming) => patch({ incoming })).then((w) => {
      if (stop) return w.stop();
      ws.push(w);
      invWatch.current = w;
    });
    return () => {
      stop = true;
      ws.forEach((w) => w.stop());
      invWatch.current = null;
    };
  }, [meId, meNick, patch]);

  /** Пригласить из онлайна: капитаном ("player") или зрителем ("spectator"). Только хозяин. */
  const sendInvite = useCallback((userId: string, role: L.Role) => act(async () => (v.room ? L.sendInvite(v.room.id, userId, role) : undefined)), [act, v.room]);
  const acceptInvite = useCallback(
    (inv: L.Invite) =>
      act(async () => {
        invWatch.current?.drop(inv.id);
        await enter(await L.acceptInvite(inv.id), v.me!);
      }),
    [act, enter, v.me],
  );
  const declineInvite = useCallback(
    (inv: L.Invite) =>
      act(async () => {
        invWatch.current?.drop(inv.id);
        await L.declineInvite(inv.id);
      }),
    [act],
  );

  /** Войти через Google — гость становится постоянным аккаунтом (уходит на страницу Google и возвращается). */
  const linkGoogle = useCallback(() => act(() => L.linkGoogle()), [act]);
  /** Этот Google уже привязан к другому аккаунту (me.googleTaken) — войти в тот аккаунт. */
  const switchToGoogle = useCallback(() => act(() => L.switchToGoogle()), [act]);

  /** Удалить аккаунт навсегда → сразу новый гость без ника (экран ввода ника). */
  const deleteAccount = useCallback(
    () =>
      run(async () => {
        gen.current++;
        watch.current?.stop();
        watch.current = null;
        await L.deleteMe();
        const me = await L.signIn();
        history.replaceState(history.state, "", "#lobby");
        patch({ me, phase: me.nick ? "home" : "need-nick", room: null, role: null, mySide: null, turn: null, myTurn: false, viewers: 0, links: null, history: [] });
      }),
    [run, patch],
  );

  const refreshOpen = useCallback(() => run(async () => patch({ open: await L.openRooms() })), [run, patch]);

  const leave = useCallback(
    (close = false) =>
      run(async () => {
        // Закрыть можно только пустую комнату (соперник не пришёл). Начатый драфт не бросить: ходы идут по таймеру, вернуться можно по ссылке.
        if (close && v.room?.status === "waiting") await L.closeRoom(v.room.id);
        gen.current++;
        watch.current?.stop();
        watch.current = null;
        history.replaceState(history.state, "", "#lobby");
        patch({ phase: "home", room: null, role: null, mySide: null, turn: null, myTurn: false, viewers: 0, links: null });
      }),
    [run, patch, v.room],
  );

  const draft = useMemo(() => (v.room ? L.toDraft(v.room) : null), [v.room]);
  return { ...v, saveNick, create, join, pick, refreshOpen, leave, saveSettings, loadHistory, openHistory, sendInvite, acceptInvite, declineInvite, linkGoogle, switchToGoogle, deleteAccount, inviteLink: v.room ? L.inviteLink(v.room.code) : null, draft };
}

/** Секунды до конца хода — отдельный хук: тикает только компонент таймера. */
export function useSecondsLeft(room: L.Room | null): number | null {
  const [s, setS] = useState(() => (room ? L.secondsLeft(room) : null));
  useEffect(() => {
    if (!room) return setS(null);
    setS(L.secondsLeft(room));
    if (room.status !== "drafting") return;
    const t = setInterval(() => setS(L.secondsLeft(room)), 250);
    return () => clearInterval(t);
  }, [room]);
  return s;
}
