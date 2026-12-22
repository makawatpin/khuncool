-- Deletes finished live rooms every hour (one hour after closing, or twelve
-- hours after opening). Run after 20261222100000_create_kc_live.sql.
create extension if not exists pg_cron;

select cron.schedule('kc-live-purge', '17 * * * *', 'select public.kc_live_purge()');
