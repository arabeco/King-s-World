begin;
create table vale_pilot.alliances (
  id uuid primary key default gen_random_uuid(), world uuid not null references vale_pilot.worlds(id) on delete cascade,
  name text not null check(length(name) between 2 and 32),
  crest text not null check(crest in ('oak','tower','crown','banner')), unique(world,id)
);
create table vale_pilot.alliance_members (
  world uuid not null, slot integer not null, alliance uuid not null,
  joined_at timestamptz not null default statement_timestamp(), primary key(world,slot),
  foreign key(world,slot) references vale_pilot.members(world,slot) on update cascade on delete cascade,
  foreign key(world,alliance) references vale_pilot.alliances(world,id) on delete cascade
);
create table vale_pilot.alliance_invites (
  world uuid not null, slot integer not null, alliance uuid not null, expires timestamptz not null default now()+interval '7 days',
  primary key(world,slot,alliance),
  foreign key(world,slot) references vale_pilot.members(world,slot) on update cascade on delete cascade,
  foreign key(world,alliance) references vale_pilot.alliances(world,id) on delete cascade
);
create table vale_pilot.projects (
  id uuid primary key default gen_random_uuid(), world uuid not null references vale_pilot.worlds(id) on delete cascade,
  alliance uuid unique references vale_pilot.alliances(id) on delete set null, name text not null default 'Ponte da Aliança',
  food integer not null default 24, materials integer not null default 32, gold integer not null default 12,
  completed timestamptz, unique(world,id)
);
create table vale_pilot.contributions (
  id uuid primary key, world uuid not null, slot integer not null, project uuid not null,
  resource text not null check(resource in ('food','materials','gold')), amount integer not null check(amount>0),
  foreign key(world,project) references vale_pilot.projects(world,id) on delete cascade,
  foreign key(world,slot) references vale_pilot.members(world,slot) on update cascade
);
create index vale_pilot_contributions_by_project on vale_pilot.contributions(project,resource);

alter table vale_pilot.alliances enable row level security;
alter table vale_pilot.alliance_members enable row level security;
alter table vale_pilot.alliance_invites enable row level security;
alter table vale_pilot.projects enable row level security;
alter table vale_pilot.contributions enable row level security;

create function vale_pilot.totals(job uuid) returns jsonb stable language sql set search_path='' as $$
  select jsonb_build_object('food',coalesce(sum(amount) filter(where resource='food'),0),
    'materials',coalesce(sum(amount) filter(where resource='materials'),0),
    'gold',coalesce(sum(amount) filter(where resource='gold'),0))
  from vale_pilot.contributions where project=job;
$$;

