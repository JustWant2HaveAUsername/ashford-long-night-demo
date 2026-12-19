-- One current journey plus the endings archive per authenticated player.
create table public.ashford_saves (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null check (
    jsonb_typeof(payload) = 'object'
    and payload ?& array['format','journey','endings']
    and payload->'format' = '1'::jsonb
    and jsonb_typeof(payload->'journey') = 'object'
    and jsonb_typeof(payload->'endings') = 'array'
    and octet_length(payload::text) <= 524288
  ),
  revision bigint not null default 1,
  updated_at timestamptz not null default now()
);
alter table public.ashford_saves enable row level security;
revoke all on public.ashford_saves from public, anon, authenticated;
grant select, insert (user_id, payload), update (payload) on public.ashford_saves to authenticated;

create policy read_own_save on public.ashford_saves for select to authenticated
  using ((select auth.uid()) = user_id);
create policy create_own_save on public.ashford_saves for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy update_own_save on public.ashford_saves for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create function public.ashford_stamp_save() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  new.revision := old.revision + 1;
  new.updated_at := now();
  return new;
end;
$$;
revoke execute on function public.ashford_stamp_save() from public, anon, authenticated;
create trigger ashford_stamp_save before update on public.ashford_saves
  for each row execute function public.ashford_stamp_save();
