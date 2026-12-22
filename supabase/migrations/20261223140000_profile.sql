-- Профиль игрока (вкладка «Профиль») и список игроков (вкладка «Пользователи»).
-- Данные профиля — в отдельной закрытой таблице: напрямую не читается никем, только функциями ниже.
-- «Показывать мой профиль» включено у всех по умолчанию; выключил — другие видят только ник.
-- Тир-листы игрока — в аккаунте, видит только он сам.

create table public.profile_details (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  main_role text check (main_role in ('top', 'jungle', 'mid', 'adc', 'support')),
  max_rank text check (max_rank in ('iron', 'bronze', 'silver', 'gold', 'platinum', 'emerald', 'diamond',
                                    'master', 'grandmaster', 'challenger', 'sovereign')),
  -- только ники/хэндлы (ссылку строит экран): {"youtube": "...", "twitch": "...", "telegram": "...", "instagram": "..."}
  socials jsonb not null default '{}' check (jsonb_typeof(socials) = 'object'),
  visible boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.profile_details enable row level security; -- политик нет: только через функции

create table public.user_tiers (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  boards jsonb not null check (jsonb_typeof(boards) = 'object' and pg_column_size(boards) < 32768),
  updated_at timestamptz not null default now()
);
alter table public.user_tiers enable row level security;
create policy "свои тир-листы" on public.user_tiers for select using (user_id = auth.uid());

-- Ссылка или ник → чистый хэндл; мусор → NULL. Для каждой сети свой адрес.
create function public._handle(p_net text, p_val text)
returns text language plpgsql immutable set search_path = ''
as $$
declare v text := btrim(coalesce(p_val, ''));
begin
  if v = '' then return null; end if;
  v := regexp_replace(v, '^(https?://)?(www\.|m\.)?', '', 'i');
  v := case p_net
    when 'youtube' then regexp_replace(v, '^(youtube\.com/)(channel/|c/|user/)?', '', 'i')
    when 'twitch' then regexp_replace(v, '^twitch\.tv/', '', 'i')
    when 'telegram' then regexp_replace(v, '^(t\.me|telegram\.me)/', '', 'i')
    when 'instagram' then regexp_replace(v, '^instagram\.com/', '', 'i')
  end;
  v := regexp_replace(v, '[/?#].*$', '');
  if p_net <> 'youtube' then v := ltrim(v, '@'); end if;
  if v !~ '^@?[A-Za-z0-9_.-]{1,60}$' then return null; end if;
  return v;
end $$;

-- Сохранить свой профиль (все поля по желанию; NULL/пусто = убрать).
create function public.set_profile(p_role text, p_rank text, p_socials jsonb, p_visible boolean)
returns void language plpgsql security definer set search_path = ''
as $$
declare s jsonb := '{}'; k text;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  if not exists (select 1 from public.profiles where id = auth.uid()) then raise exception 'no_profile'; end if;
  if p_socials is not null and jsonb_typeof(p_socials) <> 'object' then raise exception 'bad_args'; end if;
  foreach k in array array['youtube', 'twitch', 'telegram', 'instagram'] loop
    if p_socials ? k and public._handle(k, p_socials ->> k) is not null then
      s := s || jsonb_build_object(k, public._handle(k, p_socials ->> k));
    end if;
  end loop;
  insert into public.profile_details (user_id, main_role, max_rank, socials, visible, updated_at)
  values (auth.uid(), nullif(p_role, ''), nullif(p_rank, ''), s, coalesce(p_visible, true), now())
  on conflict (user_id) do update set main_role = excluded.main_role, max_rank = excluded.max_rank,
    socials = excluded.socials, visible = excluded.visible, updated_at = now();
exception when check_violation then raise exception 'bad_args';
end $$;

-- Профиль игрока: ник всегда; остальное — если показ включён или это я.
create function public.get_profile(p_user uuid)
returns table (id uuid, nick text, main_role text, max_rank text, socials jsonb, visible boolean, google boolean)
language sql stable security definer set search_path = ''
as $$
  select p.id, p.nick,
         case when o.ok then d.main_role end,
         case when o.ok then d.max_rank end,
         case when o.ok then coalesce(d.socials, '{}') else '{}' end,
         coalesce(d.visible, true),
         -- «вошёл через Google» — только себе (почту не отдаём никогда)
         case when p.id = auth.uid() then exists (select 1 from auth.identities i where i.user_id = p.id and i.provider = 'google') end
  from public.profiles p
  left join public.profile_details d on d.user_id = p.id
  cross join lateral (select (p.id = auth.uid() or coalesce(d.visible, true)) as ok) o
  where p.id = p_user
$$;

-- Список игроков для вкладки «Пользователи»: поиск по нику, новые сверху. Скрытые — только ник.
create function public.list_players(p_query text default null, p_limit int default 50, p_offset int default 0)
returns table (id uuid, nick text, main_role text, max_rank text)
language sql stable security definer set search_path = ''
as $$
  select p.id, p.nick,
         case when coalesce(d.visible, true) then d.main_role end,
         case when coalesce(d.visible, true) then d.max_rank end
  from public.profiles p
  left join public.profile_details d on d.user_id = p.id
  where p.id is distinct from auth.uid()
    and (coalesce(btrim(p_query), '') = '' or p.nick ilike '%' || replace(replace(replace(btrim(p_query), '\', '\\'), '%', '\%'), '_', '\_') || '%')
  order by p.created_at desc
  limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0)
$$;

-- Свои тир-листы в аккаунт (целиком, как в браузере: роль → {чемп → тир}).
create function public.save_tiers(p_boards jsonb)
returns timestamptz language plpgsql security definer set search_path = ''
as $$
declare t timestamptz := now();
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  if not exists (select 1 from public.profiles where id = auth.uid()) then raise exception 'no_profile'; end if;
  if p_boards is null or jsonb_typeof(p_boards) <> 'object' then raise exception 'bad_args'; end if;
  insert into public.user_tiers (user_id, boards, updated_at) values (auth.uid(), p_boards, t)
  on conflict (user_id) do update set boards = excluded.boards, updated_at = t;
  return t;
exception when check_violation then raise exception 'bad_args';
end $$;

revoke all on function public._handle(text, text) from public, anon, authenticated;
revoke all on function public.set_profile(text, text, jsonb, boolean), public.get_profile(uuid),
  public.list_players(text, int, int), public.save_tiers(jsonb) from public, anon;
grant execute on function public.set_profile(text, text, jsonb, boolean), public.get_profile(uuid),
  public.list_players(text, int, int), public.save_tiers(jsonb) to authenticated;
