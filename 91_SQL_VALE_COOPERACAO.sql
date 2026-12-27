begin;
grant select on public.kw_vale_visits, public.kw_vale_alliance_members to service_role;
create table if not exists public.kw_vale_command_receipts (
  owner uuid not null references auth.users(id) on delete cascade,
  batch uuid not null,
  errors jsonb not null,
  primary key(owner,batch)
);
alter table public.kw_vale_command_receipts enable row level security;
revoke all on public.kw_vale_command_receipts from public, anon, authenticated;
grant select on public.kw_vale_command_receipts to service_role;

create or replace function public.kw_vale_commit_batch(
  p_owner uuid,p_batch uuid,p_revision bigint,p_checkpoint jsonb,p_errors jsonb
) returns jsonb language plpgsql security definer set search_path='' as $$
declare prior jsonb;
begin
  perform 1 from public.kw_vale_economy where owner=p_owner for update;
  select errors into prior from public.kw_vale_command_receipts where owner=p_owner and batch=p_batch;
  if found then return prior; end if;
  update public.kw_vale_economy set revision=revision+1,checkpoint=p_checkpoint where owner=p_owner and revision=p_revision;
  if not found then raise exception 'VALE_BATCH_RETRY'; end if;
  insert into public.kw_vale_command_receipts(owner,batch,errors) values(p_owner,p_batch,p_errors);
  return p_errors;
end;
$$;

create or replace function public.kw_vale_close_offer(p_actor uuid,p_offer uuid,p_action text)
returns void language plpgsql security definer set search_path='' as $$
begin
  update public.kw_vale_trade_offers set closed=p_action where id=p_offer and accepted is null and closed is null and
    ((p_action='cancelled' and sender=p_actor) or (p_action='declined' and recipient=p_actor));
  if not found then raise exception 'VALE_TRADE_CLOSED'; end if;
end;
$$;

create unique index if not exists kw_vale_one_project_per_alliance on public.kw_vale_projects(alliance) where alliance is not null;
create or replace function public.kw_vale_start_coop_project(p_actor uuid)
returns void language plpgsql security definer set search_path='' as $$
declare group_id uuid;
begin
  perform pg_advisory_xact_lock(1718872328);
  select a.id into group_id from public.kw_vale_alliances a join public.kw_vale_alliance_members m on m.alliance_id=a.id
    where m.member_id=p_actor and coalesce(a.leader,(select n.member_id from public.kw_vale_alliance_members n
      where n.alliance_id=a.id order by n.joined_at,n.member_id limit 1))=p_actor
    for share of m;
  if not found then raise exception 'VALE_ALLIANCE_LEADER'; end if;
  insert into public.kw_vale_projects(alliance,name,food,materials,gold)
    values(group_id,'Ponte da Aliança',24,32,12) on conflict(alliance) where alliance is not null do nothing;
end;
$$;

revoke execute on function public.kw_vale_commit_batch(uuid,uuid,bigint,jsonb,jsonb),
 public.kw_vale_close_offer(uuid,uuid,text),public.kw_vale_start_coop_project(uuid) from public,anon,authenticated;
grant execute on function public.kw_vale_commit_batch(uuid,uuid,bigint,jsonb,jsonb),
 public.kw_vale_close_offer(uuid,uuid,text),public.kw_vale_start_coop_project(uuid) to service_role;
commit;

