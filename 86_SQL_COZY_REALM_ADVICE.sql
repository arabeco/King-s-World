begin;
-- Requires 71_SQL_COZY_PREMIUM_BENEFITS.sql.
create table if not exists public.kw_cozy_realm_advice (
  user_id uuid not null references public.users(id) on delete cascade,
  world_id uuid references public.worlds(id) on delete set null,
  advice_day date not null,
  request_id uuid not null,
  ordinal integer not null check (ordinal between 1 and 5),
  tips jsonb not null check (jsonb_typeof(tips) = 'array' and jsonb_array_length(tips) = 2
    and jsonb_typeof(tips -> 0) = 'string' and jsonb_typeof(tips -> 1) = 'string'),
  primary key (user_id, advice_day, ordinal),
  unique (user_id, request_id)
);
alter table public.kw_cozy_realm_advice enable row level security;
revoke all on public.kw_cozy_realm_advice from public, anon, authenticated;

create or replace function public.kw_cozy_realm_advice_today(
  p_user_id uuid, p_world_id uuid, p_request_id uuid, p_options jsonb
) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_day date;
  v_premium boolean;
  v_limit integer;
  v_used integer;
  v_topic integer;
  v_sponsor_after uuid;
  v_entries jsonb;
begin
  -- Read the quota and history together, even during requests from other devices or worlds.
  perform 1 from public.users where id = p_user_id for update;
  if not exists (
    select 1 from public.world_players
    where user_id = p_user_id and world_id = p_world_id and not is_ai and status = 'alive'
  ) then
    return null;
  end if;

  v_day := (clock_timestamp() at time zone 'America/Sao_Paulo')::date;
  v_premium := public.kw_premium_active(p_user_id);
  v_limit := case when v_premium then 5 else 3 end;
  select count(*) into v_used from public.kw_cozy_realm_advice
  where user_id = p_user_id and advice_day = v_day;

  if p_request_id is not null and v_used < v_limit and not exists (
    select 1 from public.kw_cozy_realm_advice where user_id = p_user_id and request_id = p_request_id
  ) then
    -- Open with the stock check, then rotate the other topics each day.
    v_topic := case when v_used = 0 then 0
      else (1 + (extract(doy from v_day)::integer + v_used - 1) % 4) * 2 end;
    insert into public.kw_cozy_realm_advice (user_id, world_id, advice_day, request_id, ordinal, tips)
    values (p_user_id, p_world_id, v_day, p_request_id, v_used + 1,
      jsonb_build_array(p_options -> v_topic, p_options -> (v_topic + 1)));
    v_used := v_used + 1;
    if v_used = 1 and not v_premium then
      v_sponsor_after := p_request_id;
    end if;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object('id', request_id, 'tips', tips) order by ordinal desc), '[]'::jsonb)
    into v_entries from public.kw_cozy_realm_advice
    where user_id = p_user_id and world_id = p_world_id and advice_day = v_day;

  return jsonb_build_object(
    'resetsAt', (v_day + 1)::timestamp at time zone 'America/Sao_Paulo',
    'limit', v_limit, 'remaining', greatest(0, v_limit - v_used),
    'entries', v_entries, 'sponsorAfter', v_sponsor_after
  );
end
$$;
revoke all on function public.kw_cozy_realm_advice_today(uuid, uuid, uuid, jsonb)
  from public, anon, authenticated;
grant execute on function public.kw_cozy_realm_advice_today(uuid, uuid, uuid, jsonb) to service_role;
commit;
