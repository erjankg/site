-- Оценки ответов ИИ после драфта: быстрая общая (overall) и подробные — итог (summary) и каждый ход (move:1..20).
-- 1–10 + комментарий. Чужие оценки не видны никому из игроков; Эржан смотрит их в панели Supabase.
create table public.ai_ratings (
  room_id uuid not null references public.rooms (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  target text not null check (target ~ '^(overall|summary|move:([1-9]|1[0-9]|20))$'),
  score smallint not null check (score between 1 and 10),
  comment text check (char_length(comment) <= 500),
  ai_text text check (char_length(ai_text) <= 2000), -- что ИИ сказал в этот момент (мозг меняется — чтобы знать, что оценили)
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (room_id, user_id, target)
);
alter table public.ai_ratings enable row level security;
create policy "свои оценки видит только автор" on public.ai_ratings for select using (user_id = auth.uid());

-- Оценить (или переоценить) ответ ИИ. Только участник комнаты (игрок или зритель) и только после конца драфта.
create function public.rate_ai(p_room uuid, p_target text, p_score int, p_comment text default null, p_ai_text text default null)
returns public.ai_ratings
language plpgsql security definer set search_path = ''
as $$
declare r public.ai_ratings;
begin
  if not public.is_member(p_room) then raise exception 'not_member'; end if;
  if not exists (select 1 from public.rooms where id = p_room and status = 'done') then raise exception 'not_done'; end if;
  insert into public.ai_ratings (room_id, user_id, target, score, comment, ai_text)
  values (p_room, auth.uid(), p_target, p_score, nullif(trim(p_comment), ''), left(p_ai_text, 2000))
  on conflict (room_id, user_id, target) do update
    set score = excluded.score, comment = excluded.comment, ai_text = excluded.ai_text, updated_at = now()
  returning * into r;
  return r;
exception
  when check_violation then raise exception 'bad_args';
end $$;

revoke execute on function public.rate_ai(uuid, text, int, text, text) from public, anon;
grant execute on function public.rate_ai(uuid, text, int, text, text) to authenticated;
