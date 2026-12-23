// Лобби драфта (игрок против игрока): разговор с сервером Supabase. Без React — проверяется скриптом.
// Правила хода, очередь, таймер 45 сек проверяет СЕРВЕР; здесь только запросы и подписка.
import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";
import { type DraftState, type Side, TOURNAMENT } from "@/draft/rules";

// Адрес и публичный ключ (anon) видны любому браузеру по устройству Supabase — это не секрет.
// Защищают данные правила базы (RLS) и проверки в функциях, а не скрытость ключа.
export const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? "https://aovitfjtxomazvgtomqn.supabase.co";
export const SUPABASE_KEY =
  (import.meta.env.VITE_SUPABASE_KEY as string | undefined) ??
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFvdml0Zmp0eG9tYXp2Z3RvbXFuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc5NTEwMzcsImV4cCI6MjExMzUyNzAzN30.xO0dK63IroHlGzvwv0zARuN4-tGiGOpMFEu6FLWI1hQ";

export const MOVE_SECONDS = 45;

export type Visibility = "open" | "closed";
export type RoomStatus = "waiting" | "drafting" | "done" | "closed";
export type Role = "player" | "spectator";

export interface Room {
  id: string;
  code: string;
  host: string | null; // null — создатель удалил аккаунт
  blue: string | null;
  red: string | null;
  visibility: Visibility;
  status: RoomStatus;
  actions: (string | null)[];
  locked: string[];
  step_deadline: string | null;
  /** Секунд на ход: 30 / 45 / 60 / 90; null — без таймера. */
  move_seconds?: number | null;
  created_at: string;
  updated_at: string;
}

/** Ошибки сервера — коды, экран сам решает, какими словами их показать. */
export type LobbyError =
  | "not_signed_in" | "no_profile" | "bad_args" | "room_not_found" | "not_drafting" | "not_your_turn"
  | "pick_required" | "unknown_hero" | "hero_taken" | "not_member" | "cannot_close" | "network";
/** Ошибки новых действий (настройки, приглашения) и оценок ИИ — отдельно, чтобы экран добавил им свои слова. */
export type ActionError = "cannot_change" | "cannot_invite" | "seat_taken" | "too_many_invites" | "invite_expired";
export type ReviewError = LobbyError | ActionError | "not_done";
const CODES = new Set<string>(["not_signed_in", "no_profile", "bad_args", "room_not_found", "not_drafting", "not_your_turn", "pick_required", "unknown_hero", "hero_taken", "not_member", "cannot_close", "not_done", "cannot_change", "cannot_invite", "seat_taken", "too_many_invites", "invite_expired"]);
/** Код ошибки для экранов лобби (не-лобби коды → «нет связи», их там не бывает). */
const LOBBY_CODES = new Set<string>(["not_signed_in", "no_profile", "bad_args", "room_not_found", "not_drafting", "not_your_turn", "pick_required", "unknown_hero", "hero_taken", "not_member", "cannot_close"]);
export const lobbyCode = (e: unknown): LobbyError => (e instanceof LobbyFail && LOBBY_CODES.has(e.code) ? (e.code as LobbyError) : "network");
/** Код для настроек/приглашений: новые коды как есть, остальное — как у лобби. */
export const actionCode = (e: unknown): LobbyError | ActionError =>
  e instanceof LobbyFail && !LOBBY_CODES.has(e.code) && e.code !== "network" && e.code !== "not_done" ? (e.code as ActionError) : lobbyCode(e);
export class LobbyFail extends Error {
  constructor(public code: ReviewError, detail?: string) {
    super(detail ?? code);
  }
}
export const fail = (e: { message?: string } | null): never => {
  const m = e?.message ?? "";
  throw new LobbyFail(CODES.has(m) ? (m as ReviewError) : "network", m);
};

// Клиент создаётся один раз и только когда лобби реально открыли (библиотека грузится отдельным куском).
let client: Promise<SupabaseClient> | null = null;
export function sb(opts?: { persist?: boolean }): Promise<SupabaseClient> {
  client ??= import("@supabase/supabase-js").then(({ createClient }) =>
    // pkce: после входа через Google сервер возвращает одноразовый ?code=, а не ключи в #… — у сайта в # живут разделы.
    createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: opts?.persist ?? true, autoRefreshToken: true, storageKey: "wr-lobby-auth", flowType: "pkce" } }),
  );
  return client;
}

