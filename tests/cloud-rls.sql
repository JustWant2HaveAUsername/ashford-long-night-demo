begin;
do $$
declare
 a uuid:=gen_random_uuid();
 b uuid:=gen_random_uuid();
 doc jsonb:='{"format":1,"journey":{},"endings":[]}';
 cnt integer;
begin
 insert into auth.users(id) values (a),(b);
 execute 'set local role authenticated';
 perform set_config('request.jwt.claim.sub',a::text,true);
 insert into public.ashford_saves(user_id,payload) values (a,doc);
 update public.ashford_saves set payload=doc where revision=1;
 if (select revision from public.ashford_saves where user_id=a) is distinct from 2 then raise exception 'version error'; end if;
 update public.ashford_saves set payload=doc where revision=1;
 if found then raise exception 'stale write'; end if;
 perform set_config('request.jwt.claim.sub',b::text,true);
 if exists(select 1 from public.ashford_saves where user_id=a) then raise exception 'read violated'; end if;
 update public.ashford_saves set payload=doc where user_id=a;
 if found then raise exception 'update violated'; end if;
 begin
   insert into public.ashford_saves(user_id,payload) values(a,doc);
   raise exception 'insert violated';
 exception when insufficient_privilege then null;
 end;
 insert into public.ashford_saves(user_id,payload) values(b,doc);
 select count(*) into cnt from public.ashford_saves;
 if cnt<>1 then raise exception 'unexpected row count'; end if;
 execute 'set local role anon';
 begin
   perform 1 from public.ashford_saves;
   raise exception 'anonymous read violated';
 exception when insufficient_privilege then null;
 end;
end $$;
select 'owner, revision, cross-user read/write and anonymous isolation passed' as check_result;
rollback;
