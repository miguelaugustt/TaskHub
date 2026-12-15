-- Diagnóstico de leitura para o SQL Editor administrativo. Sem dados de usuários.
select pg_size_pretty(pg_database_size(current_database())) as tamanho_banco;

select c.relname as tabela,
       pg_size_pretty(pg_total_relation_size(c.oid)) as total_com_indices,
       pg_size_pretty(pg_indexes_size(c.oid)) as indices,
       s.n_live_tup as linhas_estimadas,
       c.relrowsecurity as rls,
       (select count(*) from pg_policies p where p.schemaname='public'
         and p.tablename=c.relname) as politicas,
       exists (select 1 from pg_publication_tables p where p.pubname='supabase_realtime'
         and p.schemaname='public' and p.tablename=c.relname) as realtime
from pg_class c
join pg_namespace n on n.oid=c.relnamespace
left join pg_stat_user_tables s on s.relid=c.oid
where n.nspname='public' and c.relkind='r'
  and c.relname in ('tasks','automations','devices','sync_logs','user_preferences','profiles','taskhub_changes')
order by pg_total_relation_size(c.oid) desc;

select tablename,policyname,roles,cmd,qual,with_check
from pg_policies
where schemaname='public'
  and tablename in ('tasks','automations','devices','sync_logs','user_preferences','profiles','taskhub_changes')
order by tablename,policyname;
