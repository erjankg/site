-- Новые чемпионы попадают в heroes сами: раз в сутки сервер читает список с сайта.
-- Только добавляет (on conflict do nothing) — удалить или испортить список не может.
create extension if not exists http with schema extensions;
create extension if not exists pg_cron with schema pg_catalog;

create or replace function public._sync_heroes() returns integer
language plpgsql security definer set search_path = '' as $$
declare
  r extensions.http_response;
  added integer;
begin
  r := extensions.http_get('https://pro-wildrift.com/data/index.json');
  if r.status <> 200 then
    raise warning 'sync_heroes: статус %', r.status;
    return 0;
  end if;
  insert into public.heroes (id)
  select c->>'heroId'
  from jsonb_array_elements(r.content::jsonb -> 'champions') c
  where c->>'heroId' ~ '^[0-9]{4,6}$'
  on conflict (id) do nothing;
  get diagnostics added = row_count;
  return added;
end $$;

revoke execute on function public._sync_heroes() from public, anon, authenticated;

select cron.schedule('sync-heroes', '17 3 * * *', 'select public._sync_heroes()');
