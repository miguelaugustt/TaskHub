-- Enables instant change notifications for all clients sharing an account.
-- Data still syncs through the ordinary RLS-protected table queries; Realtime
-- only tells the other clients when to reload their own user's snapshot.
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
