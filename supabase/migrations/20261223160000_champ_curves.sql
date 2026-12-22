-- Кривые Эржана: сила чемпиона и вейв-клир по минутам (0–25), шкала 0–100, по патчам. Их читает ИИ драфтера.
-- Писать может только админ (список — в таблице admins, заполняется на сервере, не в коде: репозиторий публичный).

create table public.admins (
  user_id uuid primary key references auth.users on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security; -- политик нет: никто не читает напрямую

create function public.is_admin()
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;

create table public.champ_curves (
  hero_key text not null check (hero_key ~ '^[A-Za-z0-9]{2,30}$'),
  patch text not null check (patch ~ '^[0-9]{1,2}\.[0-9]{1,2}[a-z]?$'),
  kind text not null check (kind in ('power', 'wave')),
  -- 26 точек: минуты 0..25
  points smallint[] not null check (cardinality(points) = 26 and 0 <= all (points) and 100 >= all (points)),
  updated_at timestamptz not null default now(),
  primary key (hero_key, patch, kind)
);
alter table public.champ_curves enable row level security;
-- Читает ИИ в браузере любого посетителя — значит, читать может любой
create policy "кривые читают все" on public.champ_curves for select using (true);

create function public.save_curve(p_key text, p_patch text, p_kind text, p_points smallint[])
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  insert into public.champ_curves (hero_key, patch, kind, points, updated_at) values (p_key, p_patch, p_kind, p_points, now())
  on conflict (hero_key, patch, kind) do update set points = excluded.points, updated_at = now();
exception when check_violation or not_null_violation then raise exception 'bad_args';
end $$;

create function public.delete_curve(p_key text, p_patch text, p_kind text)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  delete from public.champ_curves where hero_key = p_key and patch = p_patch and kind = p_kind;
end $$;

revoke all on function public.is_admin(), public.save_curve(text, text, text, smallint[]), public.delete_curve(text, text, text) from public, anon;
grant execute on function public.is_admin(), public.save_curve(text, text, text, smallint[]), public.delete_curve(text, text, text) to authenticated;
