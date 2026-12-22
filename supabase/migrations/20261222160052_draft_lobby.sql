-- Лобби драфта «игрок против игрока».
-- Профили, комнаты (открытые / закрытые по ссылке), участники (игроки и зрители), ходы.
-- Сервер сам проверяет каждый ход: чей ход, свободен ли чемпион, не вышло ли время (45 сек).
-- Писать в таблицы напрямую нельзя — только через функции ниже.

-- ───────── Профили ─────────
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  nick text not null check (char_length(nick) between 2 and 24),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "профили видны всем" on public.profiles for select using (true);

-- ───────── Справочники ─────────
-- Чемпионы (heroId Tencent): из них берётся случайный пик, если время вышло.
create table public.heroes (id text primary key check (id ~ '^[0-9]{4,6}$'));
alter table public.heroes enable row level security;
create policy "чемпионы видны всем" on public.heroes for select using (true);

-- Турнирный порядок, как в драфтере сайта (src/draft/rules.ts, TOURNAMENT): 3 бана · 3 пика · 2 бана · 2 пика.
create table public.draft_steps (
  n int primary key,
  side text not null check (side in ('blue', 'red')),
  kind text not null check (kind in ('ban', 'pick'))
);
alter table public.draft_steps enable row level security;
create policy "порядок виден всем" on public.draft_steps for select using (true);
insert into public.draft_steps (n, side, kind) values
  (1, 'blue', 'ban'), (2, 'red', 'ban'), (3, 'blue', 'ban'), (4, 'red', 'ban'), (5, 'blue', 'ban'), (6, 'red', 'ban'),
  (7, 'blue', 'pick'), (8, 'red', 'pick'), (9, 'red', 'pick'), (10, 'blue', 'pick'), (11, 'blue', 'pick'), (12, 'red', 'pick'),
  (13, 'red', 'ban'), (14, 'blue', 'ban'), (15, 'red', 'ban'), (16, 'blue', 'ban'),
  (17, 'red', 'pick'), (18, 'blue', 'pick'), (19, 'blue', 'pick'), (20, 'red', 'pick');

-- ───────── Комнаты ─────────
create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 10),
  host uuid not null references public.profiles (id),
  blue uuid references public.profiles (id),
  red uuid references public.profiles (id),
  visibility text not null default 'open' check (visibility in ('open', 'closed')),
  status text not null default 'waiting' check (status in ('waiting', 'drafting', 'done', 'closed')),
  actions text[] not null default '{}', -- по порядку draft_steps; NULL = бан пропущен
  locked text[] not null default '{}',  -- недоступны обоим (фирлес-серия, позже)
  step_deadline timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index rooms_open_idx on public.rooms (created_at desc) where visibility = 'open' and status = 'waiting';

create table public.room_members (
  room_id uuid not null references public.rooms (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null check (role in ('player', 'spectator')),
  joined_at timestamptz not null default now(),
  primary key (room_id, user_id)
);
alter table public.rooms enable row level security;
alter table public.room_members enable row level security;

-- Участник комнаты? (security definer — чтобы правило доступа не зациклилось на самой таблице)
create function public.is_member(p_room uuid) returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.room_members m where m.room_id = p_room and m.user_id = auth.uid()) $$;

create policy "открытые видны всем, закрытые — участникам" on public.rooms for select
  using (visibility = 'open' or public.is_member(id));
create policy "участники видны тем, кто видит комнату" on public.room_members for select
  using (exists (select 1 from public.rooms r where r.id = room_id and (r.visibility = 'open' or public.is_member(r.id))));

-- ───────── Внутренние помощники ─────────
create function public._step_count(p_actions text[]) returns int
language sql immutable set search_path = ''
as $$ select coalesce(array_length(p_actions, 1), 0) $$;

-- Время вышло — ход делает сервер: бан пропускается, пик — случайный свободный чемпион.
-- Срок следующего хода считается от срока прошлого: если ушли оба, драфт всё равно доходит до конца.
create function public._apply_timeouts(p_room uuid) returns void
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
      r.step_deadline := r.step_deadline + interval '45 seconds';
    end if;
  end loop;
  update public.rooms set actions = r.actions, status = r.status, step_deadline = r.step_deadline, updated_at = now()
  where id = p_room and (actions is distinct from r.actions or status is distinct from r.status);
