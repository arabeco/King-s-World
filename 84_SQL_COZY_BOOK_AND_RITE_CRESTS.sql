begin;

insert into public.kw_collection_catalog(product_id,kind,gem_price,starter,on_sale) values
  ('crest-book-harvest','crest',0,false,false),
  ('crest-rite-warrior','crest',0,false,false),
  ('crest-rite-prosperous','crest',0,false,false),
  ('crest-rite-beloved','crest',0,false,false)
on conflict (product_id) do nothing;

create or replace function public.kw_cozy_reward_crests(p_state jsonb)
returns table(product_id text)
language sql immutable set search_path = '' as $$
  select award.id
  from (values
    ('crest-book-harvest',p_state#>'{kingdomBook,chaptersClaimed,growth}'='true'::jsonb),
    ('crest-rite-warrior',p_state->>'portalPath'='warrior' and pg_catalog.jsonb_typeof(p_state->'portalCrossedAt')='number'),
    ('crest-rite-prosperous',p_state->>'portalPath'='prosperous' and pg_catalog.jsonb_typeof(p_state->'portalCrossedAt')='number'),
    ('crest-rite-beloved',p_state->>'portalPath'='beloved' and pg_catalog.jsonb_typeof(p_state->'portalCrossedAt')='number')
  ) award(id,earned)
  where award.earned;
$$;

create or replace function public.kw_cozy_grant_reward_crests() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op='UPDATE' and
    old.state_json#>'{kingdomBook,chaptersClaimed,growth}' is not distinct from new.state_json#>'{kingdomBook,chaptersClaimed,growth}' and
    old.state_json->>'portalPath' is not distinct from new.state_json->>'portalPath' and
    old.state_json->'portalCrossedAt' is not distinct from new.state_json->'portalCrossedAt'
  then return new; end if;

  insert into public.kw_player_inventory(user_id,product_id,source)
  select new.user_id, award.product_id, 'kingdom-reward:' || new.world_id
  from public.kw_cozy_reward_crests(new.state_json) award
  where exists (
    select 1 from public.worlds w where w.id=new.world_id and w.city_buildings
  )
  on conflict (user_id,product_id) do nothing;
  return new;
end;
$$;

drop trigger if exists kw_cozy_grant_reward_crests on public.kw_cozy_player_states;
create trigger kw_cozy_grant_reward_crests after insert or update of state_json
on public.kw_cozy_player_states for each row execute function public.kw_cozy_grant_reward_crests();

insert into public.kw_player_inventory(user_id,product_id,source)
select s.user_id, award.product_id, 'kingdom-reward:' || s.world_id
from public.kw_cozy_player_states s
join public.worlds w on w.id=s.world_id and w.city_buildings
cross join lateral public.kw_cozy_reward_crests(s.state_json) award
on conflict (user_id,product_id) do nothing;

revoke all on function public.kw_cozy_reward_crests(jsonb) from public,anon,authenticated,service_role;
revoke all on function public.kw_cozy_grant_reward_crests() from public,anon,authenticated,service_role;
commit;
