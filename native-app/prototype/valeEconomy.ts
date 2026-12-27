import {orderArmy,type ArmyOrder} from "./army";
import {settleLocals} from "./encounters";
import {applyResidentOrder} from "./residentLife";
import {decideRiver} from "./riverStory";
import { cityBuildingError, isSpecialty, localPrice, specialize } from "./cityType";
import { replyToCouncil } from "./councilDesk";
import { completeUrbanInvestment } from "./urbanInvestment";
import { planUrbanEdit, urbanCells, urbanMaterials, urbanUnlocked, type UrbanMaterial } from "./urbanEditor";
import type { ValleySeed } from "./valleyGeography";
import { approveMandate, buildingCosts, buildingUnlocked, capacities, celebrateAscension, decisionKinds, dedicateLegacy, foundationCostFor, foundationQuote, foundationResidents,
  luxuryCost, luxuryOrder, newCampaign, pavementCost, realmEconomy, resources, roadUnlock, settleCampaign, spend, stageOrder,
  takeCouncilOffer, workCost, type Campaign, type Realm } from "./campaign";
import { cityAt, clearNaturalGrowth, territoryError, withinWall, type City } from "./cities";
import { campaignOpening, campaignPlaces, planFoundation } from "./foundation";
import { chooseInField, crews, exhibitDiscovery, journeys, launchJourney, recruitCrew } from "./expeditions";
import { governorAvailable, governors, mandateBudgets, priorities, updatePolicy, type Policy } from "./governance";
import { bookEntries, chronicleFact, inviteHero, registerAppointment, registerCity, registerWork, reignTitles } from "./reignHistory";
import { gridRoadVisible, readRoads, roadAnchors, roadError, samePoint } from "./territorialRoads";
import { canTurn, cellsOf, hasDevelopment, inMap, isLandscapeDecoration, isRoad, isSurface, placementError, withValleyGeography, name, ornaments, supportsLuxury, type Cell, type Piece } from "./valley";

export type EconomyCheckpoint=Omit<Realm,"places">&{campaign:Campaign;removed?:Piece;mapUndo?:MapUndo;identity?:import("./ReignHud").RealmIdentity;architecture?:import("./architecture").Architecture};
type MapUndo={id:string;pieces:Piece[];roads:EconomyCheckpoint["roads"];refund:Campaign["stock"]};
export type EconomyIntent={type:string;[key:string]:unknown};
export type EconomyMap = {
  places: (checkpoint:EconomyCheckpoint)=>City[];
  inside: (cell:Cell)=>boolean;
  water?: (x:number,y:number,buffer?:number)=>boolean;
  rules?:Realm["mapRules"];
  road?: (checkpoint:EconomyCheckpoint,intent:Record<string,unknown>)=>EconomyCheckpoint|string;
  placement: (piece:Piece,pieces:Piece[],places:City[])=>string;
  found: (checkpoint:EconomyCheckpoint,cell:Cell,label:string)=>EconomyCheckpoint|string;
};
type Outcome={checkpoint:EconomyCheckpoint;error?:string};
const object=(value:unknown):Record<string,unknown>=>value&&typeof value==="object"&&!Array.isArray(value)?value as Record<string,unknown>:{};
const own=<T extends object>(table:T,key:unknown):key is keyof T=>typeof key==="string"&&Object.hasOwn(table,key);
const oneOf=<T>(values:readonly T[],value:unknown):value is T=>values.some(item=>item===value);

export function openEconomy(serverTime:number,valleySeed?:ValleySeed):EconomyCheckpoint {
  return {...campaignOpening(valleySeed),council:{},campaign:newCampaign(serverTime)};
}
function readCell(value:unknown,inside=inMap):Cell|null {
  const command=object(value);
  if(typeof command.x!=="number"||typeof command.y!=="number"||
    !Number.isInteger(command.x)||!Number.isInteger(command.y))return null;
  const cell={x:command.x,y:command.y};
  return inside(cell)?cell:null;
}

