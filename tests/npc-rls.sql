begin;
do $$
declare fake uuid:=gen_random_uuid(); r jsonb;
begin
 insert into auth.users(id) values(fake);
 insert into public.ashford_saves(user_id,payload) values (fake,'{"format":1,"endings":[],"journey":{"area":"inn","phase":0,"clock":{"minute":1082},"pos":[17,8],"life":{"book":{"keeper":{"count":1,"items":[{"at":1080,"topic":"river"}]},"chief":{"secret":"forbidden"}}},"social":{"met":{"keeper":{"room":"inn","at":1082}},"done":{"askKeeper":true,"confront":true}}}}'::jsonb);
 perform set_config('request.jwt.claim.sub',fake::text,true);
 set local role authenticated;
 r:=public.ashford_npc_context(1,'keeper');
 if r is null or r->'shared' <> '["askKeeper"]'::jsonb or r::text like '%forbidden%' or r#>>'{past,items,0,topic}' is distinct from 'river'
   or public.ashford_npc_context(1,'chief') is not null or public.ashford_npc_context(2,'keeper') is not null
   or public.ashford_npc_context(1,'hero') is not null then raise exception 'projection mismatch';end if;
 perform set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
 if public.ashford_npc_context(1,'keeper') is not null then raise exception 'account mismatch';end if;
end $$;
select has_function_privilege('anon','public.ashford_npc_context(bigint,text)','execute') anon,has_function_privilege('authenticated','public.ashford_npc_context(bigint,text)','execute') player;
rollback;
