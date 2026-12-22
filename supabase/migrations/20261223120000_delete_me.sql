-- Удаление своего аккаунта игроком (кнопка «Удалить аккаунт»; обещано в политике конфиденциальности).
-- Стирается: аккаунт (в т.ч. привязка Google), ник, оценки ИИ, приглашения, членство в комнатах.
-- Комнаты остаются у соперника в истории; место удалённого = пусто (ходы — не личные данные).

-- Создатель комнаты может быть удалён.
alter table public.rooms alter column host drop not null;

-- История: «я играл» = в комнате сели оба (начался драфт) — даже если соперник потом удалил аккаунт.
create or replace function public.my_history(p_limit int default 50)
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
  where auth.uid() in (r.blue, r.red)
    and ((r.blue is not null and r.red is not null) or r.status = 'done' or cardinality(r.actions) > 0)
  order by r.created_at desc
  limit least(greatest(p_limit, 1), 200)
$$;
revoke all on function public.my_history(int) from public, anon;
grant execute on function public.my_history(int) to authenticated;

create function public.delete_me()
returns void
language plpgsql security definer set search_path = ''
as $$
declare u uuid := auth.uid();
begin
  if u is null then raise exception 'not_signed_in'; end if;
  -- Незаконченные комнаты закрываются (соперник видит «закрыто», а не вечный ход удалённого).
  update public.rooms set status = 'closed', step_deadline = null, updated_at = now()
  where u in (host, blue, red) and status in ('waiting', 'drafting');
  update public.rooms set host = null where host = u;
  update public.rooms set blue = null where blue = u;
  update public.rooms set red = null where red = u;
  -- Каскад: profiles → room_members, ai_ratings, invites; auth.identities/sessions — внутри auth.
  delete from auth.users where id = u;
end $$;
revoke all on function public.delete_me() from public, anon;
grant execute on function public.delete_me() to authenticated;
