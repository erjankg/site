-- Оверлей для стрима Эржана: пульт на сайте (#overlay) пишет состояние, страница в OBS (/overlay/?key=…) его читает.
-- Писать может только админ (public.is_admin). Читать — только тот, у кого есть личный ключ из ссылки для OBS.
create table public.stream_overlays (
  user_id uuid primary key references auth.users on delete cascade,
  key uuid not null unique default gen_random_uuid(),
  state jsonb not null default '{}' check (jsonb_typeof(state) = 'object' and octet_length(state::text) <= 4000),
  updated_at timestamptz not null default now()
);
alter table public.stream_overlays enable row level security; -- политик нет: доступ только через функции ниже

-- Свой оверлей (нет — создаётся)
create function public.my_overlay()
returns jsonb language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  insert into public.stream_overlays (user_id) values (auth.uid()) on conflict (user_id) do nothing;
  return (select jsonb_build_object('key', key, 'state', state) from public.stream_overlays where user_id = auth.uid());
end $$;

-- Меняет только присланные поля: телефон и ноутбук не затирают правки друг друга
create function public.save_overlay(p_patch jsonb)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare r jsonb;
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  if p_patch is null or jsonb_typeof(p_patch) <> 'object' then raise exception 'bad_args'; end if;
  update public.stream_overlays set state = state || p_patch, updated_at = now() where user_id = auth.uid() returning state into r;
  if r is null then raise exception 'bad_args'; end if;
  return r;
exception when check_violation then raise exception 'bad_args';
end $$;

-- Новая ссылка для OBS (если старую кто-то увидел)
create function public.new_overlay_key()
returns uuid language plpgsql security definer set search_path = ''
as $$
declare k uuid;
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  update public.stream_overlays set key = gen_random_uuid() where user_id = auth.uid() returning key into k;
  return k;
end $$;

-- Для OBS: без входа, по ключу
create function public.get_overlay(p_key uuid)
returns jsonb language sql stable security definer set search_path = ''
as $$ select state from public.stream_overlays where key = p_key $$;

revoke all on function public.my_overlay(), public.save_overlay(jsonb), public.new_overlay_key(), public.get_overlay(uuid) from public, anon, authenticated;
grant execute on function public.my_overlay(), public.save_overlay(jsonb), public.new_overlay_key() to authenticated;
grant execute on function public.get_overlay(uuid) to anon, authenticated;
