import { cityAt, contains, type City } from "./cities";
import { type Stock, type Campaign } from "./campaign";
import { roadAnchors, roadError, type TerritoryRoad } from "./territorialRoads";
import { inMap, key, isNaturalVegetation, isRoad, isSurface, placementError, type Cell, type Piece, type Luxury } from "./valley";

export type UrbanMode="street"|"surface";
export type UrbanMaterial="grass"|"road"|"stone"|"marble"|"inlaid-stone";
export type UrbanOperation="paint"|"erase";
export const urbanMaterials={grass:"Grama",road:"Terra",stone:"Pedra",marble:"Mármore","inlaid-stone":"Embutidos"};
const materialCost:Record<UrbanMaterial,number>={grass:0,road:0,stone:1,marble:2,"inlaid-stone":3};

export const urbanUnlock:Record<UrbanMaterial,Luxury>={grass:"rustic",road:"rustic",stone:"prosperous",marble:"noble","inlaid-stone":"imperial"};
const ranks:Luxury[]=["rustic","prosperous","noble","royal","imperial"];
export const urbanUnlocked=(material:UrbanMaterial,rank:Campaign["rank"])=>ranks.indexOf(rank)>=ranks.indexOf(urbanUnlock[material]);

export function urbanCells(mode:UrbanMode,points:Cell[]) {
  if(points.length<2)return points;
  const unique=new Map<string,Cell>();
  const add=(x:number,y:number)=>unique.set(key({x,y}),{x,y});
  if(mode==="surface"){
    const [a,b]=points;
    for(let x=Math.min(a.x,b.x);x<=Math.max(a.x,b.x);x++){
      for(let y=Math.min(a.y,b.y);y<=Math.max(a.y,b.y);y++)add(x,y);
    }
  }else{
    let [position]=points;
    add(position.x,position.y);
    for(const target of points.slice(1)){
      let {x,y}=position;
      while(x!==target.x){x+=Math.sign(target.x-x);add(x,y);}
      while(y!==target.y){y+=Math.sign(target.y-y);add(x,y);}
      position=target;
    }
  }
  return [...unique.values()];
}

export function planUrbanEdit(mode:UrbanMode,operation:UrbanOperation,material:UrbanMaterial,cells:Cell[],pieces:Piece[],roads:TerritoryRoad[],places:City[],inside=inMap,validate?: (piece:Piece,pieces:Piece[],places:City[])=>string){
  const cost:Stock={food:0,materials:0,gold:0};
  const fail=(error:string)=>({cost:{food:0,materials:0,gold:0},pieces,count:0,error});
  if(mode==="street"&&material==="grass"||mode==="surface"&&material==="road")return fail("Escolha um material compatível com o pincel.");
  if(!cells.length)return fail("Marque o trecho ou a área no mapa.");
  const city=cityAt(cells[0],places);
  if(!city||cells.some(cell=>!inside(cell)||!contains(city.bounds,cell)))return fail("Escolha lotes inteiros dentro da mesma cidade.");
  const target=new Set(cells.map(key));
  const inLayer=(piece:Piece)=>(isRoad(piece.kind)||isSurface(piece))&&
    (material==="grass"&&operation==="paint"||isSurface(piece)===(mode==="surface"));
  const existing=new Map(pieces.filter(p=>inLayer(p)&&target.has(key(p))).map(p=>[key(p),p]));
  const changes=operation==="erase"?cells.filter(cell=>existing.has(key(cell))):
    cells.filter(cell=>existing.get(key(cell))?.kind!==material||
      material==="grass"&&pieces.some(p=>key(p)===key(cell)&&isRoad(p.kind)));
  if(!changes.length)return fail("Nenhum lote precisa ser alterado.");
  const changed=new Set(changes.map(key));
  const land=pieces.filter(p=>!changed.has(key(p))||(!inLayer(p)&&!(operation==="paint"&&mode==="street"&&p.kind==="grass")&&
      (operation==="erase"||!isNaturalVegetation(p))));
  const added:Piece[]=[];
  if(operation==="paint"){
    for(const cell of changes){
      const piece:Piece={...cell,facing:0,kind:material,...(mode==="surface"?{surface:true as const}:{})};
      const error=validate?validate(piece,land,places):placementError(piece,land);
      if(error)return fail(error);
      const before=existing.get(key(cell));
      if(material==="grass")cost.gold+=1;
      cost.materials+=Math.max(0,materialCost[material]-(before?materialCost[before.kind as UrbanMaterial]:0));
      added.push(piece);
    }
  }
  const next=[...land,...added];
  const beforeAnchors=roadAnchors(pieces,places);
  const anchors=roadAnchors(next,places);
  if(roads.some(road=>roadError(road,next,anchors,places)&&!roadError(road,pieces,beforeAnchors,places))){
    return fail("A edição desconecta uma estrada territorial. Preserve o acesso ao portão.");
  }
  return {cost,pieces:next,count:changes.length,error:""};
}
