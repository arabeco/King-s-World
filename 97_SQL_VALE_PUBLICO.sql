-- Official public worlds have no player host. Private worlds keep their owner and invite flow.
begin;
set local lock_timeout = '5s';
alter table vale_pilot.worlds alter column owner drop not null;
alter table vale_pilot.worlds add constraint kw_private_host_required check (owner is not null or mode='public');

insert into vale_pilot.worlds(id,owner,title,seed,geography_version,mode,seats)
values ('de490e62-50af-46af-97e5-bb03ed3bbeac',null,'Vale da Aurora','6a97a8f270a54225ae7d1ec86e0d19dc',2,'public',10);

-- Visitors see only public titles and seat counts. No seeds, account IDs or private worlds.
create function public.kw_public_valleys() returns jsonb
language sql stable security definer set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',w.id,'title',w.title,'seats',w.seats,
    'occupied',(select count(*) from vale_pilot.members m where m.world=w.id and m.departed_at is null),
    'status',coalesce((select case when m.departed_at is null then 'member' else 'left' end
      from vale_pilot.members m where m.world=w.id and m.account=auth.uid()),'open')
  ) order by w.title,w.id),'[]'::jsonb) from vale_pilot.worlds w where w.mode='public';
$$;
revoke all on function public.kw_public_valleys() from public;
grant execute on function public.kw_public_valleys() to anon,authenticated;

-- Only the Edge Function supplies the authenticated actor and generates the initial realm.
create function public.kw_pilot_public(p_actor uuid,p_action text,p jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  w vale_pilot.worlds;
  m vale_pilot.members;
  picked int;
begin
  if p_actor is null or p_action is null or p_action not in ('seat','join') then raise exception 'KW_PILOT_INPUT'; end if;
  select * into w from vale_pilot.worlds where id=(p->>'world')::uuid and mode='public' for update;
  if not found then raise exception 'KW_PILOT_WORLD'; end if;
  select * into m from vale_pilot.members where world=w.id and account=p_actor;
  if m.departed_at is not null then raise exception 'KW_PILOT_DEPARTED'; end if;
  if m.account is not null then return jsonb_build_object('id',w.id); end if;
  select n into picked from unnest(array[0,5,1,6,2,7,3,8,4,9]) with ordinality seq(n,ordinal)
    where seq.ordinal<=w.seats and not exists(select from vale_pilot.members where world=w.id and slot=n)
    order by seq.ordinal limit 1;
  if picked is null then raise exception 'KW_PILOT_FULL'; end if;
  if p_action='seat' then
    return jsonb_build_object('slot',picked,'seed',w.seed,'version',w.geography_version);
  end if;
  if picked is distinct from (p->>'slot')::int then raise exception 'KW_PILOT_RETRY'; end if;
  if coalesce(length(trim(p->>'name')),0) not between 2 and 32 then raise exception 'KW_PILOT_INPUT'; end if;
  insert into vale_pilot.members(world,account,slot,name,checkpoint,cities)
    values(w.id,p_actor,picked,trim(p->>'name'),p->'checkpoint',p->'projection'->'cities');
  perform vale_pilot.project(w.id,picked,p->'projection');
  return jsonb_build_object('id',w.id);
end;
$$;
revoke all on function public.kw_pilot_public(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.kw_pilot_public(uuid,text,jsonb) to service_role;
notify pgrst, 'reload schema';
commit;