export function settleEconomy(checkpoint:EconomyCheckpoint,serverTime:number,map?:EconomyMap,returning=false) {
  const places=map?.places(checkpoint)??campaignPlaces(checkpoint.campaign.foundations);
  return {...checkpoint,campaign:settleCampaign(map&&checkpoint.campaign.turnBased?{...checkpoint.campaign,turnBased:false}:checkpoint.campaign,{...checkpoint,places,mapRules:map?.rules},serverTime,returning)};
}
export function economyCapacity(checkpoint:EconomyCheckpoint,map?:EconomyMap) {
  return capacities(realmEconomy({...checkpoint,mapRules:map?.rules,places:map?.places(checkpoint)??campaignPlaces(checkpoint.campaign.foundations)}));
}

// Use an accepted checkpoint and a trusted clock. Browser data describes an intention.
export function applyEconomyIntent(checkpoint:EconomyCheckpoint,input:unknown,serverTime:number,map?:EconomyMap):Outcome {
  return withValleyGeography(checkpoint.valleySeed,()=>{
    const settled=settleEconomy(checkpoint,serverTime,map);
    const intent=object(input);
    const result=applySettledIntent(settled,intent,map);
    if(result.error)return result;
    const next=result.checkpoint;
    const reversible=["build","move","remove","road","delete-road","urban-edit","road-bridge","neighborhood"].includes(String(intent.type));
    const id=typeof intent.editId==="string"&&/^[a-f0-9-]{36}$/.test(intent.editId)?intent.editId:undefined;
    if(!reversible||!id)return {checkpoint:{...next,mapUndo:undefined}};
    const before=settled.campaign.stock, after=next.campaign.stock;
    return {checkpoint:{...next,mapUndo:{id,pieces:settled.pieces,roads:settled.roads,
      refund:{food:before.food-after.food,materials:before.materials-after.materials,gold:before.gold-after.gold}}}};
  });
}

