-- Пост о новом патче в Telegram-канал t.me/pro_wildrift (Эржан 2026-12-23) + проверка каждый час.
-- tg_posted: пост уже ушёл (один раз на патч). 7.3h — старый, 7.3i Эржан опубликовал вручную 23.12.
alter table public.mail_patches add column tg_posted boolean not null default false;
update public.mail_patches set tg_posted = true where patch = '7.3h';
insert into public.mail_patches (patch, done, tg_posted) values ('7.3i', false, true)
on conflict (patch) do update set tg_posted = true;

-- Робот патч-нотов (GitHub patch-watch.yml) работает в :07 каждого часа, сайт отдаёт свежий patches.json
-- через ≤5 мин — функция проверяет в :20.
select cron.alter_job(job_id := (select jobid from cron.job where jobname = 'patch-mail-daily'), schedule := '20 * * * *');
