-- Драфт доигрывается сам, даже если оба игрока ушли: раз в минуту сервер проходит просроченные ходы
-- (бан — пропуск, пик — случайный свободный чемпион), как если бы кто-то сидел и ждал таймер.
create function public._finish_overdue() returns integer
language plpgsql security definer set search_path = ''
as $$
declare
  rid uuid;
  n integer := 0;
begin
  for rid in select id from public.rooms where status = 'drafting' and step_deadline < now() loop
    perform public._apply_timeouts(rid);
    n := n + 1;
  end loop;
  return n;
end $$;

revoke execute on function public._finish_overdue() from public, anon, authenticated;

select cron.schedule('finish-overdue-drafts', '* * * * *', 'select public._finish_overdue()');