export interface Me {
  id: string;
  nick: string | null;
  /** Гость (вход без аккаунта): история живёт только в этом браузере. false — вошёл через Google. */
  guest: boolean;
  /** Вернулся от Google, а этот Google уже привязан к другому аккаунту — можно войти в тот (switchToGoogle). */
  googleTaken?: boolean;
}

/** Вход гостем (без почты). Повторный визит — тот же гость из браузера. */
export async function signIn(): Promise<Me> {
  const c = await sb();
  // Вернулись от Google: библиотека сама обменивает ?code= на вход. Ошибка «уже привязан» — сообщаем экрану.
  const init = await c.auth.initialize();
  const googleTaken = (init.error as { code?: string } | null)?.code === "identity_already_exists";
  let { data } = await c.auth.getSession();
  if (!data.session) {
    const r = await c.auth.signInAnonymously();
    if (r.error || !r.data.session) fail(r.error);
    data = { session: r.data.session! };
  }
  const user = data.session!.user;
  const p = await c.from("profiles").select("nick").eq("id", user.id).maybeSingle();
  if (p.error) fail(p.error);
  return { id: user.id, nick: p.data?.nick ?? null, guest: user.is_anonymous ?? true, ...(googleTaken ? { googleTaken } : {}) };
}

/** Куда вернуться после Google — на ту же страницу лобби (с #разделом). */
const backHere = () => location.href.replace(/[?&](code|error|error_code|error_description)=[^&#]*/g, "");

/** Гость → Google: тот же аккаунт (ник, история, оценки остаются). Уходит на страницу Google и возвращается сюда. */
export async function linkGoogle(): Promise<void> {
  const r = await (await sb()).auth.linkIdentity({ provider: "google", options: { redirectTo: backHere() } });
  if (r.error) fail(r.error);
}

/** Войти в аккаунт, к которому этот Google уже привязан (на другом устройстве). Гость этого браузера останется как был — без входа. */
export async function switchToGoogle(): Promise<void> {
  const r = await (await sb()).auth.signInWithOAuth({ provider: "google", options: { redirectTo: backHere() } });
  if (r.error) fail(r.error);
}

/** Кто вошёл — БЕЗ создания гостя (для страниц, где вход не нужен: тир-листы, профиль). null — никто. */
export async function peekMe(): Promise<Me | null> {
  const c = await sb();
  await c.auth.initialize();
  const { data } = await c.auth.getSession();
  const user = data.session?.user;
  if (!user) return null;
  const p = await c.from("profiles").select("nick").eq("id", user.id).maybeSingle();
  if (p.error) fail(p.error);
  return { id: user.id, nick: p.data?.nick ?? null, guest: user.is_anonymous ?? true };
}

// ── Google One Tap: окошко «Продолжить как …» рисует сам Google, без перехода на его страницу ──
// Публичный номер приложения Google (не секрет: виден любому в окне входа).
const GOOGLE_CLIENT_ID =
  (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) ?? "1003273594898-akqremudtnpgupetvsiti6gm50ppg502.apps.googleusercontent.com";
interface GoogleId {
  initialize(o: Record<string, unknown>): void;
  prompt(): void;
  cancel(): void;
}
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}
let gsi: Promise<GoogleId> | null = null;
const loadGsi = () =>
  (gsi ??= new Promise<GoogleId>((ok, no) => {
    if (window.google?.accounts?.id) return ok(window.google.accounts.id);
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.async = true;
    s.onload = () => (window.google?.accounts?.id ? ok(window.google.accounts.id) : no(new Error("gsi")));
    s.onerror = () => {
      gsi = null;
      no(new Error("gsi"));
    };
    document.head.appendChild(s);
  }));
async function nonces(): Promise<[string, string]> {
  const raw = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))));
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
  return [raw, [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("")];
}

/** Показать One Tap гостю (или тому, кто не вошёл). Выбрал аккаунт →
 *  гость: Google привязывается к нему (ник и история остаются); этот Google уже у другого аккаунта — входим в тот.
 *  Не вошедший: вход в аккаунт этого Google (новый — без ника).
 *  Google сам не покажет окошко, если в браузере нет аккаунта Google или его недавно закрыли — тогда есть обычная кнопка.
 *  Возвращает «спрятать окошко» (уход со страницы). */
