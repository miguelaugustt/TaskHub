-- ============================================================
-- TaskHub · Schema do Supabase (PostgreSQL)
-- Execute este arquivo no SQL Editor do seu projeto Supabase.
-- Inclui todas as tabelas do app, Row Level Security (RLS),
-- trigger de criação de perfil e a RPC de exclusão de conta.
-- ============================================================

create extension if not exists "pgcrypto";

-- ------------------------------------------------------------
-- 1. PERFIL DO USUÁRIO
-- ------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  email text not null default '',
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- ------------------------------------------------------------
-- 2. TAREFAS
-- ------------------------------------------------------------
create table if not exists public.tasks (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  description text,
  due_date date,
  due_time text,
  priority text not null default 'media'
    check (priority in ('baixa', 'media', 'alta', 'urgente')),
  category text not null default 'Outros',
  status text not null default 'pendente'
    check (status in ('pendente', 'em_andamento', 'concluida', 'cancelada', 'atrasada')),
  notes text,
  reminder timestamptz,
  recurrence jsonb,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists tasks_user_id_idx on public.tasks (user_id);
create index if not exists tasks_due_date_idx on public.tasks (user_id, due_date);

alter table public.tasks enable row level security;

drop policy if exists "tasks_select_own" on public.tasks;
create policy "tasks_select_own" on public.tasks
  for select using (auth.uid() = user_id);

drop policy if exists "tasks_insert_own" on public.tasks;
create policy "tasks_insert_own" on public.tasks
  for insert with check (auth.uid() = user_id);

drop policy if exists "tasks_update_own" on public.tasks;
create policy "tasks_update_own" on public.tasks
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "tasks_delete_own" on public.tasks;
create policy "tasks_delete_own" on public.tasks
  for delete using (auth.uid() = user_id);

-- ------------------------------------------------------------
-- 3. AUTOMAÇÕES
-- ------------------------------------------------------------
create table if not exists public.automations (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  description text,
  file_path text not null,
  enabled boolean not null default true,
  last_run timestamptz,
  next_run timestamptz,
  schedule jsonb,
  permissions text[] not null default '{execute}',
  status text not null default 'active'
    check (status in ('active', 'disabled', 'error', 'scheduled')),
  created_at timestamptz not null default now()
);

create index if not exists automations_user_id_idx on public.automations (user_id);

alter table public.automations enable row level security;

drop policy if exists "automations_select_own" on public.automations;
create policy "automations_select_own" on public.automations
  for select using (auth.uid() = user_id);

drop policy if exists "automations_insert_own" on public.automations;
create policy "automations_insert_own" on public.automations
  for insert with check (auth.uid() = user_id);

drop policy if exists "automations_update_own" on public.automations;
create policy "automations_update_own" on public.automations
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "automations_delete_own" on public.automations;
create policy "automations_delete_own" on public.automations
  for delete using (auth.uid() = user_id);

-- ------------------------------------------------------------
-- 4. DISPOSITIVOS
-- ------------------------------------------------------------
create table if not exists public.devices (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  type text not null default 'secondary'
    check (type in ('master', 'secondary')),
  connected boolean not null default false,
  last_connected timestamptz,
  agent_version text,
  os text not null default 'windows'
    check (os in ('windows', 'android', 'ios', 'linux', 'macos')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists devices_user_id_idx on public.devices (user_id);

alter table public.devices enable row level security;

drop policy if exists "devices_select_own" on public.devices;
create policy "devices_select_own" on public.devices
  for select using (auth.uid() = user_id);

drop policy if exists "devices_insert_own" on public.devices;
create policy "devices_insert_own" on public.devices
  for insert with check (auth.uid() = user_id);

drop policy if exists "devices_update_own" on public.devices;
create policy "devices_update_own" on public.devices
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "devices_delete_own" on public.devices;
create policy "devices_delete_own" on public.devices
  for delete using (auth.uid() = user_id);

-- ------------------------------------------------------------
-- 5. PREFERÊNCIAS
-- ------------------------------------------------------------
create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  language text not null default 'pt-BR',
  timezone text not null default 'America/Sao_Paulo',
  date_format text not null default 'dd/MM/yyyy',
  time_format text not null default '24h',
  notifications boolean not null default true,
  auto_sync boolean not null default true,
  sync_interval_minutes integer not null default 1,
  two_factor_enabled boolean not null default false,
  last_sync_at timestamptz
);

alter table public.user_preferences enable row level security;

drop policy if exists "preferences_select_own" on public.user_preferences;
create policy "preferences_select_own" on public.user_preferences
  for select using (auth.uid() = user_id);

drop policy if exists "preferences_insert_own" on public.user_preferences;
create policy "preferences_insert_own" on public.user_preferences
  for insert with check (auth.uid() = user_id);

drop policy if exists "preferences_update_own" on public.user_preferences;
create policy "preferences_update_own" on public.user_preferences
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "preferences_delete_own" on public.user_preferences;
create policy "preferences_delete_own" on public.user_preferences
  for delete using (auth.uid() = user_id);

-- ------------------------------------------------------------
-- 6. HISTÓRICO DE SINCRONIZAÇÃO
-- ------------------------------------------------------------
create table if not exists public.sync_logs (
  id text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  "timestamp" timestamptz not null default now(),
  status text not null default 'success'
    check (status in ('success', 'warning')),
  summary text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists sync_logs_user_id_idx on public.sync_logs (user_id);

alter table public.sync_logs enable row level security;

drop policy if exists "sync_logs_select_own" on public.sync_logs;
create policy "sync_logs_select_own" on public.sync_logs
  for select using (auth.uid() = user_id);

drop policy if exists "sync_logs_insert_own" on public.sync_logs;
create policy "sync_logs_insert_own" on public.sync_logs
  for insert with check (auth.uid() = user_id);

drop policy if exists "sync_logs_update_own" on public.sync_logs;
create policy "sync_logs_update_own" on public.sync_logs
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "sync_logs_delete_own" on public.sync_logs;
create policy "sync_logs_delete_own" on public.sync_logs
  for delete using (auth.uid() = user_id);

-- ------------------------------------------------------------
-- 7. CRIAÇÃO AUTOMÁTICA DE PERFIL E PREFERÊNCIAS
-- ------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', ''),
    coalesce(new.email, '')
  )
  on conflict (id) do nothing;

  insert into public.user_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ------------------------------------------------------------
-- 8. RPC PARA EXCLUIR A PRÓPRIA CONTA
-- ------------------------------------------------------------
create or replace function public.delete_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Não autenticado';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_account() from public;
revoke all on function public.delete_account() from anon;
grant execute on function public.delete_account() to authenticated;

-- Mudanças na linha de preferências sinalizam que um snapshot incremental foi
-- persistido; os outros clientes então baixam as coleções atualizadas.
do $$
begin
  if exists (
    select 1 from pg_publication where pubname = 'supabase_realtime'
  ) and not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'user_preferences'
  ) then
    execute 'alter publication supabase_realtime add table public.user_preferences';
  end if;
end;
$$;
