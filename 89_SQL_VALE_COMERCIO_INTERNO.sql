-- Staged for local QA. The service must reconcile both checkpoints before using these functions.
begin;

create table if not exists public.kw_vale_economy (
  owner uuid primary key references auth.users(id) on delete cascade,
  revision bigint not null default 1 check (revision > 0),
  checkpoint jsonb not null check (jsonb_typeof(checkpoint#>'{campaign,stock}') is not distinct from 'object')
);
create table if not exists public.kw_vale_trade_offers (
  id uuid primary key,
  sender uuid not null references auth.users(id) on delete cascade,
  recipient uuid not null references auth.users(id) on delete cascade,
  give_resource text not null check (give_resource in ('food','materials','gold')),
  give_amount numeric(12,3) not null check (give_amount > 0),
  want_resource text not null check (want_resource in ('food','materials','gold')),
  want_amount numeric(12,3) not null check (want_amount > 0),
  expires timestamptz not null default (statement_timestamp()+interval '24 hours'),
  accepted timestamptz,
  check (sender <> recipient and give_resource <> want_resource)
);
alter table public.kw_vale_trade_offers add column if not exists closed text check (closed in ('declined','cancelled'));
alter table public.kw_vale_economy enable row level security;
alter table public.kw_vale_trade_offers enable row level security;
revoke all on public.kw_vale_economy, public.kw_vale_trade_offers from public, anon, authenticated;
grant select, insert, update on public.kw_vale_economy, public.kw_vale_trade_offers to service_role;

-- Only the game service may call this with checkpoints it has projected itself.
-- Both rows and the offer are updated in the same transaction.
create or replace function public.kw_vale_commit_trade(
  p_offer uuid, p_recipient uuid, p_sender_revision bigint, p_recipient_revision bigint,
  p_sender_checkpoint jsonb, p_recipient_checkpoint jsonb, p_sender_cap numeric, p_recipient_cap numeric
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  offer public.kw_vale_trade_offers%rowtype;
  sender_state public.kw_vale_economy%rowtype;
  recipient_state public.kw_vale_economy%rowtype;
  sender_balance jsonb := p_sender_checkpoint#>'{campaign,stock}';
  recipient_balance jsonb := p_recipient_checkpoint#>'{campaign,stock}';
  sender_give numeric;
  sender_gain numeric;
  recipient_give numeric;
  recipient_gain numeric;
begin
  select * into offer from public.kw_vale_trade_offers where id=p_offer for update;
  if offer.id is null or offer.recipient is distinct from p_recipient then raise exception 'VALE_TRADE_NOT_FOUND'; end if;
  if offer.accepted is null then
    if offer.closed is not null then raise exception 'VALE_TRADE_CLOSED'; end if;
    if offer.expires <= statement_timestamp() then raise exception 'VALE_TRADE_EXPIRED'; end if;
    perform owner from public.kw_vale_economy where owner in (offer.sender,offer.recipient) order by owner for update;
    select * into sender_state from public.kw_vale_economy where owner=offer.sender;
    select * into recipient_state from public.kw_vale_economy where owner=offer.recipient;
    if sender_state.owner is null or recipient_state.owner is null then raise exception 'VALE_TRADE_ECONOMY_INACTIVE'; end if;
    if sender_state.revision is distinct from p_sender_revision or recipient_state.revision is distinct from p_recipient_revision then
      raise exception 'VALE_TRADE_RETRY';
    end if;
    if jsonb_typeof(sender_balance) is distinct from 'object' or jsonb_typeof(recipient_balance) is distinct from 'object' or
      jsonb_typeof(sender_balance->offer.give_resource) is distinct from 'number' or
      jsonb_typeof(sender_balance->offer.want_resource) is distinct from 'number' or
      jsonb_typeof(recipient_balance->offer.give_resource) is distinct from 'number' or
      jsonb_typeof(recipient_balance->offer.want_resource) is distinct from 'number' or
      p_sender_cap is null or p_recipient_cap is null then raise exception 'VALE_TRADE_BAD_CHECKPOINT'; end if;
    sender_give := (sender_balance->>offer.give_resource)::numeric - offer.give_amount;
    sender_gain := (sender_balance->>offer.want_resource)::numeric + offer.want_amount;
    recipient_give := (recipient_balance->>offer.want_resource)::numeric - offer.want_amount;
    recipient_gain := (recipient_balance->>offer.give_resource)::numeric + offer.give_amount;
    if sender_give<0 or recipient_give<0 then raise exception 'VALE_TRADE_INSUFFICIENT'; end if;
    if sender_gain>p_sender_cap or recipient_gain>p_recipient_cap then raise exception 'VALE_TRADE_STORAGE'; end if;

    update public.kw_vale_economy set revision=revision+1,checkpoint=jsonb_set(
      jsonb_set(p_sender_checkpoint,array['campaign','stock',offer.give_resource],to_jsonb(sender_give)),
      array['campaign','stock',offer.want_resource],to_jsonb(sender_gain)) where owner=offer.sender;
    update public.kw_vale_economy set revision=revision+1,checkpoint=jsonb_set(
      jsonb_set(p_recipient_checkpoint,array['campaign','stock',offer.want_resource],to_jsonb(recipient_give)),
      array['campaign','stock',offer.give_resource],to_jsonb(recipient_gain)) where owner=offer.recipient;
    update public.kw_vale_trade_offers set accepted=statement_timestamp() where id=offer.id returning accepted into offer.accepted;
  end if;
  return jsonb_build_object('id',offer.id,'sender',offer.sender,'recipient',offer.recipient,
    'giveResource',offer.give_resource,'giveAmount',offer.give_amount,'wantResource',offer.want_resource,
    'wantAmount',offer.want_amount,'accepted',offer.accepted);
end;
$$;
revoke execute on function public.kw_vale_commit_trade(uuid,uuid,bigint,bigint,jsonb,jsonb,numeric,numeric)
  from public, anon, authenticated;
grant execute on function public.kw_vale_commit_trade(uuid,uuid,bigint,bigint,jsonb,jsonb,numeric,numeric) to service_role;

commit;

