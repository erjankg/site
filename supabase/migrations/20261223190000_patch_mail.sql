-- Письма о новых патчах (Эржан 2026-12-23: включено у всех, кто вошёл через Google; выключить — в профиле
-- или ссылкой «отписаться» в письме). Отправляет функция patch-mail (supabase/functions/patch-mail), раз в день.
-- Почты игроков отдаются только ей (service_role) — ни экрану, ни другим игрокам.

alter table public.profile_details add column patch_mail boolean not null default true;

-- Патчи, о которых рассылка уже началась; done = письмо ушло всем подписчикам.
create table public.mail_patches (
  patch text primary key,
  started_at timestamptz not null default now(),
  done boolean not null default false
);
-- Кому о каком патче письмо уже ушло (повторно не шлём; при удалении аккаунта строки стираются).
create table public.mail_sends (
  patch text not null references public.mail_patches (patch) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  sent_at timestamptz not null default now(),
  primary key (patch, user_id)
);
alter table public.mail_patches enable row level security; -- политик нет: только функция рассылки
alter table public.mail_sends enable row level security;
-- Последний патч до начала рассылок — уже «отправлен», чтобы первым письмом не прислать старый.
insert into public.mail_patches (patch, done) values ('7.3h', true);

-- Включить/выключить письма о патчах у себя (переключатель в профиле).
create function public.set_patch_mail(p_on boolean)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  if not exists (select 1 from public.profiles where id = auth.uid()) then raise exception 'no_profile'; end if;
  insert into public.profile_details (user_id, patch_mail) values (auth.uid(), coalesce(p_on, true))
  on conflict (user_id) do update set patch_mail = excluded.patch_mail, updated_at = now();
end $$;

-- Своё состояние писем: можно ли получать (вошёл через Google) и включены ли.
create function public.my_patch_mail()
returns table (available boolean, enabled boolean)
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from auth.identities i where i.user_id = auth.uid() and i.provider = 'google'),
         coalesce((select d.patch_mail from public.profile_details d where d.user_id = auth.uid()), true)
  where auth.uid() is not null
$$;

-- Для функции рассылки: кому ещё не ушло письмо о патче (вошли через Google, письма не выключены).
create function public.patch_mail_queue(p_patch text, p_limit int)
returns table (user_id uuid, email text, nick text)
language sql stable security definer set search_path = ''
as $$
  select u.id, u.email::text, p.nick
  from auth.users u
  join public.profiles p on p.id = u.id
  left join public.profile_details d on d.user_id = u.id
  where u.email is not null and u.email <> ''
    and exists (select 1 from auth.identities i where i.user_id = u.id and i.provider = 'google')
    and coalesce(d.patch_mail, true)
    and not exists (select 1 from public.mail_sends s where s.patch = p_patch and s.user_id = u.id)
  order by u.created_at
  limit least(greatest(p_limit, 0), 100)
$$;

-- Для функции рассылки: отписать по ссылке из письма (ссылку проверяет функция своей подписью).
create function public.patch_mail_off(p_user uuid)
returns void language sql security definer set search_path = ''
as $$
  insert into public.profile_details (user_id, patch_mail)
  select p.id, false from public.profiles p where p.id = p_user
  on conflict (user_id) do update set patch_mail = false, updated_at = now()
$$;

revoke all on function public.set_patch_mail(boolean), public.my_patch_mail(),
  public.patch_mail_queue(text, int), public.patch_mail_off(uuid) from public, anon, authenticated;
grant execute on function public.set_patch_mail(boolean), public.my_patch_mail() to authenticated;
grant execute on function public.patch_mail_queue(text, int), public.patch_mail_off(uuid) to service_role;
grant select, insert, update on public.mail_patches, public.mail_sends to service_role;
