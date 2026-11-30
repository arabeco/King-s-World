begin;

-- Existing worlds keep their city levels and queued work.
alter table public.worlds add column if not exists city_buildings boolean not null default false;
alter table public.worlds alter column city_buildings set default true;

create or replace function public.kw_cozy_city_buildings_guard() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.city_buildings is distinct from new.city_buildings then
    raise exception 'COZY_CITY_BUILDINGS_LOCKED';
  end if;
  return new;
end;
$$;

drop trigger if exists kw_cozy_city_buildings_guard on public.worlds;
create trigger kw_cozy_city_buildings_guard before update of city_buildings on public.worlds
  for each row execute function public.kw_cozy_city_buildings_guard();

commit;
