// Профиль игрока (вкладка «Профиль») и список игроков (вкладка «Пользователи»). Вид — Claude Design; здесь данные и действия.
// Сервер: profile_details (закрыта, только через функции), user_tiers (свои тир-листы), list_players / get_profile.
import { useCallback, useEffect, useRef, useState } from "react";
import type { Side } from "@/draft/rules";
import type { MyTierBoards } from "@/lib/myTierStorage";
import * as L from "./lobby";

export type MainRole = "top" | "jungle" | "mid" | "adc" | "support";
export const RANKS = ["iron", "bronze", "silver", "gold", "platinum", "emerald", "diamond", "master", "grandmaster", "challenger", "sovereign"] as const;
export type Rank = (typeof RANKS)[number];
export const NETS = ["youtube", "twitch", "telegram", "instagram"] as const;
export type Net = (typeof NETS)[number];
/** Только ники/хэндлы; ссылку строит socialUrl. Сервер сам вырезает ник из вставленной ссылки. */
export type Socials = Partial<Record<Net, string>>;

export interface Profile {
  id: string;
  nick: string;
  /** null — не указано или профиль скрыт (тогда visible=false и видно только ник). */
  mainRole: MainRole | null;
  maxRank: Rank | null;
  socials: Socials;
  /** «Показывать мой профиль»: true по умолчанию. */
  visible: boolean;
  /** Вошёл через Google — только в СВОЁМ профиле (у чужих null). Почта не отдаётся никогда. */
  google: boolean | null;
}
export interface PlayerRow {
  id: string;
  nick: string;
  mainRole: MainRole | null;
  maxRank: Rank | null;
}

export const socialUrl = (net: Net, h: string) =>
  ({
    youtube: `https://www.youtube.com/${h.startsWith("@") || /^UC[\w-]{20,}$/.test(h) ? (h.startsWith("@") ? h : `channel/${h}`) : `@${h}`}`,
    twitch: `https://www.twitch.tv/${h}`,
    telegram: `https://t.me/${h}`,
    instagram: `https://www.instagram.com/${h}`,
  })[net];

type Row = { id: string; nick: string; main_role: MainRole | null; max_rank: Rank | null; socials?: Socials; visible?: boolean; google?: boolean | null };
const toProfile = (r: Row): Profile => ({
  id: r.id,
  nick: r.nick,
  mainRole: r.main_role,
  maxRank: r.max_rank,
  socials: r.socials ?? {},
  visible: r.visible ?? true,
  google: r.google ?? null,
});

export async function getProfile(userId: string): Promise<Profile | null> {
  const r = await (await L.sb()).rpc("get_profile", { p_user: userId });
  if (r.error) L.fail(r.error);
  const row = (r.data as Row[])[0];
  return row ? toProfile(row) : null;
}

export interface ProfileEdit {
  mainRole: MainRole | null;
  maxRank: Rank | null;
  socials: Socials;
  visible: boolean;
}
/** Сохранить свой профиль целиком (что не передано — убирается). */
export async function saveProfile(p: ProfileEdit): Promise<void> {
  const r = await (await L.sb()).rpc("set_profile", { p_role: p.mainRole, p_rank: p.maxRank, p_socials: p.socials, p_visible: p.visible });
  if (r.error) L.fail(r.error);
}

// ── Письма о новых патчах (включены по умолчанию у вошедших через Google; отправляет сервер раз в день) ──
/** available — вошёл через Google (только им есть куда слать); enabled — письма включены. Не вошёл — null. */
export async function getPatchMail(): Promise<{ available: boolean; enabled: boolean } | null> {
  const r = await (await L.sb()).rpc("my_patch_mail");
  if (r.error) L.fail(r.error);
  const row = (r.data as { available: boolean; enabled: boolean }[])[0];
  return row ?? null;
}
/** Переключатель «Письма о патчах» в профиле. */
export async function setPatchMail(on: boolean): Promise<void> {
  const r = await (await L.sb()).rpc("set_patch_mail", { p_on: on });
  if (r.error) L.fail(r.error);
}

/** Игроки для вкладки «Пользователи»: поиск по нику, новые сверху, без меня. */
export async function listPlayers(query = "", limit = 50, offset = 0): Promise<PlayerRow[]> {
  const r = await (await L.sb()).rpc("list_players", { p_query: query, p_limit: limit, p_offset: offset });
  if (r.error) L.fail(r.error);
  return (r.data as Row[]).map((x) => ({ id: x.id, nick: x.nick, mainRole: x.main_role, maxRank: x.max_rank }));
}

/** «Пригласить на драфт»: закрытая комната с моими настройками + приглашение капитаном. Дальше — в комнату (#lobby-<code>). */
export async function challenge(userId: string, side: Side = "blue", settings: L.RoomSettings = L.DEFAULT_SETTINGS): Promise<L.Room> {
  const room = await L.createRoom("closed", side, settings);
  await L.sendInvite(room.id, userId, "player");
  return room;
}