function applySettledIntent(settled:EconomyCheckpoint,intent:Record<string,unknown>,map?:EconomyMap):Outcome {
  const refuse=(error:string):Outcome=>({checkpoint:settled,error});
  const {campaign,pieces,roads,council}=settled;
  const places=map?.places(settled)??campaignPlaces(campaign.foundations);
  const geometryFor=(piece:Piece,land:Piece[],towns:City[],reposition=false)=>
    (!reposition&&cityBuildingError(cityAt(piece,towns),piece.kind,land))||(map?.placement??territoryError)(piece,land,towns);
  const realm={...settled,places,mapRules:map?.rules};
  const city=places.find(place=>place.id===intent.city);
  const outcome=(next:Campaign|null,error="action_unavailable"):Outcome=>
    next&&next!==campaign?{checkpoint:{...settled,campaign:next}}:refuse(error);
  switch(intent.type) {
    case "undo-map": {
      const undo=settled.mapUndo;
      if(!undo||undo.id!==intent.id)return refuse("invalid_undo");
      const {stock}=campaign;
      const {food,materials,gold}=undo.refund;
      return {checkpoint:{...settled,mapUndo:undefined,removed:undefined,pieces:undo.pieces,roads:undo.roads,
        campaign:{...campaign,stock:{food:stock.food+food,materials:stock.materials+materials,gold:stock.gold+gold}}}};
    }
    case "urban-edit": {
      const mode=intent.mode,operation=intent.operation;
      if((mode!=="street"&&mode!=="surface")||(operation!=="paint"&&operation!=="erase")||
        !own(urbanMaterials,intent.material)||(mode==="surface"&&intent.material==="road")||(mode==="street"&&intent.material==="grass")||
        !Array.isArray(intent.points)||!intent.points.length||intent.points.length>(mode==="surface"?2:64))return refuse("invalid_urban_edit");
      if(operation==="paint"&&!urbanUnlocked(intent.material as UrbanMaterial,campaign.rank))return refuse("locked_pavement");
      const points:Cell[]=[];
      for(const raw of intent.points){
        const point=readCell(raw,map?.inside);
        if(!point)return refuse("invalid_cell");
        points.push(point);
      }
      const plan=planUrbanEdit(mode,operation,intent.material as UrbanMaterial,urbanCells(mode,points),pieces,map?[]:roads,places,map?.inside,map?.placement);
      if(plan.error)return refuse(plan.error);
      const paid=spend(campaign,plan.cost);
      return paid?{checkpoint:{...settled,pieces:plan.pieces,campaign:paid}}:refuse("insufficient_resources");
    }
    case "road-bridge": {
      const raw=object(intent.bridge),cell=readCell(raw,map?.inside);
      const [parsed]=readRoads([intent.road],places);
      if(!cell||(raw.facing!==0&&raw.facing!==1)||!parsed||parsed.id.length>60||roads.length>=64||
        roads.some(road=>road.id===parsed.id)||luxuryOrder.indexOf(campaign.rank)<luxuryOrder.indexOf(roadUnlock[parsed.material]))
        return refuse("invalid_road");
      const bridge:Piece={...cell,kind:"bridge",facing:raw.facing,adaptive:true};
      const reserved=cellsOf(bridge).some(tile=>places.some(place=>withinWall(place.wall,tile.x+.5,tile.y+.5)));
      const first=parsed.points[0],last=parsed.points.at(-1);
      if(!first?.gate||!last?.gate||first.gate===last.gate||reserved||placementError(bridge,pieces))return refuse("invalid_bridge");
      const next=[...pieces,bridge],nextAnchors=roadAnchors(next,places);
      if(roadError(parsed,next,nextAnchors,places))return refuse("invalid_road");
      const cost=pavementCost("earth",parsed.material);
      const pier=buildingCosts.bridge!;
      const paid=spend(campaign,{food:cost.food+pier.food,materials:cost.materials+pier.materials,gold:cost.gold+pier.gold});
      return paid?{checkpoint:{...settled,pieces:next,roads:[...roads,parsed],campaign:paid}}:refuse("insufficient_resources");
    }
    case "title": {
      if(typeof intent.title!=="string"||(intent.title&&!reignTitles(campaign).includes(intent.title)))return refuse("invalid_title");
      return outcome({...campaign,adventure:{...campaign.adventure,title:intent.title||undefined}});
    }
    case "highlight": {
      const id=intent.id;
      if(typeof id!=="string"||!bookEntries(campaign,cityId=>places.find(place=>place.id===cityId)?.name??"Vale").some(entry=>entry.id===id))
        return refuse("invalid_highlight");
      const highlights=campaign.adventure.highlights.includes(id)?campaign.adventure.highlights.filter(key=>key!==id):
        [...campaign.adventure.highlights,id].slice(-3);
      return outcome({...campaign,adventure:{...campaign.adventure,highlights}});
    }
    case "specialize": {
      if(!map||!city||city.id==="capital"||!isSpecialty(intent.specialty))return refuse("invalid_specialty");
      const foundations=specialize(campaign.foundations,city.id,intent.specialty);
      return foundations===campaign.foundations?refuse("invalid_specialty"):outcome({...campaign,foundations});
    }
    case "neighborhood": {
      if(!map||!city||!oneOf(["civic","trade","gardens"] as const,intent.project))return refuse("invalid_city");
      const finished=completeUrbanInvestment(campaign,pieces,city,intent.project,typeof intent.landmark==="string"?intent.landmark:undefined);
      return finished?{checkpoint:{...settled,campaign:finished.state,pieces:finished.pieces}}:refuse("action_unavailable");
    }
    case "ascend": return outcome(celebrateAscension(campaign,realmEconomy(realm),!!map),"ascension_requirements");
    case "council-offer": return outcome(takeCouncilOffer(campaign));
    case "hire": return own(governors,intent.hero)?outcome(inviteHero(campaign,intent.hero)):refuse("invalid_hero");
    case "legacy": return city?outcome(dedicateLegacy(campaign,realmEconomy(realm),city.id)):refuse("invalid_city");
    case "reserve":
      return own(resources,intent.resource)&&typeof intent.amount==="number"&&Number.isInteger(intent.amount)&&intent.amount>=0&&intent.amount<=1000
        ?outcome({...campaign,reserve:{...campaign.reserve,[intent.resource]:intent.amount}}):refuse("invalid_reserve");
    case "resident":return outcome(applyResidentOrder(campaign,realmEconomy(realm),intent));
    case "river-choice":return outcome(decideRiver(campaign,realmEconomy(realm),intent.path,intent.advisor));
    case "council-reply":
      return city?outcome(replyToCouncil(campaign,realm,intent)):refuse("invalid_mandate");
    case "mandate":
      return city&&oneOf(decisionKinds,intent.kind)
        ?outcome(approveMandate(campaign,realm,city.id,intent.kind)):refuse("invalid_mandate");
    case "policy": {
      const {governor,priority,budget}=object(intent.policy);
      if(!city||!own(priorities,priority)||(budget!==undefined&&!oneOf(mandateBudgets,budget))||
        (governor!==null&&(!own(governors,governor)||!governorAvailable(governor,campaign.rank,council,campaign.people)||
          campaign.adventure.order?.hero===governor)))return refuse("invalid_policy");
      const hero=own(governors,governor)?governor:null;
      const policy:Policy={governor:hero,priority,budget:oneOf(mandateBudgets,budget)?budget:undefined};
      const from=hero&&places.find(place=>council[place.id]?.governor===hero);
      const next=hero&&council[city.id]?.governor!==hero
        ?registerAppointment(inviteHero(campaign,hero),city.id,hero,from?from.id:undefined):campaign;
      return {checkpoint:{...settled,campaign:next,council:updatePolicy(council,city.id,policy,places)}};
    }
    case "army": {
      if(!city||!oneOf(["recruit","train","patrol","release","cancel-training","recall"] as const,intent.order)||!Number.isSafeInteger(intent.count))return refuse("invalid_army");
      const stats=realmEconomy(realm).find(item=>item.city.id===city.id);
      if(!stats)return refuse("invalid_city");
      return outcome(orderArmy(campaign,{id:city.id,population:campaign.residents[city.id]?.population??0,
        barracks:stats.barracks,specialty:stats.city.specialty,connected:stats.connected,governor:stats.governor},intent.order as ArmyOrder,intent.count as number),"army_unavailable");
    }
    case "crew": return own(crews,intent.crew)?outcome(recruitCrew(campaign,realm,intent.crew)):refuse("invalid_crew");
    case "launch": {
      const mission=intent.mission??"bridge";
      return city&&own(journeys,mission)&&own(governors,intent.hero)&&own(crews,intent.crew)&&own(journeys[mission].objectives,intent.objective)
        ?outcome(launchJourney(campaign,realm,mission,city.id,intent.hero,intent.crew,intent.objective)):refuse("invalid_expedition");
    }
    case "field":
      return oneOf(["cross","document"] as const,intent.choice)
        ?outcome(chooseInField(campaign,intent.choice)):refuse("invalid_expedition");
    case "exhibit": {
      if(!city)return refuse("invalid_city");
      const mission=intent.mission??"bridge";
      if(!own(journeys,mission))return refuse("invalid_expedition");
      const next=exhibitDiscovery(campaign,realm,mission,city.id), found=next.adventure.discoveries[mission];
      return found&&next!==campaign?outcome(chronicleFact(next,{kind:"exhibit",city:city.id,hero:found.hero,object:found.object})):refuse("action_unavailable");
    }
    case "delete-road": return {checkpoint:{...settled,roads:roads.filter(r=>r.id!==intent.id)}};
    case "road": {
      if(map?.road){
        const result=map.road(settled,intent);
        return typeof result==="string"?refuse(result):{checkpoint:result};
      }
      const [parsed]=readRoads([intent.road],places);
      if(!parsed||parsed.id.length>60)return refuse("invalid_road");
      const road={...parsed,points:parsed.points.map(({x,y,gate,bridge})=>({x,y,gate,bridge}))};
      const before=roads.find(item=>item.id===road.id);
      const anchors=roadAnchors(pieces,places);
      if((!before&&roads.length>=64)||roadError(road,pieces,anchors,places)||
        (road.material!==before?.material&&luxuryOrder.indexOf(campaign.rank)<luxuryOrder.indexOf(roadUnlock[road.material])))
        return refuse("invalid_road");
      const next=before?roads.map(prior=>{
        if(prior.id===before.id)return road;
        if(before.points.length!==road.points.length)return prior;
        return {...prior,points:prior.points.map(point=>{
          const index=before.points.findIndex(old=>samePoint(point,old));
          return index<0?point:road.points[index];
        })};
      }):[...roads,road];
      if(next.some((r,index)=>r.id!==road.id&&roadError(r,pieces,anchors,places)&&!roadError(roads[index],pieces,anchors,places)))
        return refuse("blocked_territorial_road");
      const paid=spend(campaign,pavementCost(before?.material??"earth",road.material));
      return paid?{checkpoint:{...settled,campaign:paid,roads:next}}:refuse("insufficient_resources");
    }
  }
  const cell=readCell(intent,map?.inside);
  if(!cell)return refuse("invalid_cell");
  if(intent.type==="found") {
    const expansion=foundationQuote(campaign,realmEconomy(realm));
    if(!expansion.prepared)return refuse("foundation_unprepared");
    if(!expansion.affordable)return refuse("insufficient_resources");
    const label=typeof intent.name==="string"?intent.name.trim():"";
    if(label.length<2||label.length>32||places.some(city=>city.name.toLowerCase()===label.toLowerCase()))return refuse("city_name");
    if(map) {
      const result=map.found(settled,cell,label);
      if(typeof result==="string")return refuse(result);
      const created=map.places(result).at(-1);
      if(!created||created.id==="capital")return refuse("invalid_city");
      const {specialty,governor}=intent;
      if(specialty!==undefined){
        if(!isSpecialty(specialty))return refuse("invalid_specialty");
        // The shared map registers the foundation before its specialty is known.
        result.campaign=settleLocals({...result.campaign,cast:campaign.cast,
          foundations:specialize(result.campaign.foundations,created.id,specialty)},created.id);
      }
      if(governor!==undefined){
        if(!own(governors,governor)||!governorAvailable(governor,campaign.rank,council,campaign.people)||
          Object.values(council).some(item=>item?.governor===governor)||campaign.adventure.order?.hero===governor)return refuse("invalid_policy");
        result.council=updatePolicy(council,created.id,{governor,priority:"balanced"},map.places(result));
        result.campaign=registerAppointment(inviteHero(result.campaign,governor),created.id,governor);
      }
      return {checkpoint:result};
    }
    const record={...cell,name:label};
    const found=planFoundation(record,places,pieces,roads);
    if("error" in found)return refuse(found.error);
    const paid=spend(campaign,foundationCostFor(places.length));
    if(!paid)return refuse("insufficient_resources");
    const id=found.city.id;
    const next=registerCity({...paid,foundations:[...paid.foundations,record],
      residents:foundationResidents(paid,id)},id,3);
    return {checkpoint:{...settled,pieces:found.pieces,roads:[...roads,found.road],campaign:next}};
  }
  const disconnects=(next:Piece[])=>{
    if(map||!roads.length)return false;
    const anchors=roadAnchors(next,places), original=roadAnchors(pieces,places);
    return roads.some(road=>!roadError(road,pieces,original,places)&&!!roadError(road,next,anchors,places));
  };
  if(intent.type==="build") {
    if(!own(name,intent.kind)||(intent.facing!==0&&intent.facing!==1))return refuse("invalid_intent");
    const kind=intent.kind, price=buildingCosts[kind];
    // Grid dirt paths have no resource cost. Other modes of paving are priced separately.
    if(!buildingUnlocked(kind,campaign.rank)||(!price&&!isRoad(kind)&&!isLandscapeDecoration(kind)))return refuse("locked_building");
    const luxury=supportsLuxury(kind)&&oneOf(luxuryOrder,intent.luxury)&&luxuryOrder.indexOf(intent.luxury)<=luxuryOrder.indexOf(campaign.rank)
      ?intent.luxury:undefined;
    const piece:Piece={...cell,kind,facing:intent.facing,luxury,stage:canTurn(kind)?"rustic":undefined};
    const land=clearNaturalGrowth(piece,pieces,places);
    const geometry=geometryFor(piece,land,places);
    if(geometry)return refuse(geometry);
    const next=[...land,piece], anchors=roadAnchors(next,places);
    if(!map&&isRoad(kind)&&!gridRoadVisible(piece,anchors,places))return refuse("invalid_road");
    if(disconnects(next))return refuse("blocked_territorial_road");
    const extra=luxuryCost(luxury??"rustic");
    const owner=cityAt(piece,places);
    const paid=price?spend(campaign,localPrice({food:price.food,materials:price.materials+extra.materials,gold:price.gold+extra.gold},
      kind,map?owner?.specialty:undefined)):campaign;
    if(!paid)return refuse("insufficient_resources");
    return {checkpoint:{...settled,pieces:next,campaign:owner?registerWork(paid,owner.id,kind,map?council[owner.id]?.governor:undefined):paid}};
  }
  if(intent.type==="undo") {
    const piece=settled.removed;
    if(!piece||piece.x!==cell.x||piece.y!==cell.y||geometryFor(piece,pieces,places)||disconnects([...pieces,piece]))
      return refuse("invalid_piece");
    return {checkpoint:{...settled,pieces:[...pieces,piece],removed:undefined}};
  }
  const prior=pieces.find(piece=>!isSurface(piece)&&piece.x===cell.x&&piece.y===cell.y&&piece.kind===intent.kind);
  if(!prior)return refuse("invalid_piece");
  const others=pieces.filter(piece=>piece!==prior);
  if(intent.type==="remove") {
    if(prior.kind==="citadel"||disconnects(others))return refuse("invalid_piece");
    return {checkpoint:{...settled,pieces:others,removed:prior}};
  }
  let piece:Piece={...prior}, paid:Campaign|null=campaign;
  let moved:Piece[]|undefined;
  if(intent.type==="move") {
    const to=readCell(intent.to,map?.inside);
    if(!to||(intent.facing!==0&&intent.facing!==1)||(!canTurn(prior.kind)&&intent.facing!==prior.facing))
      return refuse("invalid_piece");
    piece={...piece,...to,facing:intent.facing,...(to.x!==prior.x||to.y!==prior.y?{natural:undefined}:{})};
    const land=clearNaturalGrowth(piece,others,places);
    moved=[...land,piece];
    if(geometryFor(piece,land,places,cityAt(prior,places)?.id===cityAt(piece,places)?.id)||disconnects(moved))return refuse("invalid_piece");
  } else if(intent.type==="stage"&&hasDevelopment(prior.kind)&&oneOf(stageOrder,intent.stage)) {
    if(stageOrder.indexOf(intent.stage)!==stageOrder.indexOf(prior.stage??"rustic")+1)return refuse("invalid_stage");
    piece={...piece,stage:intent.stage,appearanceStage:prior.appearanceStage??prior.stage??"developed"};
    paid=spend(campaign,workCost(intent.stage));
  } else if(intent.type==="luxury"&&supportsLuxury(prior.kind)&&oneOf(luxuryOrder,intent.luxury)) {
    const index=luxuryOrder.indexOf(intent.luxury);
    if(index>luxuryOrder.indexOf(campaign.rank)||index<=luxuryOrder.indexOf(prior.luxury??"rustic"))return refuse("invalid_luxury");
    piece={...piece,luxury:intent.luxury}; paid=spend(campaign,luxuryCost(intent.luxury));
  } else if(intent.type==="ornament"&&prior.kind==="hall"&&own(ornaments,intent.ornament)) {
    piece={...piece,ornament:intent.ornament};
  } else return refuse("invalid_intent");
  return paid?{checkpoint:{...settled,pieces:moved??pieces.map(item=>item===prior?piece:item),campaign:paid}}:refuse("insufficient_resources");
}
