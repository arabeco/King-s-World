import { canPay, luxuryCost, spend, type Campaign } from "./campaign";
import { contains, type City } from "./cities";
import { cellsOf, footprint, type Kind, type Piece } from "./valley";

const houses: Kind[] = ["house","townhouse","noblehouse"];
export const urbanInvestments = {
  civic: {name:"Praça cívica",landmark:"Prefeitura, praça ou palácio",
    anchors:["hall","plaza","palace"],pieces:[...houses,"hall","plaza","palace","library","theater","formal-garden","garden","fountain","marble-fountain","monument","bronze-statue"]},
  trade: {name:"Bairro do mercado",landmark:"Mercado ou porto",
    anchors:["market","port"],pieces:[...houses,"market","port","stall","warehouse","bank","guildhall","tavern"]},
  gardens: {name:"Passeio dos jardins",landmark:"Jardim formal ou fonte de mármore",
    anchors:["formal-garden","marble-fountain"],pieces:[...houses,"formal-garden","garden","fountain","marble-fountain","orchard","monument","bronze-statue"]},
} satisfies Record<string,{name:string;landmark:string;anchors:Kind[];pieces:Kind[]}>;

export type UrbanInvestment = keyof typeof urbanInvestments;
export const neighborhoodLandmarkId=(piece:Piece)=>[piece.kind,piece.x,piece.y,piece.offset?.x??0,piece.offset?.y??0].join("/");

function center(piece:Piece){
  const size=footprint(piece);
  return {x:piece.x+(piece.offset?.x??0)+size.x/2,y:piece.y+(piece.offset?.y??0)+size.y/2};
}

export function quoteUrbanInvestment(state:Campaign,pieces:Piece[],city:City,id:UrbanInvestment,landmark?:string){
  const project:{anchors:readonly Kind[];pieces:readonly Kind[]}=urbanInvestments[id];
  const district=pieces.filter(piece=>!piece.natural&&!piece.surface&&project.pieces.includes(piece.kind)&&
    cellsOf(piece).every(cell=>contains(city.bounds,cell)));
  const pending=district.filter(piece=>(piece.luxury??"rustic")!=="imperial");
  const anchors=district.filter(piece=>project.anchors.includes(piece.kind));
  const districts=anchors.map(anchor=>{
    const at=center(anchor);
    const nearby=pending.flatMap(piece=>{
      const point=center(piece);
      const distance=Math.hypot(point.x-at.x,point.y-at.y);
      return distance<=4?[{piece,distance}]:[];
    }).sort((a,b)=>a.distance-b.distance);
    return {anchor,targets:nearby.map(entry=>entry.piece)};
  }).sort((a,b)=>b.targets.length-a.targets.length);
  const active=districts.filter(district=>district.targets.length>0);
  const markers=(active.length?active:districts.slice(0,1)).map(({anchor,targets})=>({
    id:neighborhoodLandmarkId(anchor),anchor,count:targets.length,
  }));
  const selected=landmark?districts.find(({anchor})=>neighborhoodLandmarkId(anchor)===landmark):districts[0];
  const unit=luxuryCost("imperial");
  const targets=selected?.targets??[];
  const cost={food:0,materials:unit.materials*targets.length,gold:unit.gold*targets.length};
  const reachable=state.rank==="imperial"&&targets.length>0&&canPay(state.stock,cost);
  return {anchor:selected?.anchor,markers,targets,cost,reachable};
}

export function completeUrbanInvestment(state:Campaign,pieces:Piece[],city:City,id:UrbanInvestment,landmark?:string){
  const quote=quoteUrbanInvestment(state,pieces,city,id,landmark);
  if(!quote.reachable)return null;
  const paid=spend(state,quote.cost);
  if(!paid)return null;
  const targets=new Set(quote.targets);
  return {state:paid,pieces:pieces.map(piece=>targets.has(piece)?{...piece,luxury:"imperial" as const}:piece),quote};
}
