begin;

create schema if not exists vale_pilot;
revoke all on schema vale_pilot from public, anon, authenticated;

create table vale_pilot.worlds (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references auth.users(id),
  title text not null check (length(title) between 2 and 48),
  seed text not null,
  geography_version integer not null check (geography_version in (1,2)),
  mode text not null check (mode in ('solo','private','public')),
  seats integer not null check (seats between 1 and 10),
  map_revision bigint not null default 0
);
create table vale_pilot.members (
  world uuid not null references vale_pilot.worlds(id) on delete cascade,
  account uuid not null references auth.users(id),
  slot integer not null check (slot<=9),
  name text not null check (length(name) between 2 and 48),
  checkpoint jsonb not null,
  crest text not null default 'tower',
  cities jsonb not null,
  roads jsonb not null default '[]',
  revision bigint not null default 1,
  departed_at timestamptz,
  primary key (world, account),
  unique (world,slot),
  check ((slot<0)=(departed_at is not null))
);
create table vale_pilot.invites (
  code uuid primary key default gen_random_uuid(),
  world uuid not null references vale_pilot.worlds(id) on delete cascade,
  expires timestamptz not null default now()+interval '2 days',
  recipient uuid references auth.users(id)
);
create table vale_pilot.regions (
  world uuid not null references vale_pilot.worlds(id) on delete cascade,
  region text not null,
  revision bigint not null,
  pieces jsonb not null,
  primary key (world,region)
);
create table vale_pilot.receipts (
  world uuid not null,
  account uuid not null,
  command uuid not null,
  primary key (world,account,command),
  foreign key (world,account) references vale_pilot.members(world,account) on delete cascade
);
create table vale_pilot.offers (
  id uuid primary key,
  world uuid not null references vale_pilot.worlds(id) on delete cascade,
  sender integer not null,
  recipient integer not null,
  type text not null check (type in ('trade','link')),
  terms jsonb not null,
  state text not null default 'pending' check (state in ('pending','accepted','declined','cancelled')),
  created_at timestamptz not null default now(),
  expires timestamptz not null default now()+interval '7 days',
  resolution jsonb,
  check (sender<>recipient),
  foreign key (world,sender) references vale_pilot.members(world,slot) on update cascade,
  foreign key (world,recipient) references vale_pilot.members(world,slot) on update cascade
);
create index vale_pilot_offers_world on vale_pilot.offers(world,type,state,created_at);
alter table vale_pilot.worlds enable row level security;
alter table vale_pilot.members enable row level security;
alter table vale_pilot.invites enable row level security;
alter table vale_pilot.regions enable row level security;
alter table vale_pilot.receipts enable row level security;
alter table vale_pilot.offers enable row level security;

-- Called only inside the world lock. Empty projections remove a former region's pieces.
create function vale_pilot.project(w uuid,s integer,projection jsonb) returns void
language plpgsql set search_path='' as $$
declare entry record;
declare next_rev bigint;
declare contribution jsonb;
begin
  update vale_pilot.worlds set map_revision=map_revision+1 where id=w returning map_revision into next_rev;
  update vale_pilot.members set cities=projection->'cities',roads=coalesce(projection->'roads','[]'),
    name=coalesce(projection->>'name',name),crest=coalesce(projection->>'crest',crest) where world=w and slot=s;
  for entry in
    select k.region,r.pieces from (
      select jsonb_object_keys(projection->'chunks') as region
      union select region from vale_pilot.regions where world=w and pieces ? s::text
    ) k left join vale_pilot.regions r on r.world=w and r.region=k.region
  loop
    contribution=projection->'chunks'->entry.region;
    if entry.pieces->s::text is distinct from contribution then
      insert into vale_pilot.regions(world,region,revision,pieces)
      values(w,entry.region,next_rev,
        case when contribution is null then entry.pieces-s::text
        else coalesce(entry.pieces,'{}'::jsonb)||jsonb_build_object(s::text,contribution) end)
      on conflict(world,region) do update set revision=excluded.revision,pieces=excluded.pieces;
    end if;
  end loop;
end;
$$;

