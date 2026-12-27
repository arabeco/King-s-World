import { sampleRoad, type RoadPoint, type TerritoryRoad } from "./territorialRoads";
import { newCampaign, spend, realmEconomy, foundationQuote, foundationCostFor, foundationResidents, pavementCost, luxuryOrder, roadUnlock } from "./campaign";
import { buildingRule } from "./buildingCatalog";
import { contains, type City } from "./cities";
import { registerCity } from "./reignHistory";
import { applyEconomyIntent, type EconomyCheckpoint, type EconomyMap } from "./valeEconomy";
import { cellsOf, footprint, isBridgeKind, isRoad, isSurface, key, type Cell, type Luxury, type Piece } from "./valley";
import { insideSharedValley, sharedCity, sharedCityFor, sharedRegion, type SharedGeography } from "./sharedValleyGeography";

const initialPieces: Pick<Piece,"kind"|"x"|"y">[]=[
  {kind:"citadel",x:-3,y:-5},{kind:"hall",x:3,y:-3},{kind:"house",x:-4,y:1},
  {kind:"house",x:-2,y:2},{kind:"house",x:2,y:0},{kind:"crop",x:-2,y:4},
  {kind:"crop",x:2,y:4},{kind:"forge",x:5,y:3},{kind:"market",x:2,y:2},
];
export function openSharedReign(geo:SharedGeography,slot:number,now:number):EconomyCheckpoint {
  const [home]=geo.seatsFor(slot,[],1);
  if(!home)throw Error("KW_PILOT_GEOGRAPHY");
  return {pieces:initialPieces.map(piece=>({...piece,x:home.x+piece.x,y:home.y+piece.y,facing:0,
    ...(piece.kind==="citadel"?{stage:"rustic",luxury:"rustic"}:{})})),roads:[],council:{},campaign:newCampaign(now,slot)};
}
export function sharedEconomyMap(geo:SharedGeography,slot:number):EconomyMap {
  const [home]=geo.seatsFor(slot,[],1);
  if(!home)throw Error("KW_PILOT_GEOGRAPHY");
  const places:EconomyMap["places"]=checkpoint=>[sharedCity(home.x,home.y,"Capital",true),
    ...checkpoint.campaign.foundations.map(({x,y,name,specialty})=>({...sharedCity(x,y,name),...(specialty?{specialty}:{})}))];
  function siteError(piece:Piece,pieces:Piece[]){
    const lots=cellsOf(piece);
      const site=buildingRule(piece.kind)?.site;
      if(site==="river"&&!lots.some(cell=>geo.wet(cell.x+.5,cell.y+.5,7)))return "O porto precisa ficar próximo à água.";
      if(site==="forest"||site==="rock") {
        const habitats=site==="forest"?["tree","conifers"]:["rock","outcrop"];
        const meets=pieces.some(prior=>habitats.includes(prior.kind)&&lots.some(cell=>Math.hypot(prior.x-cell.x,prior.y-cell.y)<=5));
        if(!meets&&site==="rock")return "A pedreira precisa de rochas num raio de 5 lotes.";
        if(!meets&&!lots.some(({x,y})=>geo.growth(x,y)>.49))return "A serraria precisa de um local arborizado.";
      }
      return "";
  }
  return {
    places,inside:insideSharedValley,water:geo.wet,
    rules:{roadValid:()=>true,siteError},
    road(checkpoint,intent) {
      const raw=intent.road as {id?:unknown;points?:unknown;material?:unknown}|undefined;
      const id=raw?.id??intent.city;
      const material=raw?.material??intent.material;
      const road=checkpoint.roads.find(route=>route.id===id);
      if(typeof id!=="string"||!/^[a-z0-9-]{1,60}$/.test(id)||
        (material!=="earth"&&material!=="gravel"&&material!=="stone"&&material!=="imperial")||
        (road?.material!==material&&luxuryOrder.indexOf(checkpoint.campaign.rank)<luxuryOrder.indexOf(roadUnlock[material])))
        return "Via indisponível.";
      let points=road?.points;
      if(raw&&Array.isArray(raw.points)){
        const controls=raw.points as unknown[];
        if(controls.length<2||controls.length>32)return "Use de dois a 32 pontos.";
        const known=places(checkpoint);
        const a=(controls[0] as RoadPoint|null)?.gate, b=(controls.at(-1) as RoadPoint|null)?.gate;
        const from=known.find(city=>city.id===a),to=known.find(city=>city.id===b);
        if(!from||!to||from===to)return "Escolha dois portões do seu império.";
        if(!road&&checkpoint.roads.length>=64)return "Limite de ligações alcançado.";
        if(road&&(road.points[0]?.gate!==a||road.points.at(-1)?.gate!==b))return "Para trocar o destino, crie outra ligação.";
        if(controls.length===2){
          const link=planSharedLink(from,to,known.filter(city=>city!==from&&city!==to),geo);
          points=link?.points;
        }else {
          const inner=controls.slice(1,-1) as RoadPoint[];
          if(inner.some(point=>!point||!Number.isFinite(point.x)||!Number.isFinite(point.y)||!geo.ownsPoint(slot,point)))
            return "O caminho precisa ficar na sua região.";
          const side=(city:City,target:Cell)=>{
            const dx=target.x-city.center.x,dy=target.y-city.center.y;
            const length=Math.hypot(dx,dy)||1;
            return {x:city.center.x+city.wall.radius*dx/length,y:city.center.y+city.wall.radius*dy/length};
          };
          const guides=[side(from,inner[0]),...inner.map(({x,y})=>({x,y})),side(to,inner.at(-1)!)];
          const distance=guides.slice(1).reduce((total,point,i)=>total+Math.hypot(point.x-guides[i].x,point.y-guides[i].y),0);
          if(distance>320)return "Divida esse traçado em trechos menores.";
          points=sampleRoad(guides,[]).filter((_,i,array)=>i%3===0||i===array.length-1);
        }
        if(!points?.length||points.some(point=>!geo.ownsPoint(slot,point)||known.some(city=>
          Math.hypot(point.x-city.center.x,point.y-city.center.y)<city.wall.radius-.05)))
          return "Escolha uma ligação livre dentro da sua região.";
        if(linkFromPoints(points,geo.wet).bridges.some(span=>span.length>110))return "Escolha um trecho mais estreito para a ponte.";
        points=points.map((point,i,array)=>i===0?{...point,gate:from.id}:i===array.length-1?{...point,gate:to.id}:point);
      }
      if(!points)return "Escolha uma ligação entre duas cidades.";
      const paid=spend(checkpoint.campaign,pavementCost(road?.material??"earth",material));
      if(!paid)return "insufficient_resources";
      const next:TerritoryRoad={id,points,material};
      return {...checkpoint,campaign:paid,roads:road?checkpoint.roads.map(route=>route===road?next:route):[...checkpoint.roads,next]};
    },
    placement(piece,pieces,cities) {
      const city=sharedCityFor(piece,cities), lots=cellsOf(piece);
      if(!city||lots.some(cell=>!contains(city.bounds,cell)))return "Todos os lotes precisam ficar dentro de uma das suas cidades.";
      if(isBridgeKind(piece.kind))return "Use uma conexão territorial para atravessar o rio.";
      if(piece.kind==="citadel"&&(city.id!=="capital"||pieces.some(prior=>prior.kind==="citadel")))return "O Castelo Real é exclusivo da capital.";
      const occupied=new Set(pieces.filter(item=>isSurface(item)===isSurface(piece)).flatMap(cellsOf).map(key));
      if(lots.some(cell=>occupied.has(key(cell))))return "Este espaço já está ocupado.";
      if(lots.some(cell=>geo.wet(cell.x+.5,cell.y+.5)))return "Escolha terra firme.";
      return siteError(piece,pieces);
    },
    found(checkpoint,cell,label) {
      const error=geo.canFound(slot,cell,places(checkpoint));
      if(error)return error;
      const expansion=foundationQuote(checkpoint.campaign,realmEconomy({...checkpoint,places:places(checkpoint),mapRules:{roadValid:()=>true,siteError}}));
      if(!expansion.prepared)return "foundation_unprepared";
      if(!expansion.affordable)return "insufficient_resources";
      const paid=spend(checkpoint.campaign,foundationCostFor(places(checkpoint).length));
      if(!paid)return "insufficient_resources";
      const city=sharedCity(cell.x,cell.y,label);
      const {id}=city;
      const others=places(checkpoint);
      if(checkpoint.roads.some(road=>road.points.some(point=>Math.hypot(point.x-cell.x,point.y-cell.y)<city.wall.radius+1)))
        return "Preserve o corredor da estrada existente.";
      const neighbor=others.slice().sort((a,b)=>Math.hypot(a.center.x-cell.x,a.center.y-cell.y)-Math.hypot(b.center.x-cell.x,b.center.y-cell.y));
      const connection=neighbor.map(from=>({from,link:planSharedLink(from,city,others.filter(item=>item!==from),geo)})).find(item=>item.link);
      if(!connection?.link)return "Escolha um local com acesso à rede de estradas.";
      const points=connection.link.points.map((point,i,array)=>i===0?{...point,gate:connection.from.id}:i===array.length-1?{...point,gate:city.id}:point);
      const starter:Piece[]=[{x:cell.x+1,y:cell.y+1,kind:"hall",facing:0},{x:cell.x-2,y:cell.y-2,kind:"house",facing:0}];
      return {...checkpoint,pieces:[...checkpoint.pieces,...starter],roads:[...checkpoint.roads,{id,material:"earth",points}],
        campaign:registerCity({...paid,foundations:[...paid.foundations,{...cell,name:label}],
          residents:foundationResidents(paid,id)},id,3)};
    },
  };
}
const actions=new Set(["build","move","remove","undo","undo-map","found","urban-edit","road","stage","luxury","ornament",
  "title","highlight","ascend","council-offer","hire","legacy","reserve","mandate","resident","river-choice","council-reply","policy","army","crew","launch","field","exhibit","specialize","neighborhood"]);
