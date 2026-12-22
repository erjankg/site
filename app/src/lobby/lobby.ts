// Лобби драфта (игрок против игрока): разговор с сервером Supabase. Без React — проверяется скриптом.
// Правила хода, очередь, таймер 45 сек проверяет СЕРВЕР; здесь только запросы и подписка.
import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";
import { type DraftState, type Side, TOURNAMENT } from "@/draft/rules";

// Адрес и публичный ключ (anon) видны любому браузеру по устройству Supabase — это не секрет.
// Защищают данные правила базы (RLS) и проверки в функциях, а не скрытость ключа.
const URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? "https://aovitfjtxomazvgtomqn.supabase.co";
const KEY =
  (import.meta.env.VITE_SUPABASE_KEY as string | undefined) ??
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFvdml0Zmp0eG9tYXp2Z3RvbXFuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc5NTEwMzcsImV4cCI6MjExMzUyNzAzN30.xO0dK63IroHlGzvwv0zARuN4-tGiGOpMFEu6FLWI1hQ";

export const MOVE_SECONDS = 45;

export type Visibility = "open" | "closed";
export type RoomStatus = "waiting" | "drafting" | "done" | "closed";
export type Role = "player" | "spectator";

export interface Room {
  id: string;
  code: string;
  host: string;
  blue: string | null;
  red: string | null;
  visibility: Visibility;
  status: RoomStatus;
  actions: (string | null)[];
  locked: string[];
  step_deadline: string | null;
  created_at: string;
  updated_at: string;
}

/** Ошибки сервера — коды, экран сам решает, какими словами их показать. */
export type LobbyError =
  | "not_signed_in" | "no_profile" | "bad_args" | "room_not_found" | "not_drafting" | "not_your_turn"
  | "pick_required" | "unknown_hero" | "hero_taken" | "not_member" | "cannot_close" | "network";
/** Ошибки оценок ИИ: те же + «драфт ещё не окончен». */
export type ReviewError = LobbyError | "not_done";
const CODES = new Set<string>(["not_signed_in", "no_profile", "bad_args", "room_not_found", "not_drafting", "not_your_turn", "pick_required", "unknown_hero", "hero_taken", "not_member", "cannot_close", "not_done"]);
/** Код ошибки для экранов лобби (не-лобби коды → «нет связи», их там не бывает). */
export const lobbyCode = (e: unknown): LobbyError => (e instanceof LobbyFail && e.code !== "not_done" ? e.code : "network");
export class LobbyFail extends Error {
  constructor(public code: ReviewError, detail?: string) {
    super(detail ?? code);
  }
}
const fail = (e: { message?: string } | null): never => {
  const m = e?.message ?? "";
  throw new LobbyFail(CODES.has(m) ? (m as ReviewError) : "network", m);
};

// Клиент создаётся один раз и только когда лобби реально открыли (библиотека грузится отдельным куском).
let client: Promise<SupabaseClient> | null = null;
export function sb(opts?: { persist?: boolean }): Promise<SupabaseClient> {
  client ??= import("@supabase/supabase-js").then(({ createClient }) =>
    createClient(URL, KEY, { auth: { persistSession: opts?.persist ?? true, autoRefreshToken: true, storageKey: "wr-lobby-auth" } }),
  );
  return client;
}

export interface Me {
  id: string;
  nick: string | null;
}

/** Вход гостем (без почты). Повторный визит — тот же гость из браузера. */
export async function signIn(): Promise<Me> {
  const c = await sb();
  let { data } = await c.auth.getSession();
  if (!data.session) {
    const r = await c.auth.signInAnonymously();
    if (r.error || !r.data.session) fail(r.error);
    data = { session: r.data.session! };
  }
  const id = data.session!.user.id;
  const p = await c.from("profiles").select("nick").eq("id", id).maybeSingle();
  if (p.error) fail(p.error);
  return { id, nick: p.data?.nick ?? null };
}

export async function setNick(nick: string): Promise<string> {
  const r = await (await sb()).rpc("set_nick", { p_nick: nick });
  if (r.error) fail(r.error);
  return (r.data as { nick: string }).nick;
}

export async function createRoom(visibility: Visibility, side: Side): Promise<Room> {
  const r = await (await sb()).rpc("create_room", { p_visibility: visibility, p_side: side });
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

/** Секунды до конца хода (по часам устройства, не больше 45 — если часы отстают; решает всё равно сервер). */
export const secondsLeft = (room: Room) =>
  room.status === "drafting" && room.step_deadline ? Math.min(MOVE_SECONDS, Math.max(0, Math.ceil((Date.parse(room.step_deadline) - Date.now()) / 1000))) : null;