export async function oneTap(onSignedIn: (me: Me) => void, onError?: (code: ReviewError) => void): Promise<() => void> {
  // Окошко Google одно на браузер: побеждает последний вызов, прежнее окошко закрывается.
  // Иначе два запроса подряд (переход между страницами со входом) — Google отказывает второму.
  const gen = ++tapGen;
  const c = await sb();
  const cur = await peekMe();
  if (cur && !cur.guest) return () => {};
  const id = await loadGsi();
  const [raw, hashed] = await nonces();
  if (gen !== tapGen) return () => {};
  tapOff?.();
  let dead = false;
  id.initialize({
    client_id: GOOGLE_CLIENT_ID,
    nonce: hashed,
    use_fedcm_for_prompt: true,
    auto_select: false,
    cancel_on_tap_outside: true,
    context: "signin",
    callback: async (resp: { credential?: string }) => {
      if (dead || !resp.credential) return;
      try {
        const cred = { provider: "google" as const, token: resp.credential, nonce: raw };
        const s = (await c.auth.getSession()).data.session;
        let r = s?.user.is_anonymous ? await c.auth.linkIdentity(cred) : await c.auth.signInWithIdToken(cred);
        if (r.error && (r.error as { code?: string }).code === "identity_already_exists") r = await c.auth.signInWithIdToken(cred);
        if (r.error) fail(r.error);
        const me = await peekMe();
        if (me) onSignedIn(me);
      } catch (e) {
        onError?.(e instanceof LobbyFail ? e.code : "network");
      }
    },
  });
  id.prompt();
  const off = () => {
    if (dead) return;
    dead = true;
    id.cancel();
    if (tapOff === off) tapOff = null;
  };
  tapOff = off;
  return off;
}
let tapGen = 0;
let tapOff: (() => void) | null = null;

/** Удалить свой аккаунт навсегда: ник, привязку Google, оценки, приглашения. Драфты остаются у соперников (место пустое).
 * После — выход на этом устройстве; следующий вход = новый гость. */
export async function deleteMe(): Promise<void> {
  const c = await sb();
  const r = await c.rpc("delete_me");
  if (r.error) fail(r.error);
  await c.auth.signOut({ scope: "local" });
}

export async function setNick(nick: string): Promise<string> {
  const r = await (await sb()).rpc("set_nick", { p_nick: nick });
  if (r.error) fail(r.error);
  return (r.data as { nick: string }).nick;
}

/** Настройки лобби: таймер (null — без таймера) и глобал-баны (heroId — нельзя ни пикнуть, ни забанить). */
export interface RoomSettings {
  seconds: 30 | 45 | 60 | 90 | null;
  locked: string[];
}
export const DEFAULT_SETTINGS: RoomSettings = { seconds: 45, locked: [] };
const settingsArgs = (s: RoomSettings) => ({ p_timer: s.seconds !== null, p_seconds: s.seconds ?? 45, p_locked: s.locked });

export async function createRoom(visibility: Visibility, side: Side, settings: RoomSettings = DEFAULT_SETTINGS): Promise<Room> {
  const r = await (await sb()).rpc("create_room", { p_visibility: visibility, p_side: side, ...settingsArgs(settings) });
  if (r.error) fail(r.error);
  return r.data as Room;
}

/** Войти по коду из ссылки: свободное место — игроком, иначе — зрителем. Игрок может вернуться по той же ссылке. */
export async function joinRoom(code: string): Promise<Room> {
  const r = await (await sb()).rpc("join_room", { p_code: code.trim() });
  if (r.error) fail(r.error);
  return r.data as Room;
}

/** Ход: id чемпиона или null — пропустить бан. */
export async function move(roomId: string, hero: string | null): Promise<Room> {
  const r = await (await sb()).rpc("make_move", { p_room: roomId, p_hero: hero });
  if (r.error) fail(r.error);
  return r.data as Room;
}

/** Попросить сервер доиграть просроченные ходы (время вышло). Сервер сам сверяет часы — раньше времени ничего не сделает. */
export async function tick(roomId: string): Promise<Room> {
  const r = await (await sb()).rpc("tick", { p_room: roomId });
  if (r.error) fail(r.error);
  return r.data as Room;
}

/** Поменять настройки и видимость — только хозяин, пока соперник не пришёл. */
export async function setRoomSettings(roomId: string, visibility: Visibility, settings: RoomSettings): Promise<Room> {
  const r = await (await sb()).rpc("set_room_settings", { p_room: roomId, p_visibility: visibility, ...settingsArgs(settings) });
  if (r.error) fail(r.error);
  return r.data as Room;
}

