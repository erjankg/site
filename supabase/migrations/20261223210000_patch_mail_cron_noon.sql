-- Рассылка о патчах — в 12:00 UTC (18:00 Бишкек): робот данных (update-data, по расписанию 03:23 UTC)
-- на деле заканчивает около 10:30 UTC — в 06:00 новый патч ещё не в patches.json и письмо опоздало бы на сутки.
select cron.alter_job(job_id := (select jobid from cron.job where jobname = 'patch-mail-daily'), schedule := '0 12 * * *');
