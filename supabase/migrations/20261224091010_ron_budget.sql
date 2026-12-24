-- One counter per account plus a shared ceiling. No utterances or API keys.
create table public.ashford_ron_budget (
  bucket text primary key,
  used_on date not null,
  turns integer not null check (turns > 0),
  last_turn timestamptz not null
);
alter table public.ashford_ron_budget enable row level security;
revoke all on public.ashford_ron_budget from public, anon, authenticated;
grant select,insert,update on public.ashford_ron_budget to service_role;

-- Only the authenticated Edge Function can reserve a turn. The global row
-- serializes concurrent reservations, including across Edge isolates.
create function public.ashford_ron_turn(actor uuid)
returns boolean language plpgsql security invoker set search_path='' as $$
declare
  t timestamptz := clock_timestamp();
  today date := (t at time zone 'UTC')::date;
  n integer;
  last_used timestamptz;
begin
  perform pg_advisory_xact_lock(182055,501);
  select turns into n from public.ashford_ron_budget where bucket='all' and used_on=today;
  if n>=200 then return false; end if;
  select turns,last_turn into n,last_used from public.ashford_ron_budget
    where bucket=actor::text and used_on=today;
  if n>=24 or t-last_used<interval '4 seconds' then return false; end if;
  insert into public.ashford_ron_budget as b(bucket,used_on,turns,last_turn)
    values ('all',today,1,t),(actor::text,today,1,t)
    on conflict(bucket) do update set used_on=today,last_turn=t,
      turns=case when b.used_on=today then b.turns+1 else 1 end;
  return true;
end;
$$;
revoke execute on function public.ashford_ron_turn(uuid) from public, anon, authenticated;
grant execute on function public.ashford_ron_turn(uuid) to service_role;

-- Run this read as the player under the existing save RLS. The quota role
-- deliberately has no SELECT grant on the saves table.
create function public.ashford_ron_context(expected bigint)
returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare
  s jsonb;
  r jsonb;
begin
  select payload->'journey' into s from public.ashford_saves
    where user_id=(select auth.uid()) and revision=expected;
  if s is null or (s->>'area') not in ('tavern','cellar','backyard','yard','town')
    then return jsonb_build_object('error','stale'); end if;
  r:=s#>'{travel,ron}';
  return jsonb_build_object(
    'room',s->'area','pos',s->'pos','minute',s#>'{clock,minute}','phase',s->'phase',
    'actor',case when r is not null then jsonb_build_object(
      'room',r->'room','x',r->'x','y',r->'y',
      'busy',r ?| array['job','step','paused','leaving','listening']) end,
    'trust',s#>'{social,ties,ron>hero,trust}','fear',s#>'{social,ties,ron>hero,fear}',
    'debt',s#>'{social,ties,ron>hero,debt}',
    'badge',s#>'{social,done,badge}','cloak',s#>'{social,done,remind}',
    'confided',s#>'{flags,cub}','fled',s#>'{flags,fled}','mentor',s#>'{flags,mentor}',
    'told',s#>'{social,done,tellRon}',
    'moved',coalesce(s#>'{flags,returned}',s#>'{flags,kept}') is not null
  );
end;
$$;
revoke execute on function public.ashford_ron_context(bigint) from public, anon, authenticated;
grant execute on function public.ashford_ron_context(bigint) to authenticated;
