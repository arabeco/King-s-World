begin;

create table if not exists public.kw_vale_saves (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  revision bigint not null check (revision > 0),
  saved_at timestamptz not null default now(),
  layout jsonb not null
);
create table if not exists public.kw_vale_visits (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  code uuid not null unique default gen_random_uuid(),
  listed boolean not null,
  published_at timestamptz not null default now(),
  snapshot jsonb not null
);
alter table public.kw_vale_saves enable row level security;
alter table public.kw_vale_visits enable row level security;
revoke all on public.kw_vale_saves, public.kw_vale_visits from public, anon, authenticated;

create or replace function public.kw_vale_my_cloud()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'save', (select jsonb_build_object('layout', layout, 'revision', revision, 'savedAt', saved_at)
      from public.kw_vale_saves where owner_id = auth.uid()),
    'publication', (select jsonb_build_object('code', code, 'listed', listed, 'publishedAt', published_at)
      from public.kw_vale_visits where owner_id = auth.uid())
  ) where auth.uid() is not null;
$$;

create or replace function public.kw_vale_save(p_layout jsonb, p_expected bigint)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  account uuid := auth.uid();
  result public.kw_vale_saves%rowtype;
begin
  if account is null then raise exception 'VALE_SIGN_IN'; end if;
  if p_expected is null or p_expected < 0 or p_layout is null or
     pg_column_size(p_layout) > 750000 or
     jsonb_typeof(p_layout) <> 'object' or jsonb_typeof(p_layout->'pieces') is distinct from 'array' or
     jsonb_typeof(p_layout->'campaign') is distinct from 'object' then
    raise exception 'VALE_INVALID_SAVE';
  end if;
  if p_expected = 0 then
    insert into public.kw_vale_saves(owner_id, revision, layout) values(account, 1, p_layout)
    on conflict (owner_id) do nothing returning * into result;
  else
    update public.kw_vale_saves set revision = revision + 1, layout = p_layout, saved_at = now()
    where owner_id = account and revision = p_expected returning * into result;
  end if;
  if result.revision is null then raise exception 'VALE_SAVE_CONFLICT'; end if;
  return jsonb_build_object('revision', result.revision, 'savedAt', result.saved_at);
end;
$$;

create or replace function public.kw_vale_publish(p_snapshot jsonb, p_listed boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  account uuid := auth.uid();
  result public.kw_vale_visits%rowtype;
begin
  if account is null then raise exception 'VALE_SIGN_IN'; end if;
  if p_snapshot is null then
    delete from public.kw_vale_visits where owner_id = account;
    return null;
  end if;
  if p_listed is null or pg_column_size(p_snapshot) > 750000 or
     p_snapshot->'version' is distinct from '1'::jsonb or
     jsonb_typeof(p_snapshot->'pieces') is distinct from 'array' or
     jsonb_typeof(p_snapshot->'cities') is distinct from 'array' or
     jsonb_typeof(p_snapshot->'roads') is distinct from 'array' or
     jsonb_typeof(p_snapshot->'highlights') is distinct from 'array' or
     coalesce(length(trim(p_snapshot#>>'{identity,name}')),0) not between 1 and 32 then
    raise exception 'VALE_INVALID_VISIT';
  end if;
  insert into public.kw_vale_visits as visits(owner_id, listed, snapshot) values(account, p_listed,
    jsonb_build_object('version', 1, 'identity', jsonb_build_object(
      'name', p_snapshot#>>'{identity,name}', 'sovereign', left(p_snapshot#>>'{identity,sovereign}',32),
      'crest', case when p_snapshot#>>'{identity,crest}' in ('oak','tower','crown','banner')
        then p_snapshot#>>'{identity,crest}' else 'tower' end), 'title', left(p_snapshot->>'title',48),
      'highlights', coalesce((select jsonb_agg(left(label #>> '{}',160) order by position)
        from jsonb_array_elements(p_snapshot->'highlights') with ordinality as item(label,position)
        where position <= 3 and jsonb_typeof(label) = 'string'), '[]'::jsonb),
      'cities', p_snapshot->'cities', 'pieces', p_snapshot->'pieces', 'roads', p_snapshot->'roads'))
  on conflict (owner_id) do update set listed = excluded.listed, snapshot = excluded.snapshot,
    published_at = now(), code = case when visits.listed <> excluded.listed then gen_random_uuid() else visits.code end
  returning * into result;
  return jsonb_build_object('code', result.code, 'listed', result.listed, 'publishedAt', result.published_at);
end;
$$;

create or replace function public.kw_vale_directory(p_search text default '')
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'code', result.code, 'identity', result.snapshot->'identity', 'title', result.snapshot->'title',
    'highlights', result.snapshot->'highlights'
  ) order by result.published_at desc), '[]'::jsonb)
  from (select code, snapshot, published_at from public.kw_vale_visits
    where auth.uid() is not null and listed and owner_id <> auth.uid()
      and (strpos(lower(snapshot#>>'{identity,name}'),lower(left(trim(coalesce(p_search,'')),32))) > 0
        or strpos(lower(snapshot#>>'{identity,sovereign}'),lower(left(trim(coalesce(p_search,'')),32))) > 0)
    order by published_at desc limit 30) result;
$$;

create or replace function public.kw_vale_visit(p_code uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select snapshot from public.kw_vale_visits where auth.uid() is not null and code = p_code;
$$;

revoke execute on function public.kw_vale_my_cloud(), public.kw_vale_save(jsonb,bigint),
  public.kw_vale_publish(jsonb,boolean), public.kw_vale_directory(text), public.kw_vale_visit(uuid)
  from public, anon, authenticated;
grant execute on function public.kw_vale_my_cloud(), public.kw_vale_save(jsonb,bigint),
  public.kw_vale_publish(jsonb,boolean), public.kw_vale_directory(text), public.kw_vale_visit(uuid)
  to authenticated;

commit;