create function public.kw_pilot_social(p_actor uuid,p_action text,p jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare m vale_pilot.members;
declare w uuid := (p->>'world')::uuid;
declare group_id uuid;
declare leader integer;
declare target integer;
declare project_entry vale_pilot.projects;
declare prior vale_pilot.contributions;
declare totals jsonb;
declare resource_key text;
declare units integer;
begin
  if p_action not in ('alliance-status','social','contribution-receipt') then
    perform 1 from vale_pilot.worlds where id=w for update;
  end if;
  select * into m from vale_pilot.members where world=w and account=p_actor;
  if not found then raise exception 'KW_PILOT_MEMBERSHIP'; end if;
  if m.departed_at is not null then raise exception 'KW_PILOT_DEPARTED'; end if;
  if p_action='contribution-receipt' then
    return jsonb_build_object('applied',exists(select from vale_pilot.contributions
      where id=(p->>'id')::uuid and world=w and slot=m.slot and project=(p->>'project')::uuid and resource=p->>'resource'
        and amount=(p->>'amount')::int));
  end if;
  select alliance into group_id from vale_pilot.alliance_members where world=w and slot=m.slot;
  select slot into leader from vale_pilot.alliance_members where world=w and alliance=group_id order by joined_at,slot limit 1;
  if p_action='found' then
    if group_id is not null then raise exception 'VALE_ALLIANCE_MEMBER'; end if;
    if coalesce(length(p->>'p_name'),0) not between 2 and 32 or coalesce(p->>'p_crest','') not in ('oak','tower','crown','banner')
      then raise exception 'VALE_ALLIANCE_IDENTITY'; end if;
    insert into vale_pilot.alliances(world,name,crest) values(w,p->>'p_name',p->>'p_crest') returning id into group_id;
    insert into vale_pilot.alliance_members(world,slot,alliance) values(w,m.slot,group_id);
  elsif p_action='invite' then
    if leader is distinct from m.slot then raise exception 'VALE_ALLIANCE_LEADER'; end if;
    target=(p->>'p_id')::int;
    if not exists(select from vale_pilot.members where world=w and slot=target and departed_at is null) or
       exists(select from vale_pilot.alliance_members where world=w and slot=target) then raise exception 'VALE_ALLIANCE_RECIPIENT'; end if;
    if (select count(*) from vale_pilot.alliance_members where world=w and alliance=group_id)>=5 then raise exception 'VALE_ALLIANCE_FULL'; end if;
    insert into vale_pilot.alliance_invites(world,slot,alliance) values(w,target,group_id)
      on conflict(world,slot,alliance) do update set expires=excluded.expires;
  elsif p_action in ('accept','decline') then
    group_id=(p->>'p_id')::uuid;
    if p_action='accept' and exists(select from vale_pilot.alliance_members where world=w and slot=m.slot)
      then raise exception 'VALE_ALLIANCE_MEMBER'; end if;
    delete from vale_pilot.alliance_invites where world=w and slot=m.slot and alliance=group_id and expires>now();
    if not found then raise exception 'VALE_ALLIANCE_INVITE'; end if;
    if p_action='accept' then
      if (select count(*) from vale_pilot.alliance_members where world=w and alliance=group_id)>=5 then raise exception 'VALE_ALLIANCE_FULL'; end if;
      insert into vale_pilot.alliance_members(world,slot,alliance) values(w,m.slot,group_id);
      delete from vale_pilot.alliance_invites where world=w and slot=m.slot;
    end if;
  elsif p_action='leave' then
    delete from vale_pilot.alliance_members where world=w and slot=m.slot;
    delete from vale_pilot.alliances a where a.id=group_id and a.world=w and
      not exists(select from vale_pilot.alliance_members j where j.world=w and j.alliance=a.id);
  elsif p_action='project' then
    if leader is distinct from m.slot then raise exception 'VALE_ALLIANCE_LEADER'; end if;
    insert into vale_pilot.projects(world,alliance) values(w,group_id) on conflict(alliance) do nothing;
  elsif p_action='contribute' then
    select * into project_entry from vale_pilot.projects where world=w and id=(p->>'project')::uuid;
    resource_key=p->>'resource'; units=(p->>'amount')::int;
    if coalesce(resource_key,'') not in ('food','materials','gold') or units is null or units<=0 then raise exception 'KW_PILOT_INPUT'; end if;
    select * into prior from vale_pilot.contributions where id=(p->>'id')::uuid;
    if found then
      if prior.world=w and prior.slot=m.slot and prior.project=project_entry.id and prior.resource=resource_key and prior.amount=units
        then return '{}'::jsonb; end if;
      raise exception 'KW_PILOT_INPUT';
    end if;
    if group_id is null or project_entry.id is null or project_entry.alliance is distinct from group_id then raise exception 'VALE_PROJECT_MEMBERSHIP'; end if;
    if project_entry.completed is not null then raise exception 'VALE_PROJECT_COMPLETE'; end if;
    if m.revision<>(p->>'revision')::bigint then raise exception 'KW_PILOT_RETRY'; end if;
    totals=vale_pilot.totals(project_entry.id);
    if units+(totals->>resource_key)::int>(to_jsonb(project_entry)->>resource_key)::int then raise exception 'VALE_PROJECT_TARGET'; end if;
    insert into vale_pilot.contributions values((p->>'id')::uuid,w,m.slot,project_entry.id,resource_key,units);
    update vale_pilot.members set checkpoint=p->'checkpoint',revision=revision+1 where world=w and slot=m.slot;
    totals=vale_pilot.totals(project_entry.id);
    if (totals->>'food')::int>=project_entry.food and (totals->>'materials')::int>=project_entry.materials
      and (totals->>'gold')::int>=project_entry.gold
      then update vale_pilot.projects set completed=statement_timestamp() where id=project_entry.id; end if;
  elsif p_action not in ('alliance-status','social','contribution-receipt') then raise exception 'KW_PILOT_INPUT';
  end if;

  select alliance into group_id from vale_pilot.alliance_members where world=w and slot=m.slot;
  if p_action in ('social','project','contribute') then
    return jsonb_build_object(
      'project',(select (to_jsonb(j)-'world'-'alliance')||jsonb_build_object('totals',vale_pilot.totals(j.id))
        from vale_pilot.projects j where j.world=w and j.alliance=group_id),
      'achievements',(select coalesce(jsonb_agg(jsonb_build_object('project',j.id,'name',j.name,'completed',j.completed)
        order by j.completed desc),'[]') from vale_pilot.projects j where j.world=w and j.completed is not null and
        exists(select from vale_pilot.contributions c where c.project=j.id and c.slot=m.slot)));
  end if;
  select slot into leader from vale_pilot.alliance_members where world=w and alliance=group_id order by joined_at,slot limit 1;
  return jsonb_build_object(
    'alliance',(select jsonb_build_object('id',a.id,'name',a.name,'crest',a.crest,'leader',leader=m.slot,
      'members',(select jsonb_agg(n.name order by j.joined_at,n.slot) from vale_pilot.alliance_members j
        join vale_pilot.members n on n.world=w and n.slot=j.slot where j.world=w and j.alliance=a.id))
      from vale_pilot.alliances a where a.world=w and a.id=group_id),
    'invites',(select coalesce(jsonb_agg(jsonb_build_object('id',a.id,'name',a.name,'crest',a.crest)),'[]')
      from vale_pilot.alliance_invites i join vale_pilot.alliances a on a.world=i.world and a.id=i.alliance
      where i.world=w and i.slot=m.slot and i.expires>now()));
end;
$$;
revoke all on function public.kw_pilot_social(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.kw_pilot_social(uuid,text,jsonb) to service_role;
revoke all on function vale_pilot.totals(uuid) from public,anon,authenticated;
commit;
