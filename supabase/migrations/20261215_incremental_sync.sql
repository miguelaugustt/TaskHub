-- Registro de invalidações por conta. Não armazena o conteúdo das tarefas.
begin;
create table if not exists public.taskhub_changes (
  user_id uuid not null references auth.users(id) on delete cascade,
  revision bigint not null,
  collection text not null,
  record_id text not null,
  primary key (user_id, revision)
);
alter table public.taskhub_changes enable row level security;
revoke all on public.taskhub_changes from public, anon, authenticated;
grant select on public.taskhub_changes to authenticated;
drop policy if exists taskhub_read_changes on public.taskhub_changes;
create policy taskhub_read_changes on public.taskhub_changes
  for select to authenticated using ((select auth.uid()) = user_id);

create or replace function public.taskhub_record_change()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  item jsonb;
  owner_id uuid;
  next_revision bigint;
begin
  if tg_op = 'DELETE' then item := to_jsonb(old);
  else item := to_jsonb(new);
  end if;
  owner_id := (item->>'user_id')::uuid;
  -- A exclusão da conta já remove o histórico em cascata.
  if not exists (select 1 from auth.users where id = owner_id) then return null; end if;
  -- Serializa os escritores da mesma conta até o commit. Um sequence global
  -- poderia expor uma revisão maior antes da confirmação de uma menor.
  perform pg_advisory_xact_lock(hashtextextended(owner_id::text, 718));
  select coalesce(max(revision),0) + 1 into next_revision
    from public.taskhub_changes where user_id = owner_id;
  insert into public.taskhub_changes(user_id,revision,collection,record_id)
    values (owner_id,next_revision,tg_table_name,coalesce(item->>'id', owner_id::text));
  -- Clientes que ficaram para trás detectam a lacuna e refazem a leitura paginada.
  if next_revision % 64 = 0 then
    delete from public.taskhub_changes
      where user_id = owner_id and revision <= next_revision - 256;
  end if;
  return null;
end;
$$;
revoke all on function public.taskhub_record_change() from public,anon,authenticated;

do $$
declare t text;
begin
  foreach t in array array['tasks','devices','automations','user_preferences','sync_logs'] loop
    execute format('drop trigger if exists taskhub_invalidate on public.%I',t);
    execute format('create trigger taskhub_invalidate after insert or update or delete on public.%I for each row execute function public.taskhub_record_change()',t);
  end loop;
  if exists (select 1 from pg_publication where pubname='supabase_realtime')
    and not exists (select 1 from pg_publication_tables where pubname='supabase_realtime'
      and schemaname='public' and tablename='taskhub_changes') then
    alter publication supabase_realtime add table public.taskhub_changes;
  end if;
end;
$$;
create index if not exists taskhub_log_recent on public.sync_logs(user_id, "timestamp" desc, id);
create index if not exists taskhub_tasks_page on public.tasks(user_id,id);
create index if not exists taskhub_devices_page on public.devices(user_id,id);
create index if not exists taskhub_automations_page on public.automations(user_id,id);
commit;