export function applySharedIntent(checkpoint:EconomyCheckpoint,intent:unknown,now:number,map:EconomyMap):ReturnType<typeof applyEconomyIntent> {
  const type=(intent as {type?:unknown}|null)?.type;
  const command=intent as Record<string,unknown>;
  if(type==="identity") {
    const data=command.identity as Record<string,unknown>|null;
    const text=(value:unknown)=>typeof value==="string"?value.trim().slice(0,32):"";
    const name=text(data?.name), crest=data?.crest;
    if(!name||(crest!=="oak"&&crest!=="tower"&&crest!=="crown"&&crest!=="banner"))
      return {checkpoint,error:"Confira o nome e o brasão do império."};
    const names=(data?.cityNames??{}) as Record<string,unknown>;
    const cityNames=Object.fromEntries(map.places(checkpoint).map(city=>[city.id,text(names[city.id])]).filter(([,value])=>value));
    return {checkpoint:{...checkpoint,identity:{name,crest,sovereign:text(data?.sovereign),sound:data?.sound!==false,cityNames}}};
  }
  if(type==="architecture"){
    const city=map.places(checkpoint).find(city=>city.id===command.city);
    const rank=luxuryOrder.find(value=>value===command.preference);
    if(!city||!rank||luxuryOrder.indexOf(rank)>luxuryOrder.indexOf(checkpoint.campaign.rank))
      return {checkpoint,error:"Preferência arquitetônica indisponível."};
    return {checkpoint:{...checkpoint,architecture:{preferences:{...checkpoint.architecture?.preferences,[city.id]:rank}}}};
  }
  return typeof type==="string"&&actions.has(type)?applyEconomyIntent(checkpoint,intent,now,map):
    {checkpoint,error:"Ação indisponível no piloto."};
}
export type CityRoof=[x:number,y:number,width:number,depth:number,material:number,landmark:number];
export type CityAtlas={count:number;luxury:Luxury;roofs:CityRoof[]};
export type PublicCity=Pick<City,"id"|"name"|"center">&{atlas?:CityAtlas};
export function cityAtlas(city:City,pieces:Piece[]):CityAtlas {
  const buildings=pieces.filter(piece=>!piece.natural&&!isRoad(piece.kind)&&!isBridgeKind(piece.kind)&&
    (piece.kind==="citadel"||!!buildingRule(piece.kind))&&contains(city.bounds,piece));
  const ordered=buildings.slice().sort((a,b)=>Number(b.kind==="citadel"||b.kind==="palace"||b.kind==="hall")-
    Number(a.kind==="citadel"||a.kind==="palace"||a.kind==="hall")||a.x+a.y-b.x-b.y||a.x-b.x);
  const roofs=ordered.slice(0,160).map((piece):CityRoof=>{
    const size=footprint(piece);
    const landmark=piece.kind==="citadel"?2:size.x*size.y>=4?1:0;
    return [piece.x-city.center.x,piece.y-city.center.y,size.x,size.y,
      Math.max(0,luxuryOrder.indexOf(piece.luxury??"rustic")),landmark];
  });
  const sum=buildings.reduce((total,piece)=>total+luxuryOrder.indexOf(piece.luxury??"rustic"),0);
  return {count:buildings.length,luxury:luxuryOrder[Math.round(sum/Math.max(1,buildings.length))],roofs};
}
export type PublicReign={slot:number;name:string;cities:PublicCity[];revision:number};
export function publicReign(checkpoint:EconomyCheckpoint,map:EconomyMap) {
  const cities=map.places(checkpoint).map(city=>({id:city.id,name:checkpoint.identity?.cityNames[city.id]??city.name,center:city.center,atlas:cityAtlas(city,checkpoint.pieces)}));
  const chunks:Record<string,Piece[]>={};
  for(const {x,y,kind,facing,stage,luxury,ornament,surface,appearanceStage} of checkpoint.pieces) {
    const region=sharedRegion({x,y});
    (chunks[region]??=[]).push({x,y,kind,facing,stage,luxury,ornament,surface,appearanceStage});
  }
  const roads=checkpoint.roads.map(road=>({...linkFromPoints(road.points,map.water),material:road.material}));
  return {cities,chunks,roads,name:checkpoint.identity?.name,crest:checkpoint.identity?.crest};
}
export type SharedLink={points:Cell[];bridges:Cell[][];material?: "earth"|"gravel"|"stone"|"imperial"};
function linkFromPoints(points:Cell[],wet?: (x:number,y:number,buffer?:number)=>boolean):SharedLink {
  const bridges:Cell[][]=[];
  if(wet)for(let i=1;i<points.length-1;i++) {
    if(!wet(points[i].x,points[i].y,.4))continue;
    const first=i-1;
    while(i<points.length-1&&wet(points[i].x,points[i].y,.4))i++;
    bridges.push(points.slice(first,i+1));
  }
  return {points,bridges};
}
export function planSharedLink(from:City,to:City,otherCities:City[],geo:SharedGeography):SharedLink|undefined {
  const dx=to.wall.x-from.wall.x,dy=to.wall.y-from.wall.y;
  const length=Math.hypot(dx,dy);
  if(!length)return;
  const start={x:from.wall.x+from.wall.radius*dx/length,y:from.wall.y+from.wall.radius*dy/length};
  const end={x:to.wall.x-to.wall.radius*dx/length,y:to.wall.y-to.wall.radius*dy/length};
  for(const bend of [0,10,-10,20,-20,32,-32,47,-47,66,-66]) {
    const count=Math.ceil(length*1.5);
    const points=Array.from({length:count+1},(_,i)=>{
      const t=i/count,d=Math.sin(Math.PI*t)*bend;
      return {x:start.x+(end.x-start.x)*t-dy/length*d,y:start.y+(end.y-start.y)*t+dx/length*d};
    });
    if(points.some(point=>!insideSharedValley(point)||otherCities.some(city=>
      Math.hypot(city.wall.x-point.x,city.wall.y-point.y)<city.wall.radius+1.2)))continue;
    const link=linkFromPoints(points,geo.wet);
    if(link.bridges.some(span=>span.length>90))continue;
    return link;
  }
}
