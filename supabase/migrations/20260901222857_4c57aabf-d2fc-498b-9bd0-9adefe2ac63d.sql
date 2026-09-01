CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

SELECT cron.unschedule('confam-renewal-reminders-daily')
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'confam-renewal-reminders-daily');

SELECT cron.schedule(
  'confam-renewal-reminders-daily',
  '0 8 * * *',
  $$
  SELECT net.http_post(
    url := 'https://tyzhxudshozfecgpbift.supabase.co/functions/v1/send-confam-renewal-reminders',
    headers := '{"Content-Type": "application/json"}'::jsonb,
    body := '{}'::jsonb
  );
  $$
);