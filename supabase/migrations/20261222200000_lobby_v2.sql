-- Лобби v2 (решения Эржана 2026-12-22):
-- 1) Две ссылки: капитана (место игрока) и зрителей. В закрытой комнате по ссылке зрителей — только смотреть.
--    Код капитана хранится в отдельной таблице, которую не видит никто, кроме хозяина (через room_links).
-- 2) Настройки лобби (хозяин, пока соперник не пришёл): таймер 30/45/60/90 или без таймера; глобал-баны —
--    чемпионы, которых в этом лобби нельзя ни пикнуть, ни забанить (забагован, только вышел). Хранятся в rooms.locked.
-- 3) Брошенный драфт (никого нет — таймер никто не дёргает) закрывается, без случайных пиков.
-- 4) История: драфты, где я играл. 5) Приглашения из активных пользователей — капитаном или зрителем.

-- ── Таймер ──
alter table public.rooms add column move_seconds smallint default 45 check (move_seconds in (30, 45, 60, 90));
-- NULL = без таймера

-- ── Код капитана: никто не читает таблицу напрямую ──
create table public.room_secrets (
  room_id uuid primary key references public.rooms (id) on delete cascade,
  cap_code text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)
);
alter table public.room_secrets enable row level security; -- политик нет: читать могут только функции сервера
insert into public.room_secrets (room_id) select id from public.rooms;

-- Срок хода по таймеру комнаты (NULL — без таймера)
create function public._deadline(r public.rooms, base timestamptz) returns timestamptz
language sql immutable set search_path = ''
as $$ select case when r.move_seconds is null then null else base + make_interval(secs => r.move_seconds) end $$;

-- Глобал-баны: только известные чемпионы, без повторов, не больше 30
create function public._clean_locked(p text[]) returns text[]
language sql stable set search_path = ''
as $$ select coalesce(array_agg(distinct h.id), '{}') from public.heroes h where h.id = any (coalesce(p, '{}')) $$;

-- ── Создать комнату с настройками ──
drop function public.create_room(text, text);
create function public.create_room(p_visibility text, p_side text, p_seconds int default 45, p_locked text[] default '{}', p_timer boolean default true)
returns public.rooms
language plpgsql security definer set search_path = ''
as $$
declare r public.rooms;
begin
  if not exists (select 1 from public.profiles where id = auth.uid()) then raise exception 'no_profile'; end if;
  if p_visibility not in ('open', 'closed') or p_side not in ('blue', 'red')
     or (p_timer and p_seconds not in (30, 45, 60, 90)) or cardinality(coalesce(p_locked, '{}')) > 30 then
    raise exception 'bad_args';
  end if;
  insert into public.rooms (host, visibility, blue, red, move_seconds, locked)
  values (auth.uid(), p_visibility,
          case when p_side = 'blue' then auth.uid() end,
          case when p_side = 'red' then auth.uid() end,
          case when p_timer then p_seconds end,
          public._clean_locked(p_locked))
  returning * into r;
  insert into public.room_secrets (room_id) values (r.id);
  insert into public.room_members (room_id, user_id, role) values (r.id, auth.uid(), 'player');
  return r;
end $$;

-- ── Поменять настройки: хозяин, пока соперник не пришёл ──
create function public.set_room_settings(p_room uuid, p_timer boolean, p_seconds int, p_locked text[], p_visibility text)
returns public.rooms
language plpgsql security definer set search_path = ''
as $$
declare r public.rooms;
begin
  if (p_timer and p_seconds not in (30, 45, 60, 90)) or cardinality(coalesce(p_locked, '{}')) > 30
     or p_visibility not in ('open', 'closed') then
    raise exception 'bad_args';
  end if;
  update public.rooms
  set move_seconds = case when p_timer then p_seconds end, locked = public._clean_locked(p_locked),
      visibility = p_visibility, updated_at = now()
  where id = p_room and host = auth.uid() and status = 'waiting'
  returning * into r;
  if not found then raise exception 'cannot_change'; end if;
  return r;
end $$;

-- ── Ссылки комнаты (только хозяину): код зрителей и код капитана ──
create function public.room_links(p_room uuid) returns table (code text, cap_code text)
language sql stable security definer set search_path = ''
as $$
  select r.code, s.cap_code from public.rooms r join public.room_secrets s on s.room_id = r.id
  where r.id = p_room and r.host = auth.uid()
$$;

-- Посадить на свободное место и начать драфт (общая часть для ссылки капитана, открытой комнаты и приглашения)
create function public._seat(p_room uuid, p_user uuid) returns public.rooms
language plpgsql security definer set search_path = ''
as $$
declare r public.rooms;
begin
  select * into r from public.rooms where id = p_room for update;
  if p_user in (r.blue, r.red) then return r; end if;
  if r.status = 'waiting' and (r.blue is null or r.red is null) then
    if r.blue is null then r.blue := p_user; else r.red := p_user; end if;
    r.status := 'drafting';
    r.step_deadline := public._deadline(r, now());
    update public.rooms set blue = r.blue, red = r.red, status = r.status, step_deadline = r.step_deadline, updated_at = now()
    where id = r.id;
    insert into public.room_members (room_id, user_id, role) values (r.id, p_user, 'player')
    on conflict (room_id, user_id) do update set role = 'player';
  else
    insert into public.room_members (room_id, user_id, role) values (r.id, p_user, 'spectator')
    on conflict (room_id, user_id) do nothing;
  end if;
  return r;
