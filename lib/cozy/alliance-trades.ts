import type {CozyAllianceTrade,CozyGiftResource,CozyShared,CozyState} from "./types";
import {canReceiveAllianceGift} from "./alliance-gifts";

export const ALLIANCE_TRADE_WINDOW = 24 * 60 * 60 * 1000;
export const requestedTradeResource = (offer:CozyGiftResource):CozyGiftResource =>
  offer==="materials" ? "supplies" : "materials";

export function visibleAllianceTrades(shared:CozyShared, playerId:string) {
  return shared.allianceTrades?.filter(trade=>trade.senderId===playerId||trade.recipientId===playerId) ?? [];
}

export function pruneAllianceTrades(shared:CozyShared, states:readonly CozyState[], now:number) {
  if(!shared.allianceTrades?.length)return;
  const active=new Map(states.filter(canReceiveAllianceGift).map(state=>[state.playerId,state.allianceId]));
  shared.allianceTrades=shared.allianceTrades.filter((trade:CozyAllianceTrade)=>trade.expiresAt>now&&
    active.get(trade.senderId)===trade.allianceId&&active.get(trade.recipientId)===trade.allianceId&&
    shared.alliances.some(group=>group.id===trade.allianceId&&
      group.members.includes(trade.senderId)&&group.members.includes(trade.recipientId)));
}