end $$;

-- ───────── Функции для сайта ─────────
-- Ник: создать или поменять свой профиль.
create function public.set_nick(p_nick text) returns public.profiles
language plpgsql security definer set search_path = ''
as $$
declare p public.profiles;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  insert into public.profiles (id, nick) values (auth.uid(), trim(p_nick))
  on conflict (id) do update set nick = excluded.nick
  returning * into p;
  return p;
end $$;

-- Создать комнату: открытая (видна в списке) или закрытая (только по ссылке). Хозяин выбирает сторону.
create function public.create_room(p_visibility text, p_side text) returns public.rooms
language plpgsql security definer set search_path = ''
as $$
declare r public.rooms;
begin
  if not exists (select 1 from public.profiles where id = auth.uid()) then raise exception 'no_profile'; end if;
  if p_visibility not in ('open', 'closed') or p_side not in ('blue', 'red') then raise exception 'bad_args'; end if;
  insert into public.rooms (host, visibility, blue, red)
  values (auth.uid(), p_visibility,
          case when p_side = 'blue' then auth.uid() end,
          case when p_side = 'red' then auth.uid() end)
  returning * into r;
  insert into public.room_members (room_id, user_id, role) values (r.id, auth.uid(), 'player');
  return r;
end $$;

-- Войти по коду: свободное место — игроком (драфт стартует), иначе — зрителем.
create function public.join_room(p_code text) returns public.rooms
language plpgsql security definer set search_path = ''
as $$
declare r public.rooms;
begin
  if not exists (select 1 from public.profiles where id = auth.uid()) then raise exception 'no_profile'; end if;
  select * into r from public.rooms where code = p_code for update;
  if not found or r.status = 'closed' then raise exception 'room_not_found'; end if;
  if auth.uid() in (r.blue, r.red) then return r; end if; -- уже игрок: просто вернулся
  if r.status = 'waiting' and (r.blue is null or r.red is null) then
    if r.blue is null then r.blue := auth.uid(); else r.red := auth.uid(); end if;
    r.status := 'drafting';
    r.step_deadline := now() + interval '45 seconds';
    update public.rooms set blue = r.blue, red = r.red, status = r.status, step_deadline = r.step_deadline, updated_at = now()
    where id = r.id;
    insert into public.room_members (room_id, user_id, role) values (r.id, auth.uid(), 'player')
    on conflict (room_id, user_id) do update set role = 'player';
  else
    insert into public.room_members (room_id, user_id, role) values (r.id, auth.uid(), 'spectator')
    on conflict (room_id, user_id) do nothing;
  end if;
  return r;
end $$;

-- Ход игрока. p_hero = NULL — пропустить бан. Сначала сервер доигрывает просроченные ходы.
create function public.make_move(p_room uuid, p_hero text) returns public.rooms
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
    r.step_deadline := now() + interval '45 seconds';
  end if;
  update public.rooms set actions = r.actions, status = r.status, step_deadline = r.step_deadline, updated_at = now()
  where id = r.id;
  return r;
end $$;

-- Время вышло: любой участник (игрок или зритель) просит сервер доиграть просроченный ход.
create function public.tick(p_room uuid) returns public.rooms
language plpgsql security definer set search_path = ''
as $$
declare r public.rooms;
begin
  if not public.is_member(p_room) then raise exception 'not_member'; end if;
  perform public._apply_timeouts(p_room);
  select * into r from public.rooms where id = p_room;
  return r;
end $$;

-- Хозяин закрывает комнату, пока второй не пришёл.
create function public.close_room(p_room uuid) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  update public.rooms set status = 'closed', updated_at = now()
  where id = p_room and host = auth.uid() and status = 'waiting';
  if not found then raise exception 'cannot_close'; end if;
end $$;

-- Вызывать функции могут только вошедшие (в том числе гости). Внутренние помощники — никто снаружи.
revoke execute on all functions in schema public from public, anon;
grant execute on function public.set_nick(text), public.create_room(text, text), public.join_room(text),
  public.make_move(uuid, text), public.tick(uuid), public.close_room(uuid), public.is_member(uuid) to authenticated;
revoke execute on function public._apply_timeouts(uuid), public._step_count(text[]) from authenticated;

-- Мгновенные обновления комнаты у игроков и зрителей
alter publication supabase_realtime add table public.rooms;