end $$;

-- ── Войти по коду ──
-- Код капитана → место игрока (если свободно). Код зрителей → в открытой комнате место, если свободно; в закрытой — зритель.
-- Закрытая/брошенная комната открывается только её участникам (посмотреть доску из истории).
drop function public.join_room(text);
create function public.join_room(p_code text) returns public.rooms
language plpgsql security definer set search_path = ''
as $$
declare
  r public.rooms;
  cap boolean := false;
begin
  if not exists (select 1 from public.profiles where id = auth.uid()) then raise exception 'no_profile'; end if;
  select * into r from public.rooms where code = p_code;
  if not found then
    select rm.* into r from public.rooms rm join public.room_secrets s on s.room_id = rm.id where s.cap_code = p_code;
    cap := found;
  end if;
  if r.id is null then raise exception 'room_not_found'; end if;
  if r.status = 'closed' then
    if public.is_member(r.id) then return r; end if;
    raise exception 'room_not_found';
  end if;
  if cap or r.visibility = 'open' then return public._seat(r.id, auth.uid()); end if;
  if auth.uid() in (r.blue, r.red) then return r; end if;
  insert into public.room_members (room_id, user_id, role) values (r.id, auth.uid(), 'spectator')
  on conflict (room_id, user_id) do nothing;
  return r;
end $$;

-- ── Ход и таймер — по таймеру комнаты ──
create or replace function public.make_move(p_room uuid, p_hero text) returns public.rooms
language plpgsql security definer set search_path = ''
as $$
declare
  r public.rooms;
  s public.draft_steps;
begin
  perform public._apply_timeouts(p_room);
  select * into r from public.rooms where id = p_room for update;
  if not found then raise exception 'room_not_found'; end if;
  if r.status <> 'drafting' then raise exception 'not_drafting'; end if;
  select * into s from public.draft_steps where n = public._step_count(r.actions) + 1;
  if auth.uid() is distinct from (case when s.side = 'blue' then r.blue else r.red end) then raise exception 'not_your_turn'; end if;
  if p_hero is null then
    if s.kind <> 'ban' then raise exception 'pick_required'; end if;
  else
    if not exists (select 1 from public.heroes where id = p_hero) then raise exception 'unknown_hero'; end if;
    if p_hero = any (array_remove(r.actions, null) || r.locked) then raise exception 'hero_taken'; end if;
  end if;
  r.actions := array_append(r.actions, p_hero);
  if public._step_count(r.actions) >= 20 then
    r.status := 'done';
    r.step_deadline := null;
  else
    r.step_deadline := public._deadline(r, now());
  end if;
  update public.rooms set actions = r.actions, status = r.status, step_deadline = r.step_deadline, updated_at = now()
  where id = r.id;
  return r;
end $$;

