import { readValleySeed, type ValleySeed } from "./valleyGeography";
import type { Realm } from "./campaign";
import { campaignPlaces } from "./foundation";
import { fullCityRadius, type Foundation } from "./cities";
import type { RealmIdentity } from "./ReignHud";
import { readRoads, type TerritoryRoad } from "./territorialRoads";
import { withValleyGeography, canPlaceFreely, isBridgeKind, isSurface, isNaturalVegetation, name, ornaments, placementError, stages, luxuryLevels, SIZE, type Piece } from "./valley";
import { isPlacementCoordinate } from "./placementGeometry";

type SharedIdentity=Pick<RealmIdentity,"name"|"sovereign"|"crest">;
export type RealmVisit={version:1|2;identity:SharedIdentity;title?:string;highlights:string[];valleySeed?:ValleySeed;
  cities:{id:Realm["places"][number]["id"];name:string;territory?:Foundation["territory"]}[];pieces:Piece[];roads:TerritoryRoad[]};

export function shareRealm(realm:Realm,identity:RealmIdentity,title:string|undefined,highlights:string[]):RealmVisit {
  const cities=realm.places.map(city=>({id:city.id,name:city.name,
    ...(city.id.startsWith("cidade-")&&city.bounds.circle?.radius===fullCityRadius?{territory:"full" as const}:{})}));
  const version=cities.some(city=>city.territory)||realm.pieces.some(piece=>!Number.isInteger(piece.x)||!Number.isInteger(piece.y))?2:1;
  return {version,identity:{name:identity.name,sovereign:identity.sovereign,crest:identity.crest},title,highlights:highlights.slice(0,3),valleySeed:readValleySeed(realm.valleySeed),
    cities,pieces:realm.pieces,roads:realm.roads};
}
const clean=(value:unknown,limit=32)=>typeof value==="string"?value.trim().slice(0,limit):"";
const shape=(value:unknown):Record<string,unknown>=>value&&typeof value==="object"?value as Record<string,unknown>:{};
const key=(object:object,value:unknown)=>typeof value==="string"&&Object.hasOwn(object,value);

export function readRealmVisit(value:unknown) {
  return withValleyGeography(readValleySeed(shape(value).valleySeed),()=>parseRealmVisit(value));
}

function parseRealmVisit(value:unknown) {
  const incoming=shape(value),identity=shape(incoming.identity);
  if((incoming.version!==1&&incoming.version!==2)||!clean(identity.name)||!Array.isArray(incoming.cities)||!Array.isArray(incoming.pieces)||
    incoming.cities.length<1||incoming.cities.length>6||incoming.pieces.length>2*SIZE*SIZE)throw Error("Arquivo de visita inválido.");
  const cityNames=new Map<string,string>();
  const foundations=incoming.cities.flatMap((raw):Foundation[]=>{
    const city=shape(raw), id=clean(city.id), label=clean(city.name);
    const coord=/^cidade-(\d+)-(\d+)$/.exec(id);
    if(!label||cityNames.has(id)||(!coord&&id!=="capital"))throw Error("Cidade inválida no arquivo.");
    cityNames.set(id,label);
    return coord?[{x:Number(coord[1]),y:Number(coord[2]),name:label,
      ...(incoming.version===2&&city.territory==="full"?{territory:"full" as const}:{})}]:[];
  });
  const places=campaignPlaces(foundations).map(city=>({...city,name:cityNames.get(city.id)??city.name}));
  if(!cityNames.has("capital")||places.length!==cityNames.size)throw Error("O território da visita não é válido.");
  const pieces:Piece[]=[];
  for(const raw of incoming.pieces) {
    const item=shape(raw);
    if(!key(name,item.kind)||(item.facing!==0&&item.facing!==1))
      throw Error("Construção inválida no arquivo.");
    const coordinate=incoming.version===2&&canPlaceFreely(item.kind as Piece["kind"])?isPlacementCoordinate:Number.isInteger;
    if(!coordinate(item.x)||!coordinate(item.y))throw Error("Construção inválida no arquivo.");
    const piece:Piece={x:item.x as number,y:item.y as number,kind:item.kind as Piece["kind"],facing:item.facing,
      stage:key(stages,item.stage)?item.stage as Piece["stage"]:undefined,
      appearanceStage:key(stages,item.appearanceStage)?item.appearanceStage as Piece["stage"]:undefined,
      luxury:key(luxuryLevels,item.luxury)?item.luxury as Piece["luxury"]:undefined,
      ornament:key(ornaments,item.ornament)?item.ornament as Piece["ornament"]:undefined};
    if(item.surface===true && isSurface({...piece,surface:true}))piece.surface=true;
    if(item.adaptive===true && isBridgeKind(piece.kind))piece.adaptive=true;
    if(item.natural===true && isNaturalVegetation({...piece,natural:true}))piece.natural=true;
    if(placementError(piece,pieces,true))throw Error("Construções sobrepostas ou fora do vale.");
    pieces.push(piece);
  }
  return {identity:{name:clean(identity.name),sovereign:clean(identity.sovereign),crest:
    ["oak","tower","crown","banner"].includes(String(identity.crest))?identity.crest as SharedIdentity["crest"]:"tower" as const},
    title:clean(incoming.title,48),highlights:Array.isArray(incoming.highlights)?incoming.highlights.slice(0,3).map(label=>clean(label,160)).filter(Boolean):[],
    pieces,places,valleySeed:readValleySeed(incoming.valleySeed),roads:readRoads(Array.isArray(incoming.roads)?incoming.roads:[],places)};
}
export type OpenVisit=ReturnType<typeof readRealmVisit>;
