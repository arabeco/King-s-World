-- Staged for local QA. The game service resolves the contributor and projects their checkpoint first.
begin;

create table if not exists public.kw_vale_projects (
  id uuid primary key default gen_random_uuid(),
  alliance uuid references public.kw_vale_alliances(id) on delete set null,
  name text not null check (length(name) between 2 and 64),
  food numeric(12,3) not null check (food>=0),
  materials numeric(12,3) not null check (materials>=0),
  gold numeric(12,3) not null check (gold>=0),
  completed timestamptz,
  check (food+materials+gold>0)
);
create table if not exists public.kw_vale_project_contributions (
  id uuid primary key,
  project uuid not null references public.kw_vale_projects(id),
  contributor uuid references auth.users(id) on delete set null,
  resource text not null check (resource in ('food','materials','gold')),
  amount numeric(12,3) not null check (amount>0)
);
create table if not exists public.kw_vale_project_achievements (
  project uuid not null references public.kw_vale_projects(id),
  owner uuid not null references auth.users(id) on delete cascade,
  name text not null,
  completed timestamptz not null,
  primary key(project,owner)
);
alter table public.kw_vale_projects enable row level security;
alter table public.kw_vale_project_contributions enable row level security;
alter table public.kw_vale_project_achievements enable row level security;
revoke all on public.kw_vale_projects, public.kw_vale_project_contributions, public.kw_vale_project_achievements from public, anon, authenticated;
grant select, insert, update on public.kw_vale_projects to service_role;
grant select on public.kw_vale_project_contributions, public.kw_vale_project_achievements to service_role;

create or replace function public.kw_vale_commit_contribution(
  p_id uuid, p_project uuid, p_actor uuid, p_resource text, p_amount numeric, p_revision bigint, p_checkpoint jsonb
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  job public.kw_vale_projects%rowtype;
  entry public.kw_vale_project_contributions%rowtype;
  estate public.kw_vale_economy%rowtype;
  totals jsonb;
  target numeric;
  remains numeric;
  balance jsonb := p_checkpoint#>'{campaign,stock}';
  cost numeric(12,3);
begin
  if p_id is null or p_actor is null or coalesce(p_resource,'') not in ('food','materials','gold') or
     p_amount is null or p_amount<=0 or p_amount>999999999 or p_amount<>round(p_amount,3) then
    raise exception 'VALE_PROJECT_CONTRIBUTION';
  end if;
  cost := p_amount;
  perform pg_advisory_xact_lock(1718872328);
  select * into job from public.kw_vale_projects where id=p_project for update;
  if job.id is null then raise exception 'VALE_PROJECT_NOT_FOUND'; end if;
  select * into entry from public.kw_vale_project_contributions where id=p_id;
  if entry.id is not null then
    if entry.project=p_project and entry.contributor=p_actor and entry.resource=p_resource and entry.amount=cost then
      return jsonb_build_object('id',entry.id,'project',entry.project,'completed',job.completed);
    end if;
    raise exception 'VALE_PROJECT_DUPLICATE';
  end if;
  if job.completed is not null then raise exception 'VALE_PROJECT_COMPLETE'; end if;
  perform 1 from public.kw_vale_alliance_members where alliance_id=job.alliance and member_id=p_actor for key share;
  if not found then raise exception 'VALE_PROJECT_MEMBERSHIP'; end if;
  select * into estate from public.kw_vale_economy where owner=p_actor for update;
  if estate.owner is null or estate.revision is distinct from p_revision then raise exception 'VALE_PROJECT_RETRY'; end if;
  if jsonb_typeof(balance->p_resource) is distinct from 'number' then raise exception 'VALE_PROJECT_BAD_CHECKPOINT'; end if;
  remains := (balance->>p_resource)::numeric - cost;
  if remains<0 then raise exception 'VALE_PROJECT_INSUFFICIENT'; end if;
  target := case p_resource when 'food' then job.food when 'materials' then job.materials else job.gold end;
  if (select coalesce(sum(amount),0) from public.kw_vale_project_contributions
      where project=job.id and resource=p_resource)+cost>target then raise exception 'VALE_PROJECT_TARGET'; end if;
  insert into public.kw_vale_project_contributions(id,project,contributor,resource,amount)
    values(p_id,p_project,p_actor,p_resource,cost);
  update public.kw_vale_economy set revision=revision+1,
    checkpoint=jsonb_set(p_checkpoint,array['campaign','stock',p_resource],to_jsonb(remains)) where owner=p_actor;
  select coalesce(jsonb_object_agg(resource,amount),'{}'::jsonb) into totals
    from (select resource,sum(amount) as amount from public.kw_vale_project_contributions where project=job.id group by resource) amounts;
  if coalesce((totals->>'food')::numeric,0)>=job.food and coalesce((totals->>'materials')::numeric,0)>=job.materials and
     coalesce((totals->>'gold')::numeric,0)>=job.gold then
    update public.kw_vale_projects set completed=statement_timestamp() where id=job.id returning completed into job.completed;
    insert into public.kw_vale_project_achievements(project,owner,name,completed)
      select distinct job.id,contributor,job.name,job.completed from public.kw_vale_project_contributions
      where project=job.id and contributor is not null;
  end if;
  return jsonb_build_object('id',p_id,'project',p_project,'completed',job.completed);
end;
$$;
revoke execute on function public.kw_vale_commit_contribution(uuid,uuid,uuid,text,numeric,bigint,jsonb)
  from public, anon, authenticated;
grant execute on function public.kw_vale_commit_contribution(uuid,uuid,uuid,text,numeric,bigint,jsonb) to service_role;

commit;