create or replace function public._apply_timeouts(p_room uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  r public.rooms;
  s public.draft_steps;
  pick text;
begin
  select * into r from public.rooms where id = p_room for update;
  while r.status = 'drafting' and r.step_deadline is not null and now() > r.step_deadline loop
    select * into s from public.draft_steps where n = public._step_count(r.actions) + 1;
    pick := null;
    if s.kind = 'pick' then
      select h.id into pick from public.heroes h
      where not (h.id = any (array_remove(r.actions, null) || r.locked))
      order by random() limit 1;
    end if;
    r.actions := array_append(r.actions, pick);
    if public._step_count(r.actions) >= 20 then
      r.status := 'done';
      r.step_deadline := null;
    else
      r.step_deadline := public._deadline(r, r.step_deadline);
    end if;
  end loop;
  update public.rooms set actions = r.actions, status = r.status, step_deadline = r.step_deadline, updated_at = now()
  where id = p_room and (actions is distinct from r.actions or status is distinct from r.status);
end $$;

-- ── Брошенные комнаты закрываются (вместо доигрывания) ──
-- Пока в комнате кто-то есть, его браузер сам просит сервер пройти просроченный ход (через ~1 сек).
-- Ход просрочен на 2+ минуты — значит, никого нет: закрываем как есть, без случайных пиков.
-- (Запас 2 минуты: свёрнутая вкладка Chrome дёргает таймер раз в минуту — такой игрок не ушёл.)
-- Без таймера: 30 минут без ходов. Ждёт соперника больше 2 часов — тоже закрываем.
select cron.unschedule('finish-overdue-drafts');
drop function public._finish_overdue();
create function public._close_abandoned() returns integer
language plpgsql security definer set search_path = ''
as $$
declare n integer;
begin
  update public.rooms set status = 'closed', step_deadline = null, updated_at = now()
  where (status = 'drafting' and step_deadline < now() - interval '2 minutes')
     or (status = 'drafting' and move_seconds is null and updated_at < now() - interval '30 minutes')
     or (status = 'waiting' and created_at < now() - interval '2 hours');
  get diagnostics n = row_count;
  return n;
end $$;
select cron.schedule('close-abandoned-rooms', '* * * * *', 'select public._close_abandoned()');

-- ── История: драфты, где я играл (сели оба капитана) ──
create function public.my_history(p_limit int default 50)
returns table (id uuid, code text, status text, my_side text, opponent text, opponent_nick text,
               actions text[], locked text[], move_seconds smallint, created_at timestamptz, updated_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  select r.id, r.code, r.status,
         case when r.blue = auth.uid() then 'blue' else 'red' end,
         case when r.blue = auth.uid() then r.red else r.blue end,
         p.nick, r.actions, r.locked, r.move_seconds, r.created_at, r.updated_at
  from public.rooms r
  left join public.profiles p on p.id = case when r.blue = auth.uid() then r.red else r.blue end
  where auth.uid() in (r.blue, r.red) and r.blue is not null and r.red is not null
  order by r.created_at desc
  limit least(greatest(p_limit, 1), 200)
$$;

-- ── Приглашения из активных пользователей ──
create table public.invites (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms (id) on delete cascade,
  from_user uuid not null references public.profiles (id) on delete cascade,
  to_user uuid not null references public.profiles (id) on delete cascade,
  role text not null check (role in ('player', 'spectator')),
  status text not null default 'sent' check (status in ('sent', 'accepted', 'declined')),
  created_at timestamptz not null default now()
);
create index invites_to_user on public.invites (to_user, status);
alter table public.invites enable row level security;
create policy "приглашение видят отправитель и получатель" on public.invites for select
  using (auth.uid() in (from_user, to_user));
alter publication supabase_realtime add table public.invites;

-- Пригласить: только хозяин; капитаном — пока место свободно; не больше 20 приглашений на комнату.
create function public.invite(p_room uuid, p_to uuid, p_role text) returns public.invites
language plpgsql security definer set search_path = ''
as $$
declare
  r public.rooms;
  i public.invites;
begin
  select * into r from public.rooms where id = p_room;
  if not found or r.host is distinct from auth.uid() or r.status not in ('waiting', 'drafting') then raise exception 'cannot_invite'; end if;
  if p_role not in ('player', 'spectator') or p_to = auth.uid() or not exists (select 1 from public.profiles where id = p_to) then
    raise exception 'bad_args';
  end if;
  if p_role = 'player' and not (r.status = 'waiting' and (r.blue is null or r.red is null)) then raise exception 'seat_taken'; end if;
  if (select count(*) from public.invites where room_id = p_room) >= 20 then raise exception 'too_many_invites'; end if;
  insert into public.invites (room_id, from_user, to_user, role) values (p_room, auth.uid(), p_to, p_role) returning * into i;
  return i;
end $$;

-- Принять: место капитана, если ещё свободно (иначе — зрителем). Приглашение живёт 15 минут.
create function public.accept_invite(p_invite uuid) returns public.rooms
language plpgsql security definer set search_path = ''
as $$
declare
  i public.invites;
  r public.rooms;
begin
  select * into i from public.invites where id = p_invite and to_user = auth.uid() and status = 'sent' for update;
  if not found or i.created_at < now() - interval '15 minutes' then raise exception 'invite_expired'; end if;
  select * into r from public.rooms where id = i.room_id;
  if r.status not in ('waiting', 'drafting') then raise exception 'invite_expired'; end if;
  update public.invites set status = 'accepted' where id = i.id;
  if i.role = 'player' then return public._seat(i.room_id, auth.uid()); end if;
  insert into public.room_members (room_id, user_id, role) values (i.room_id, auth.uid(), 'spectator')
  on conflict (room_id, user_id) do nothing;
  return r;
end $$;

create function public.decline_invite(p_invite uuid) returns void
language sql security definer set search_path = ''
as $$ update public.invites set status = 'declined' where id = p_invite and to_user = auth.uid() and status = 'sent' $$;

-- ── Права: новые функции у Supabase по умолчанию открыты всем — закрываем и открываем только нужные ──
revoke execute on function public._deadline(public.rooms, timestamptz), public._clean_locked(text[]),
  public._seat(uuid, uuid), public._close_abandoned(),
  public.create_room(text, text, int, text[], boolean), public.set_room_settings(uuid, boolean, int, text[], text),
  public.room_links(uuid), public.join_room(text), public.my_history(int),
  public.invite(uuid, uuid, text), public.accept_invite(uuid), public.decline_invite(uuid)
  from public, anon, authenticated;
grant execute on function public.create_room(text, text, int, text[], boolean), public.set_room_settings(uuid, boolean, int, text[], text),
  public.room_links(uuid), public.join_room(text), public.my_history(int),
  public.invite(uuid, uuid, text), public.accept_invite(uuid), public.decline_invite(uuid)
  to authenticated;
