-- Only project the current speaker from the caller's own revision. No transcript,
-- quest inventory, other characters' memories or untrusted prose leaves the row.
create function public.ashford_npc_context(expected bigint, person text)
returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare
  s jsonb;
  a jsonb;
  m jsonb;
  r jsonb;
  f jsonb;
begin
  if person is null or person not in ('ron','mayor','guard','veteran','hunter','keeper','witness','barkeep','patron',
    'villager','refugee','gardener','dyer','potter','scribe','cobbler','ferryman','carver','chief','stranger',
    'burglar','tracker','sentry','clerk','medic') then return null; end if;
  select payload->'journey' into s from public.ashford_saves
    where user_id=(select auth.uid()) and revision=expected;
  m:=s#>array['social','met',person];
  if s is null or m is null or m->>'room' is distinct from s->>'area' or m->'at' is distinct from s#>'{clock,minute}'
    then return null; end if;
  a:=s#>array['travel',person];
  r:=s#>array['social','ties',person||'>hero'];
  f:=s->'flags';
  return jsonb_build_object(
    'room',s->'area','pos',s->'pos','minute',s#>'{clock,minute}','phase',s->'phase',
    'actor',case when a is not null then jsonb_build_object(
      'room',a->'room','x',a->'x','y',a->'y','busy',a ?| array['job','step','paused','leaving','listening'],
      'priority',a#>'{job,priority}','kind',a#>'{job,kind}',
      'locked',a ?| array['paused','leaving','listening'] or a#>'{step,exit}' is not null) end,
    'trust',r->'trust','fear',r->'fear','debt',r->'debt',
    'past',s#>array['life','book',person],
    'shared',(select coalesce(jsonb_agg(k),'[]') from unnest(case person
      when 'mayor' then array['missing','confront','deal','protection','ask']
      when 'guard' then array['patrol','raid'] when 'keeper' then array['askKeeper']
      when 'witness' then array['witness'] when 'dyer' then array['family']
      when 'gardener' then array['weave'] when 'barkeep' then array['tavernHours']
      when 'villager' then array['harvest','thanks'] when 'refugee' then array['evacuate']
      when 'ferryman' then array['cargo'] when 'clerk' then array['customs','bypass']
      when 'veteran' then array['guard'] else array[]::text[] end) k
      where s#>array['social','done',k]='true'::jsonb),
    'deposed',f->'deposed','raid',f->'raid','rescued',f->'evacuated',
    'badge',s#>'{social,done,badge}','cloak',s#>'{social,done,remind}',
    'confided',f->'cub','fled',f->'fled','mentor',f->'mentor','told',s#>'{social,done,tellRon}',
    'moved',coalesce(f->'returned',f->'kept') is not null
  );
end;
$$;
revoke execute on function public.ashford_npc_context(bigint,text) from public, anon, authenticated;
grant execute on function public.ashford_npc_context(bigint,text) to authenticated;
