begin;

-- Personal Normal Cozy worlds stay out of the public directory until opened by the team.
create or replace function public.kw_cozy_create_persistent(
  p_user_id uuid, p_name text, p_mode text, p_password_hash text default null
) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  created jsonb;
  new_world_id uuid;
begin
  created := public.kw_cozy_create_founding(p_user_id, p_name, p_mode, p_password_hash);
  new_world_id := (created->>'id')::uuid;
  update public.worlds set persistent_cozy = true where id = new_world_id;
  if p_mode = 'normal' then
    update public.kw_cozy_lobby_settings set listed = false where world_id = new_world_id;
  end if;
  perform public.kw_cozy_start(new_world_id, p_user_id);
  return created;
end;
$$;

create or replace function public.kw_cozy_open_public_world(p_world_id uuid)
returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  target public.worlds%rowtype;
  settings public.kw_cozy_lobby_settings%rowtype;
begin
  -- Serialize team openings so two operators cannot open worlds for the same demand.
  perform pg_advisory_xact_lock(hashtextextended('kw-cozy-open-public-world', 0));

  select * into target from public.worlds where id = p_world_id for update;
  if not found or not target.persistent_cozy or target.combat_mode <> 'cozy'
    or target.status <> 'running' or target.season_mode <> 'classic' then
    raise exception 'COZY_PUBLIC_WORLD_INELIGIBLE';
  end if;

  select * into settings from public.kw_cozy_lobby_settings
    where world_id = p_world_id for update;
  if not found or settings.password_hash is not null then
    raise exception 'COZY_PUBLIC_WORLD_INELIGIBLE';
  end if;
  if settings.listed then return; end if;
  if (select count(*) from public.world_players p
      where p.world_id = target.id and not p.cozy_released) >= target.player_cap then
    raise exception 'COZY_WORLD_FULL';
  end if;

  if exists (
    select 1 from public.worlds w
    join public.kw_cozy_lobby_settings s on s.world_id = w.id
    where w.persistent_cozy and w.combat_mode = 'cozy' and w.status = 'running'
      and w.season_mode = 'classic' and s.listed and s.password_hash is null
      and (select count(*) from public.world_players p
           where p.world_id = w.id and not p.cozy_released) < w.player_cap
  ) then raise exception 'COZY_PUBLIC_WORLD_HAS_VACANCIES'; end if;

  update public.kw_cozy_lobby_settings set listed = true where world_id = p_world_id;
end;
$$;

revoke all on function public.kw_cozy_create_persistent(uuid,text,text,text) from public, anon, authenticated;
revoke all on function public.kw_cozy_open_public_world(uuid) from public, anon, authenticated;
grant execute on function public.kw_cozy_create_persistent(uuid,text,text,text) to service_role;
grant execute on function public.kw_cozy_open_public_world(uuid) to service_role;
notify pgrst, 'reload schema';
commit;