/** Две ссылки (только хозяину): капитана — место игрока; зрителей — смотреть (в открытой комнате и сесть, если место свободно). */
export async function roomLinks(roomId: string): Promise<{ spectator: string; captain: string } | null> {
  const r = await (await sb()).rpc("room_links", { p_room: roomId });
  if (r.error) fail(r.error);
  const row = (r.data as { code: string; cap_code: string }[])[0];
  return row ? { spectator: inviteLink(row.code), captain: inviteLink(row.cap_code) } : null;
}

export async function closeRoom(roomId: string): Promise<void> {
  const r = await (await sb()).rpc("close_room", { p_room: roomId });
  if (r.error) fail(r.error);
}

/** Открытые комнаты, где ждут соперника или идёт драфт (для списка и зрителей). Брошенные — не показываем. */
export async function openRooms(limit = 30): Promise<Room[]> {
  const r = await (await sb())
    .from("rooms")
    .select("*")
    .eq("visibility", "open")
    // Брошенные не показываем: ждёт соперника дольше 2 часов или ходы встали больше минуты назад (все ушли).
    .or(`and(status.eq.waiting,created_at.gt.${new Date(Date.now() - 2 * 3600e3).toISOString()}),and(status.eq.drafting,step_deadline.gt.${new Date(Date.now() - 60e3).toISOString()})`)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (r.error) fail(r.error);
  return r.data as Room[];
}

export async function nicks(ids: string[]): Promise<Record<string, string>> {
  const want = [...new Set(ids.filter(Boolean))];
  if (!want.length) return {};
  const r = await (await sb()).from("profiles").select("id,nick").in("id", want);
  if (r.error) fail(r.error);
  return Object.fromEntries((r.data as { id: string; nick: string }[]).map((p) => [p.id, p.nick]));
}

export async function roleIn(roomId: string, userId: string): Promise<Role | null> {
  const r = await (await sb()).from("room_members").select("role").eq("room_id", roomId).eq("user_id", userId).maybeSingle();
  if (r.error) fail(r.error);
  return (r.data?.role as Role | undefined) ?? null;
}

// ── Оценки ответов ИИ после драфта ──

/** Что оцениваем: overall — быстрая общая оценка; summary — «Итог»; move:N — разбор хода N (1–20). */
export type RateTarget = "overall" | "summary" | `move:${number}`;
export interface Rating {
  target: RateTarget;
  score: number; // 1–10
  comment: string | null;
}

/** Оценить (или переоценить) ответ ИИ. aiText — что ИИ сказал (сохраняется рядом, мозг со временем меняется). */
export async function rateAi(roomId: string, target: RateTarget, score: number, comment?: string | null, aiText?: string): Promise<Rating> {
  const r = await (await sb()).rpc("rate_ai", { p_room: roomId, p_target: target, p_score: score, p_comment: comment ?? null, p_ai_text: aiText ?? null });
  if (r.error) fail(r.error);
  const d = r.data as Rating;
  return { target: d.target, score: d.score, comment: d.comment };
}

/** Мои оценки в этой комнате (чужие сервер не отдаёт). */
export async function myRatings(roomId: string): Promise<Rating[]> {
  const r = await (await sb()).from("ai_ratings").select("target,score,comment").eq("room_id", roomId);
  if (r.error) fail(r.error);
  return r.data as Rating[];
}

// ── Состояние комнаты для экрана ──

/** Комната в виде обычной партии драфтера — те же доски/пикеры работают без переделки. */
export const toDraft = (room: Room): DraftState => ({ steps: TOURNAMENT, actions: room.actions, locked: room.locked, seed: 0 });

export const sideOf = (room: Room, userId: string): Side | null => (room.blue === userId ? "blue" : room.red === userId ? "red" : null);

export const turnSide = (room: Room): Side | null => (room.status === "drafting" ? TOURNAMENT[room.actions.length]?.side ?? null : null);

/** Ссылка-приглашение: #lobby-<код> (как #hero-<id>, #item-<id>). */
export const LOBBY_ROUTE = "lobby-";
export const inviteLink = (code: string, base = location.origin + location.pathname) => `${base}#${LOBBY_ROUTE}${code}`;
export const codeFromRoute = (route: string) => (route.startsWith(LOBBY_ROUTE) ? route.slice(LOBBY_ROUTE.length).replace(/[^0-9a-f]/g, "") || null : null);