create function public.kw_pilot_read(p_actor uuid,p_action text,p jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare w vale_pilot.worlds;
declare m vale_pilot.members;
declare i vale_pilot.invites;
declare worlds jsonb;
begin
  if p_action='list' then
    select coalesce(jsonb_agg(jsonb_build_object('id',v.id,'title',v.title,'mode',v.mode,'slot',j.slot) order by v.title),'[]') into worlds
    from vale_pilot.members j join vale_pilot.worlds v on v.id=j.world where j.account=p_actor and j.departed_at is null;
    return worlds;
  end if;
  if p_action='invitation' then
    select * into i from vale_pilot.invites where code=(p->>'code')::uuid and expires>now()
      and (recipient is null or recipient=p_actor);
    if not found then raise exception 'KW_PILOT_INVITE'; end if;
    select * into w from vale_pilot.worlds where id=i.world;
    if exists(select from vale_pilot.members where world=w.id and account=p_actor and departed_at is not null)
      then raise exception 'KW_PILOT_DEPARTED'; end if;
    return jsonb_build_object('world',w.id,'seed',w.seed,'version',w.geography_version,
      'slot',coalesce((select slot from vale_pilot.members where world=w.id and account=p_actor),
        (select n from unnest(array[0,5,1,6,2,7,3,8,4,9]) with ordinality seq(n,ordinal)
         where seq.ordinal<=w.seats and not exists(select from vale_pilot.members where world=w.id and slot=n) order by seq.ordinal limit 1)));
  end if;
  select * into w from vale_pilot.worlds where id=(p->>'world')::uuid;
  select * into m from vale_pilot.members where world=w.id and account=p_actor;
  if not found then raise exception 'KW_PILOT_MEMBERSHIP'; end if;
  if m.departed_at is not null then raise exception 'KW_PILOT_DEPARTED'; end if;
  if p_action='receipt' then
    return jsonb_build_object('applied',exists(select from vale_pilot.receipts
      where world=w.id and account=p_actor and command=(p->>'command')::uuid));
  end if;
  return jsonb_build_object(
    'id',w.id,'title',w.title,'seed',w.seed,'version',w.geography_version,'mode',w.mode,'seats',w.seats,
    'host',w.owner=p_actor,'slot',m.slot,'revision',m.revision,'mapRevision',w.map_revision,
    'checkpoint',case when m.revision>coalesce((p->>'privateRevision')::bigint,0) then m.checkpoint else null end,
    'realms',(select coalesce(jsonb_agg(jsonb_build_object('slot',j.slot,'name',j.name,'crest',j.crest,'departed',j.departed_at is not null,'cities',j.cities) order by j.slot),'[]')
      from vale_pilot.members j where j.world=w.id and j.departed_at is null),
    'allies',(select coalesce(jsonb_agg(peer.slot order by peer.slot),'[]') from vale_pilot.alliance_members own
      join vale_pilot.alliance_members peer on peer.world=own.world and peer.alliance=own.alliance and peer.slot<>own.slot
      where own.world=w.id and own.slot=m.slot),
    'regions',(select coalesce(jsonb_object_agg(k.region,jsonb_build_object('revision',coalesce(r.revision,0),'pieces',coalesce(r.pieces,'{}'))),'{}')
      from jsonb_each_text(coalesce(p->'regions','{}')) k(region,known)
      left join vale_pilot.regions r on r.world=w.id and r.region=k.region
      where coalesce(r.revision,0)<>k.known::bigint),
    'offers',(select coalesce(jsonb_agg(to_jsonb(o) - 'world' - 'resolution' order by o.created_at desc),'[]') from
      (select * from vale_pilot.offers where world=w.id and (sender=m.slot or recipient=m.slot)
       order by created_at desc limit 60) o),
    'links',(select coalesce(jsonb_agg(road),'[]') from vale_pilot.members j cross join lateral jsonb_array_elements(j.roads) road where j.world=w.id) || (select coalesce(jsonb_agg(resolution order by created_at),'[]') from vale_pilot.offers
      where world=w.id and type='link' and state='accepted' and resolution is not null),
    'counterparty',case when p ? 'offer' then
      (select jsonb_build_object('offer',to_jsonb(o)-'world'-'resolution','revision',j.revision,'checkpoint',j.checkpoint)
       from vale_pilot.offers o join vale_pilot.members j on j.world=o.world and j.slot=o.sender
       where o.world=w.id and o.id=(p->>'offer')::uuid and o.recipient=m.slot and o.state='pending' and o.expires>now())
      else null end
  );
end;
$$;

create function public.kw_pilot_write(p_actor uuid,p_action text,p jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare w vale_pilot.worlds;
declare m vale_pilot.members;
declare peer vale_pilot.members;
declare invite vale_pilot.invites;
declare o vale_pilot.offers;
declare op uuid;
declare picked integer;
declare archive_slot integer;
begin
  if p_action='create' then
    perform pg_advisory_xact_lock(hashtextextended(p_actor::text,0));
    if (select count(*) from vale_pilot.worlds v join vale_pilot.members j on j.world=v.id and j.account=p_actor where v.owner=p_actor and j.departed_at is null)>=5 then raise exception 'KW_PILOT_WORLD_LIMIT'; end if;
    insert into vale_pilot.worlds(owner,title,seed,geography_version,mode,seats)
    values(p_actor,p->>'title',p->>'seed',coalesce((p->>'version')::int,1),p->>'mode',(p->>'seats')::int) returning * into w;
    insert into vale_pilot.members(world,account,slot,name,checkpoint,cities)
    values(w.id,p_actor,0,p->>'name',p->'checkpoint',p->'projection'->'cities');
    perform vale_pilot.project(w.id,0,p->'projection');
    return jsonb_build_object('id',w.id);
  end if;
  select * into w from vale_pilot.worlds where id=(p->>'world')::uuid for update;
  if not found then raise exception 'KW_PILOT_WORLD'; end if;
  select * into m from vale_pilot.members where world=w.id and account=p_actor;
  if p_action='join' then
    if m.departed_at is not null then raise exception 'KW_PILOT_DEPARTED'; end if;
    if m.account is not null then return jsonb_build_object('id',w.id); end if;
    select * into invite from vale_pilot.invites where code=(p->>'code')::uuid and world=w.id and expires>now() and recipient is null for update;
    if not found or w.mode<>'private' then raise exception 'KW_PILOT_INVITE'; end if;
    select n into picked from unnest(array[0,5,1,6,2,7,3,8,4,9]) with ordinality seq(n,ordinal)
      where seq.ordinal<=w.seats and not exists(select from vale_pilot.members where world=w.id and slot=n) order by seq.ordinal limit 1;
    if picked is null then raise exception 'KW_PILOT_FULL'; end if;
    if picked<>(p->>'slot')::int then raise exception 'KW_PILOT_RETRY'; end if;
    insert into vale_pilot.members(world,account,slot,name,checkpoint,cities)
    values(w.id,p_actor,picked,p->>'name',p->'checkpoint',p->'projection'->'cities');
    update vale_pilot.invites set recipient=p_actor where code=invite.code;
    perform vale_pilot.project(w.id,picked,p->'projection');
    return jsonb_build_object('id',w.id);
  end if;
  if m.account is null then raise exception 'KW_PILOT_MEMBERSHIP'; end if;
  if p_action='leave-world' then
    if coalesce((p->>'confirmed')::boolean,false) is false then raise exception 'KW_PILOT_INPUT'; end if;
    if m.departed_at is null then
      select least(coalesce(min(slot),0),0)-1 into archive_slot from vale_pilot.members where world=w.id;
      perform vale_pilot.project(w.id,m.slot,'{"cities":[],"chunks":{},"roads":[]}'::jsonb);
      update vale_pilot.offers set resolution=null where world=w.id and type='link' and (sender=m.slot or recipient=m.slot);
      update vale_pilot.offers set state='cancelled' where world=w.id and state='pending' and (sender=m.slot or recipient=m.slot);
      delete from vale_pilot.alliance_invites where world=w.id and slot=m.slot;
      delete from vale_pilot.alliance_members where world=w.id and slot=m.slot;
      update vale_pilot.members set slot=archive_slot,departed_at=statement_timestamp() where world=w.id and slot=m.slot;
      if w.owner=p_actor then
        select account into peer.account from vale_pilot.members where world=w.id and departed_at is null order by slot limit 1;
        update vale_pilot.invites set expires=now() where world=w.id and recipient is null;
      end if;
      update vale_pilot.worlds set owner=coalesce(peer.account,owner),map_revision=map_revision+1 where id=w.id;
    end if;
    return jsonb_build_object('left',true);
  end if;
  if m.departed_at is not null then raise exception 'KW_PILOT_DEPARTED'; end if;
  if p_action='invite' then
    if w.owner<>p_actor or w.mode<>'private' then raise exception 'KW_PILOT_INVITE'; end if;
    if (select count(*) from vale_pilot.members where world=w.id and departed_at is null)>=w.seats then raise exception 'KW_PILOT_FULL'; end if;
    update vale_pilot.invites set expires=now() where world=w.id and recipient is null and expires>now();
    insert into vale_pilot.invites(world) values(w.id) returning * into invite;
    return jsonb_build_object('code',invite.code,'expires',invite.expires);
  end if;
  if p_action='command' then
    op=(p->>'id')::uuid;
    if exists(select from vale_pilot.receipts where world=w.id and account=p_actor and command=op) then
      return jsonb_build_object('revision',m.revision,'checkpoint',m.checkpoint);
    end if;
    if m.revision<>(p->>'revision')::bigint or (p ? 'mapRevision' and w.map_revision<>(p->>'mapRevision')::bigint) then raise exception 'KW_PILOT_RETRY'; end if;
    update vale_pilot.members set checkpoint=p->'checkpoint',revision=revision+1
      where world=w.id and account=p_actor returning * into m;
    insert into vale_pilot.receipts values(w.id,p_actor,op);
    if p ? 'projection' then perform vale_pilot.project(w.id,m.slot,p->'projection'); end if;
    return jsonb_build_object('revision',m.revision,'checkpoint',m.checkpoint);
  end if;
  if p_action='propose' then
    if not exists(select from vale_pilot.members where world=w.id and slot=(p->>'to')::int and departed_at is null)
      then raise exception 'KW_PILOT_INPUT'; end if;
    if (select count(*) from vale_pilot.offers where world=w.id and sender=m.slot and state='pending' and expires>now())>=20
      then raise exception 'KW_PILOT_OFFER_LIMIT'; end if;
    insert into vale_pilot.offers(id,world,sender,recipient,type,terms)
    values((p->>'id')::uuid,w.id,m.slot,(p->>'to')::int,p->>'type',p->'terms') on conflict(id) do nothing;
    return '{}'::jsonb;
  end if;
  select * into o from vale_pilot.offers where world=w.id and id=(p->>'id')::uuid for update;
  if not found or (p_action='cancel' and o.sender<>m.slot) or (p_action<>'cancel' and o.recipient<>m.slot) then
    raise exception 'KW_PILOT_OFFER';
  end if;
  if o.state<>'pending' then return jsonb_build_object('state',o.state); end if;
  if o.expires<=now() then raise exception 'KW_PILOT_OFFER_EXPIRED'; end if;
  if p_action='accept' and o.type='trade' then
    select * into peer from vale_pilot.members where world=w.id and slot=o.sender;
    if m.revision<>(p->>'revision')::bigint or peer.revision<>(p->>'peerRevision')::bigint
      then raise exception 'KW_PILOT_RETRY'; end if;
    update vale_pilot.members set checkpoint=p->'checkpoint',revision=revision+1 where world=w.id and slot=m.slot;
    update vale_pilot.members set checkpoint=p->'peerCheckpoint',revision=revision+1 where world=w.id and slot=o.sender;
  elsif p_action='accept' and o.type='link' then
    if w.map_revision<>(p->>'mapRevision')::bigint then raise exception 'KW_PILOT_RETRY'; end if;
    if exists(select from vale_pilot.offers previous where previous.world=w.id and previous.type='link'
      and previous.state='accepted' and ((previous.sender=o.sender and previous.recipient=o.recipient and previous.terms=o.terms)
      or (previous.sender=o.recipient and previous.recipient=o.sender and previous.terms->>'from'=o.terms->>'destination'
        and previous.terms->>'destination'=o.terms->>'from'))) then raise exception 'KW_PILOT_LINK'; end if;
    update vale_pilot.worlds set map_revision=map_revision+1 where id=w.id;
  elsif p_action not in ('decline','cancel') then raise exception 'KW_PILOT_INPUT';
  end if;
  update vale_pilot.offers set state=case p_action when 'accept' then 'accepted' when 'decline' then 'declined' else 'cancelled' end,
    resolution=case when o.type='link' and p_action='accept' then p->'path' else null end where id=o.id returning * into o;
  return jsonb_build_object('state',o.state);
end;
$$;

revoke all on function public.kw_pilot_read(uuid,text,jsonb),public.kw_pilot_write(uuid,text,jsonb)
  from public,anon,authenticated;
grant execute on function public.kw_pilot_read(uuid,text,jsonb),public.kw_pilot_write(uuid,text,jsonb) to service_role;
revoke all on function vale_pilot.project(uuid,integer,jsonb) from public,anon,authenticated;
commit;
