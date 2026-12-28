create extension if not exists pg_cron;
select cron.schedule('limpiar-partidas', '*/15 * * * *', 'select public.limpiar_partidas()');
select cron.schedule('limpiar-historial-cron', '17 4 * * *', $$delete from cron.job_run_details where end_time < now() - interval '3 days'$$);
