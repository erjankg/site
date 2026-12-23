-- Ежедневный запуск рассылки о патчах (Эржан 2026-12-23: «ок»). 06:00 UTC = 12:00 Бишкек:
-- данные сайта обновляются в 03:23 UTC, к этому времени новый патч уже в patches.json.
-- Пароль функции — в Vault под именем patch_mail_cron (кладётся вне миграций, в репозитории его нет).
create extension if not exists pg_net with schema extensions;

select cron.schedule(
  'patch-mail-daily',
  '0 6 * * *',
  $$
  select net.http_post(
    url := 'https://aovitfjtxomazvgtomqn.supabase.co/functions/v1/patch-mail',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'patch_mail_cron')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 30000
  );
  $$
);
