begin;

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
      'valleySeed', case when p_snapshot#>'{valleySeed,version}' in ('1'::jsonb,'2'::jsonb)
        and jsonb_typeof(p_snapshot#>'{valleySeed,seed}') = 'string'
        and p_snapshot#>>'{valleySeed,seed}' ~ '^[a-z0-9-]{1,24}$'
        then jsonb_build_object('version', p_snapshot#>'{valleySeed,version}', 'seed', p_snapshot#>>'{valleySeed,seed}') else null end,
      'cities', p_snapshot->'cities', 'pieces', p_snapshot->'pieces', 'roads', p_snapshot->'roads'))
  on conflict (owner_id) do update set listed = excluded.listed, snapshot = excluded.snapshot,
    published_at = now(), code = case when visits.listed <> excluded.listed then gen_random_uuid() else visits.code end
  returning * into result;
  return jsonb_build_object('code', result.code, 'listed', result.listed, 'publishedAt', result.published_at);
end;
$$;

create or replace function public.kw_vale_geography_version()
returns integer language sql immutable set search_path = '' as 'select 2';
revoke all on function public.kw_vale_geography_version() from public, anon;
grant execute on function public.kw_vale_geography_version() to authenticated;

commit;
