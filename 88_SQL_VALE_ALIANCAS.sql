begin;

create table if not exists public.kw_vale_alliances (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 32),
  crest text not null check (crest in ('oak','tower','crown','banner')),
  leader uuid references auth.users(id) on delete set null
);
create table if not exists public.kw_vale_alliance_members (
  alliance_id uuid not null references public.kw_vale_alliances(id) on delete cascade,
  member_id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  joined_at timestamptz not null default clock_timestamp()
);
create table if not exists public.kw_vale_alliance_invites (
  alliance_id uuid not null references public.kw_vale_alliances(id) on delete cascade,
  recipient uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default clock_timestamp(),
  primary key(alliance_id,recipient)
);
alter table public.kw_vale_alliances enable row level security;
alter table public.kw_vale_alliance_members enable row level security;
alter table public.kw_vale_alliance_invites enable row level security;
revoke all on public.kw_vale_alliances, public.kw_vale_alliance_members, public.kw_vale_alliance_invites from public, anon, authenticated;

create or replace function public.kw_vale_remove_empty_alliance()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.kw_vale_alliances a where a.id=old.alliance_id
    and not exists (select 1 from public.kw_vale_alliance_members m where m.alliance_id=a.id);
  return old;
end;
$$;
revoke execute on function public.kw_vale_remove_empty_alliance() from public, anon, authenticated;
drop trigger if exists kw_vale_remove_empty_alliance on public.kw_vale_alliance_members;
create trigger kw_vale_remove_empty_alliance after delete on public.kw_vale_alliance_members
  for each row execute function public.kw_vale_remove_empty_alliance();

create or replace function public.kw_vale_alliance_status()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'alliance', (select jsonb_build_object('id', a.id, 'name', a.name, 'crest', a.crest,
      'leader', coalesce(a.leader,(select earliest.member_id from public.kw_vale_alliance_members earliest
        where earliest.alliance_id=a.id order by earliest.joined_at,earliest.member_id limit 1))=auth.uid(),
      'members', (select jsonb_agg(m.name order by m.joined_at,m.member_id)
        from public.kw_vale_alliance_members m where m.alliance_id=a.id))
      from public.kw_vale_alliance_members own join public.kw_vale_alliances a on a.id=own.alliance_id
      where own.member_id=auth.uid()),
    'invites', (select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'name', a.name, 'crest', a.crest)
      order by i.created_at desc), '[]'::jsonb)
      from public.kw_vale_alliance_invites i join public.kw_vale_alliances a on a.id=i.alliance_id
      where i.recipient=auth.uid() and i.created_at > now()-interval '7 days'
        and exists (select 1 from public.kw_vale_alliance_members m where m.alliance_id=a.id))
  ) where auth.uid() is not null;
$$;

create or replace function public.kw_vale_alliance_act(
  p_action text, p_id uuid default null, p_name text default null, p_crest text default null, p_member text default null
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  account uuid := auth.uid();
  own uuid;
  target uuid;
  captain uuid;
  label text := left(btrim(coalesce(p_member,'')),32);
begin
  if account is null then raise exception 'VALE_SIGN_IN'; end if;
  -- Serializes rare membership changes, including competing acceptances for one seat.
  perform pg_advisory_xact_lock(1718872328);
  select alliance_id into own from public.kw_vale_alliance_members where member_id=account;
  if p_action='found' then
    if own is not null then raise exception 'VALE_ALLIANCE_MEMBER'; end if;
    if length(btrim(coalesce(p_name,''))) not between 2 and 32 or
       coalesce(p_crest,'') not in ('oak','tower','crown','banner') or label='' then
      raise exception 'VALE_ALLIANCE_IDENTITY';
    end if;
    insert into public.kw_vale_alliances(name,crest,leader) values(btrim(p_name),p_crest,account) returning id into target;
    insert into public.kw_vale_alliance_members(alliance_id,member_id,name) values(target,account,label);
    delete from public.kw_vale_alliance_invites where recipient=account;
  elsif p_action='invite' then
    select coalesce(a.leader,(select m.member_id from public.kw_vale_alliance_members m where m.alliance_id=a.id
      order by m.joined_at,m.member_id limit 1)) into captain from public.kw_vale_alliances a where a.id=own;
    if captain is distinct from account then raise exception 'VALE_ALLIANCE_LEADER'; end if;
    select owner_id into target from public.kw_vale_visits where code=p_id;
    if target is null or target=account or exists(select 1 from public.kw_vale_alliance_members where member_id=target) then
      raise exception 'VALE_ALLIANCE_RECIPIENT';
    end if;
    if (select count(*) from public.kw_vale_alliance_members where alliance_id=own)>=5 then raise exception 'VALE_ALLIANCE_FULL'; end if;
    delete from public.kw_vale_alliance_invites where alliance_id=own and created_at <= now()-interval '7 days';
    if (select count(*) from public.kw_vale_alliance_invites where alliance_id=own and recipient<>target)>=10 then
      raise exception 'VALE_ALLIANCE_INVITE_LIMIT';
    end if;
    insert into public.kw_vale_alliance_invites(alliance_id,recipient) values(own,target)
      on conflict(alliance_id,recipient) do update set created_at=now();
  elsif p_action='accept' then
    if own is not null then raise exception 'VALE_ALLIANCE_MEMBER'; end if;
    if label='' then raise exception 'VALE_ALLIANCE_IDENTITY'; end if;
    if not exists(select 1 from public.kw_vale_alliance_invites where alliance_id=p_id and recipient=account and
      created_at>now()-interval '7 days') then raise exception 'VALE_ALLIANCE_INVITE'; end if;
    if not exists(select 1 from public.kw_vale_alliance_members where alliance_id=p_id) then raise exception 'VALE_ALLIANCE_INVITE'; end if;
    if (select count(*) from public.kw_vale_alliance_members where alliance_id=p_id)>=5 then raise exception 'VALE_ALLIANCE_FULL'; end if;
    insert into public.kw_vale_alliance_members(alliance_id,member_id,name) values(p_id,account,label);
    delete from public.kw_vale_alliance_invites where recipient=account;
  elsif p_action='decline' then
    delete from public.kw_vale_alliance_invites where alliance_id=p_id and recipient=account;
  elsif p_action='leave' then
    delete from public.kw_vale_alliance_members where member_id=account;
    if not exists(select 1 from public.kw_vale_alliance_members where alliance_id=own) then
      delete from public.kw_vale_alliances where id=own;
    else
      update public.kw_vale_alliances set leader=(select m.member_id from public.kw_vale_alliance_members m
        where m.alliance_id=own order by m.joined_at,m.member_id limit 1)
        where id=own and (leader=account or leader is null);
    end if;
  else
    raise exception 'VALE_ALLIANCE_ACTION';
  end if;
  return public.kw_vale_alliance_status();
end;
$$;

revoke execute on function public.kw_vale_alliance_status(), public.kw_vale_alliance_act(text,uuid,text,text,text)
  from public, anon, authenticated;
grant execute on function public.kw_vale_alliance_status(), public.kw_vale_alliance_act(text,uuid,text,text,text)
  to authenticated;

commit;