// ── Подписка: комната меняется — пришло обновление; зрители — по присутствию в канале ──

export interface Watch {
  /** Ответ сервера на свой ход — показать сразу, не дожидаясь рассылки. */
  feed(r: Room): void;
  stop(): void;
}

export async function watchRoom(
  room: Room,
  me: { id: string; role: Role | null },
  on: { room(r: Room): void; viewers(n: number): void },
): Promise<Watch> {
  const c = await sb();
  // Библиотека на тот же канал отдаёт уже существующий — тогда остановка старой подписки убила бы новую.
  // Поэтому прежний канал этой комнаты убираем, у новой подписки канал свой.
  for (const old of c.getChannels()) if (old.topic === `realtime:room:${room.id}`) c.removeChannel(old);
  let last = room;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;
  // Время хода вышло, а соперник молчит (или закрыл вкладку) — просим сервер доиграть. Любой участник может.
  // Часы телефона могут спешить/отставать: сервер сверяет по своим, а мы просто повторяем, пока ход не сдвинется.
  const arm = (r: Room, retry = 0) => {
    clearTimeout(timer);
    if (stopped || r.status !== "drafting" || !r.step_deadline || !me.role || retry > 40) return;
    const wait = retry ? 2000 : Date.parse(r.step_deadline) - Date.now() + 600;
    timer = setTimeout(() => {
      tick(r.id).then(
        (t) => (t.actions.length === r.actions.length && t.status === r.status ? arm(r, retry + 1) : push(t)),
        () => arm(r, retry + 1),
      );
    }, Math.max(wait, 300));
  };
  // Обновления могут прийти не по порядку — старое не перетирает новое.
  const push = (r: Room) => {
    if (stopped) return;
    if (r.actions.length < last.actions.length) return;
    if (r.actions.length === last.actions.length && r.status === last.status && r.updated_at <= last.updated_at) return;
    last = r;
    arm(r);
    on.room(r);
  };
  arm(room);

  const ch: RealtimeChannel = c
    .channel(`room:${room.id}`, { config: { presence: { key: me.id } } })
    .on("postgres_changes", { event: "UPDATE", schema: "public", table: "rooms", filter: `id=eq.${room.id}` }, (p) => push(p.new as Room))
    .on("presence", { event: "sync" }, () => {
      const st = ch.presenceState<{ role: Role | null }>();
      on.viewers(Object.values(st).filter((v) => v[0]?.role === "spectator").length);
    })
    .subscribe((s) => {
      if (s === "SUBSCRIBED") {
        ch.track({ role: me.role });
        // Пока подписывались, мог пройти ход — догоняем.
        c.from("rooms").select("*").eq("id", room.id).maybeSingle().then(({ data }) => data && push(data as Room));
      }
    });

  return {
    feed: push,
    stop() {
      stopped = true;
      clearTimeout(timer);
      c.removeChannel(ch);
    },
  };
}

/** Секунды до конца хода (по часам устройства, не больше таймера комнаты — если часы отстают; решает всё равно сервер). */
export const secondsLeft = (room: Room) =>
  room.status === "drafting" && room.step_deadline ? Math.min(room.move_seconds ?? MOVE_SECONDS, Math.max(0, Math.ceil((Date.parse(room.step_deadline) - Date.now()) / 1000))) : null;

// ── История: драфты, где я играл ──

export interface HistoryItem {
  id: string;
  code: string;
  /** done — доигран; closed — не доигран (оба ушли или комнату закрыли); drafting/waiting — ещё идёт. */
  status: RoomStatus;
  mySide: Side;
  opponentNick: string | null;
  actions: (string | null)[];
  locked: string[];
  moveSeconds: number | null;
  createdAt: string;
}

export async function myHistory(limit = 50): Promise<HistoryItem[]> {
  const r = await (await sb()).rpc("my_history", { p_limit: limit });
  if (r.error) fail(r.error);
  return (r.data as Record<string, unknown>[]).map((x) => ({
    id: x.id as string,
    code: x.code as string,
    status: x.status as RoomStatus,
    mySide: x.my_side as Side,
    opponentNick: (x.opponent_nick as string | null) ?? null,
    actions: x.actions as (string | null)[],
    locked: x.locked as string[],
    moveSeconds: (x.move_seconds as number | null) ?? null,
    createdAt: x.created_at as string,
  }));
}