// ── Тир-листы в аккаунте (только у вошедших через Google; у гостя всё и так в одном браузере) ──
/** На новом устройстве: берём то, что в аккаунте; роли, которых там нет, дополняем из этого браузера. */
export async function syncTiers(local: MyTierBoards): Promise<MyTierBoards> {
  const c = await L.sb();
  const r = await c.from("user_tiers").select("boards").maybeSingle();
  if (r.error) L.fail(r.error);
  const server = (r.data?.boards ?? {}) as MyTierBoards;
  // обычно главнее аккаунт; но если последнее изменение с этого устройства туда не дошло (закрыл вкладку, пропала связь) — главнее оно
  const merged: MyTierBoards = unsent() ? { ...server, ...local } : { ...local, ...server };
  if (JSON.stringify(merged) !== JSON.stringify(server)) await saveTiers(merged);
  else unsent(false);
  return merged;
}
export async function saveTiers(boards: MyTierBoards): Promise<void> {
  const r = await (await L.sb()).rpc("save_tiers", { p_boards: boards });
  if (r.error) L.fail(r.error);
  unsent(false);
}
/** Есть ли изменения, которые ещё не ушли в аккаунт; с аргументом — записать. */
function unsent(v?: boolean): boolean {
  const KEY = "wr-my-tier-unsent";
  try {
    if (v === true) localStorage.setItem(KEY, "1");
    else if (v === false) localStorage.removeItem(KEY);
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

/** Тир-листы ↔ аккаунт для экрана тир-листов. Не вошёл через Google — ничего не делает (и гостя не создаёт).
 *  ready(merged) — один раз после входа: показать слитые списки; save(boards) — звать на каждое изменение (отправка через 1.5 сек тишины). */
export function useTierSync(local: () => MyTierBoards, ready: (merged: MyTierBoards) => void) {
  const on = useRef(false);
  const t = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wait = useRef<MyTierBoards | null>(null); // изменение, которое ждёт отправки
  const rd = useRef(ready);
  rd.current = ready;
  const lc = useRef(local);
  lc.current = local;
  useEffect(() => {
    let dead = false;
    L.peekMe()
      .then(async (me) => {
        if (dead || !me || me.guest) return;
        const start = lc.current();
        const merged = await syncTiers(start);
        if (dead) return;
        const now = lc.current();
        for (const k of Object.keys(now)) if (now[k] !== start[k]) merged[k] = now[k]; // передвинул, пока грузилось, — оставляем
        on.current = true;
        rd.current(merged);
      })
      .catch(() => {});
    return () => {
      dead = true;
      if (t.current) clearTimeout(t.current);
      if (wait.current) void saveTiers(wait.current).catch(() => {}); // ушёл со страницы раньше, чем отправилось
    };
  }, []);
  return useCallback((boards: MyTierBoards) => {
    if (!on.current) return;
    if (t.current) clearTimeout(t.current);
    unsent(true);
    wait.current = boards;
    t.current = setTimeout(() => {
      wait.current = null;
      void saveTiers(boards).catch(() => {});
    }, 1500);
  }, []);
}

// ── Хук вкладки «Профиль» ──
export type ProfileError = L.ReviewError;
export interface ProfileView {
  phase: "loading" | "ready" | "error";
  /** null — ещё не входил (ни гостем, ни через Google): показать вход и поле ника. */
  me: L.Me | null;
  profile: Profile | null;
  history: L.HistoryItem[];
  busy: boolean;
  error: ProfileError | null;
}
export function useProfile() {
  const [v, setV] = useState<ProfileView>({ phase: "loading", me: null, profile: null, history: [], busy: false, error: null });
  const patch = useCallback((p: Partial<ProfileView>) => setV((s) => ({ ...s, ...p })), []);
  const load = useCallback(
    async (me: L.Me | null) => {
      if (!me) return patch({ phase: "ready", me: null, profile: null, history: [] });
      const [profile, history] = await Promise.all([me.nick ? getProfile(me.id) : null, me.nick ? L.myHistory() : []]);
      patch({ phase: "ready", me, profile, history });
    },
    [patch],
  );
  const run = useCallback(
    async (f: () => Promise<void>) => {
      patch({ busy: true, error: null });
      try {
        await f();
      } catch (e) {
        patch({ error: e instanceof L.LobbyFail ? e.code : "network" });
      } finally {
        patch({ busy: false });
      }
    },
    [patch],
  );

  useEffect(() => {
    let dead = false;
    let hide = () => {};
    L.peekMe()
      .then(async (me) => {
        if (dead) return;
        await load(me);
        if (dead || (me && !me.guest)) return;
        hide = await L.oneTap(
          (m) => void load(m),
          (code) => patch({ error: code }),
        );
        if (dead) hide();
      })
      .catch((e) => !dead && patch({ phase: "error", error: e instanceof L.LobbyFail ? e.code : "network" }));
    return () => {
      dead = true;
      hide();
    };
  }, [load, patch]);

  /** Ник (первый раз — заодно создаётся гость). */
  const saveNick = useCallback(
    (nick: string) =>
      run(async () => {
        const me = v.me ?? (await L.signIn());
        const n = await L.setNick(nick);
        await load({ ...me, nick: n });
      }),
    [run, load, v.me],
  );
  const save = useCallback(
    (p: ProfileEdit) =>
      run(async () => {
        await saveProfile(p);
        if (v.me) await load(v.me);
      }),
    [run, load, v.me],
  );
  /** Обычная кнопка «Войти через Google» (уходит на страницу Google и возвращается сюда). */
  const linkGoogle = useCallback(() => run(async () => (v.me ? L.linkGoogle() : L.switchToGoogle())), [run, v.me]);
  const switchToGoogle = useCallback(() => run(() => L.switchToGoogle()), [run]);
  const deleteAccount = useCallback(() => run(async () => (await L.deleteMe(), await load(null))), [run, load]);
  return { ...v, saveNick, save, linkGoogle, switchToGoogle, deleteAccount };
}

// ── Хук вкладки «Пользователи» ──
export interface PlayersView {
  list: PlayerRow[];
  /** id тех, кто сейчас на сайте (во вкладках лобби/пользователей) — показывать сверху/с точкой. */
  online: Set<string>;
  query: string;
  more: boolean;
  /** Открытая карточка игрока. */
  open: Profile | null;
  busy: boolean;
  error: ProfileError | null;
}
const PAGE = 50;
export function usePlayers() {
  const [v, setV] = useState<PlayersView>({ list: [], online: new Set(), query: "", more: false, open: null, busy: false, error: null });
  const patch = useCallback((p: Partial<PlayersView>) => setV((s) => ({ ...s, ...p })), []);
  const qn = useRef(0);
  const fetchPage = useCallback(
    async (query: string, offset: number) => {
      const n = ++qn.current;
      patch({ busy: true, error: null });
      try {
        const rows = await listPlayers(query, PAGE, offset);
        if (n !== qn.current) return;
        setV((s) => ({ ...s, list: offset ? [...s.list, ...rows] : rows, more: rows.length === PAGE, busy: false }));
      } catch (e) {
        if (n === qn.current) patch({ busy: false, error: e instanceof L.LobbyFail ? e.code : "network" });
      }
    },
    [patch],
  );

  // Список и чужие профили видны без входа (гость не создаётся). Кто уже с ником — сам тоже «на сайте» для других.
  useEffect(() => {
    let dead = false;
    let w: { stop(): void } | null = null;
    (async () => {
      const me = await L.peekMe();
      if (dead) return;
      await fetchPage("", 0);
      if (me?.nick && !dead) w = await L.watchOnline({ id: me.id, nick: me.nick }, (u) => patch({ online: new Set(u.map((x) => x.id)) }));
      if (dead) w?.stop();
    })().catch((e) => !dead && patch({ error: e instanceof L.LobbyFail ? e.code : "network" }));
    return () => {
      dead = true;
      w?.stop();
    };
  }, [fetchPage, patch]);

  const t = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Поиск по нику — запрос через 300 мс после последней буквы. */
  const search = useCallback(
    (query: string) => {
      patch({ query });
      if (t.current) clearTimeout(t.current);
      t.current = setTimeout(() => void fetchPage(query, 0), 300);
    },
    [patch, fetchPage],
  );
  const loadMore = useCallback(() => void fetchPage(v.query, v.list.length), [fetchPage, v.query, v.list.length]);
  const openPlayer = useCallback(
    async (id: string) => {
      try {
        patch({ open: await getProfile(id) });
      } catch (e) {
        patch({ error: e instanceof L.LobbyFail ? e.code : "network" });
      }
    },
    [patch],
  );
  const closePlayer = useCallback(() => patch({ open: null }), [patch]);
  /** «Пригласить на драфт» → комната создана, приглашение ушло; перейти в неё: location.hash = "lobby-" + room.code.
   *  Нужен ник: нет ника → error "no_profile" (экран зовёт в Профиль вписать ник). */
  const invite = useCallback(
    async (id: string, side?: Side, settings?: L.RoomSettings): Promise<L.Room | null> => {
      patch({ busy: true, error: null });
      try {
        const me = (await L.peekMe()) ?? (await L.signIn());
        if (!me.nick) throw new L.LobbyFail("no_profile");
        return await challenge(id, side, settings);
      } catch (e) {
        patch({ error: e instanceof L.LobbyFail ? e.code : "network" });
        return null;
      } finally {
        patch({ busy: false });
      }
    },
    [patch],
  );
  return { ...v, search, loadMore, openPlayer, closePlayer, invite };
}
