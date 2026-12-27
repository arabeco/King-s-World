-- A 2.5D solo slot cannot change a private Vale, a leaderboard or the legacy save.
create table if not exists public.kw_solo_realms (
  owner uuid primary key references auth.users(id) on delete cascade,
  revision bigint not null check (revision>0),
  layout jsonb not null,
  saved_at timestamptz not null default now()
);
alter table public.kw_solo_realms enable row level security;
revoke all on public.kw_solo_realms from public, anon, authenticated;

create or replace function public.kw_solo_read(p_owner uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or auth.uid() is distinct from p_owner then raise exception 'KW_ACCOUNT_CHANGED'; end if;
  return (select jsonb_build_object('revision',revision,'layout',layout,'savedAt',saved_at)
    from public.kw_solo_realms where owner=p_owner);
end; $$;

create or replace function public.kw_solo_save(p_owner uuid,p_expected bigint,p_layout jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare saved public.kw_solo_realms%rowtype;
begin
  if auth.uid() is null or auth.uid() is distinct from p_owner then raise exception 'KW_ACCOUNT_CHANGED'; end if;
  if p_expected is null or p_expected<0 or p_layout is null or pg_column_size(p_layout)>2000000 or
     jsonb_typeof(p_layout->'pieces') is distinct from 'array' or
     jsonb_typeof(p_layout->'campaign') is distinct from 'object' or
     p_layout#>>'{valleySeed,version}' is distinct from '3' or coalesce(length(p_layout->>'syncStamp'),0)<1
    then raise exception 'KW_INVALID_REALM'; end if;
  if p_expected=0 then
    insert into public.kw_solo_realms(owner,revision,layout) values(p_owner,1,p_layout)
      on conflict(owner) do nothing returning * into saved;
  else
    update public.kw_solo_realms set layout=p_layout,revision=revision+1,saved_at=now()
      where owner=p_owner and revision=p_expected returning * into saved;
  end if;
  if saved.revision is null then raise exception 'KW_REALM_CONFLICT'; end if;
  return jsonb_build_object('revision',saved.revision,'savedAt',saved.saved_at);
end; $$;
revoke all on function public.kw_solo_read(uuid), public.kw_solo_save(uuid,bigint,jsonb) from public,anon;
grant execute on function public.kw_solo_read(uuid), public.kw_solo_save(uuid,bigint,jsonb) to authenticated;