/** Партия из истории в виде обычного драфта (доски драфтера). */
export const historyDraft = (h: HistoryItem): DraftState => ({ steps: TOURNAMENT, actions: h.actions, locked: h.locked, seed: 0 });

// ── Кто сейчас в лобби (онлайн) — по присутствию в общем канале, без базы ──

export interface OnlineUser {
  id: string;
  nick: string;
}

export async function watchOnline(me: { id: string; nick: string }, on: (users: OnlineUser[]) => void): Promise<Watch> {
  const c = await sb();
  for (const old of c.getChannels()) if (old.topic === "realtime:lobby-online") c.removeChannel(old);
  const ch: RealtimeChannel = c
    .channel("lobby-online", { config: { presence: { key: me.id } } })
    .on("presence", { event: "sync" }, () => {
      const st = ch.presenceState<{ nick: string }>();
      on(
        Object.entries(st)
          .filter(([id]) => id !== me.id)
          .map(([id, v]) => ({ id, nick: v[0]?.nick ?? "…" }))
          .sort((a, b) => a.nick.localeCompare(b.nick)),
      );
    })
    .subscribe((s) => {
      if (s === "SUBSCRIBED") ch.track({ nick: me.nick });
    });
  return { feed() {}, stop: () => void c.removeChannel(ch) };
}

// ── Приглашения ──

export interface Invite {
  id: string;
  roomId: string;
  fromUser: string;
  fromNick: string | null;
  role: Role;
  createdAt: string;
}
const INVITE_TTL_MS = 15 * 60e3;

/** Пригласить в комнату (только хозяин): капитаном — пока место свободно, или зрителем. */
export async function sendInvite(roomId: string, toUser: string, role: Role): Promise<void> {
  const r = await (await sb()).rpc("invite", { p_room: roomId, p_to: toUser, p_role: role });
  if (r.error) fail(r.error);
}

export async function acceptInvite(inviteId: string): Promise<Room> {
  const r = await (await sb()).rpc("accept_invite", { p_invite: inviteId });
  if (r.error) fail(r.error);
  return r.data as Room;
}

export async function declineInvite(inviteId: string): Promise<void> {
  const r = await (await sb()).rpc("decline_invite", { p_invite: inviteId });
  if (r.error) fail(r.error);
}

/** Входящие приглашения: сначала те, что уже ждут (не старше 15 минут), потом новые — сразу, как пришли. */
export interface InviteWatch extends Watch {
  /** Убрать из списка (принял / отклонил). */
  drop(id: string): void;
}
export async function watchInvites(meId: string, on: (list: Invite[]) => void): Promise<InviteWatch> {
  const c = await sb();
  let list: Invite[] = [];
  const fresh = (t: string) => Date.parse(t) > Date.now() - INVITE_TTL_MS;
  const toInvite = async (x: Record<string, string>): Promise<Invite> => ({
    id: x.id,
    roomId: x.room_id,
    fromUser: x.from_user,
    fromNick: (await nicks([x.from_user]))[x.from_user] ?? null,
    role: x.role as Role,
    createdAt: x.created_at,
  });
  const emit = () => on(list.filter((i) => fresh(i.createdAt)));

  for (const old of c.getChannels()) if (old.topic === `realtime:invites:${meId}`) c.removeChannel(old);
  const ch: RealtimeChannel = c
    .channel(`invites:${meId}`)
    .on("postgres_changes", { event: "INSERT", schema: "public", table: "invites", filter: `to_user=eq.${meId}` }, async (p) => {
      const inv = await toInvite(p.new as Record<string, string>);
      list = [inv, ...list.filter((i) => i.id !== inv.id)];
      emit();
    })
    .subscribe(async (s) => {
      if (s !== "SUBSCRIBED") return;
      const r = await c.from("invites").select("*").eq("to_user", meId).eq("status", "sent").order("created_at", { ascending: false }).limit(20);
      if (r.error) return;
      list = await Promise.all((r.data as Record<string, string>[]).filter((x) => fresh(x.created_at)).map(toInvite));
      emit();
    });
  return {
    feed() {},
    stop: () => void c.removeChannel(ch),
    drop(id: string) {
      list = list.filter((i) => i.id !== id);
      emit();
    },
  };
}
