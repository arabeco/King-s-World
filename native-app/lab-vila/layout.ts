import data from "./cena.json";

export type Point={x:number;y:number};
export type Kind=Exclude<keyof typeof data.regions,"shadow">;
export type Region=[number,number,number,number,number];
export type Piece=Point&{id:string;kind:Kind;scale:number;facing:number};
export type Road=Point[];
export type Area={kind:"patio"|"garden";a:Point;b:Point};
export type Layout={pieces:Piece[];roads:Road[];areas:Area[]};
export const scene={...data,regions:data.regions as Record<Kind|"shadow",Region>};
export const basePieces=(data.objects as {x:number;y:number;kind:Kind;scale:number}[]).map((p,i)=>({...p,id:String(i),facing:0}));
export const baseRoads=data.roads.map(road=>road.map(([x,y])=>({x,y})));
export const between=(a:Point,b:Point)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
export const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
export const clamp=(n:number,a:number,b:number)=>Math.min(b,Math.max(a,n));
const river=data.river.map(([x,y])=>({x,y}));
export const buildings=new Set<Kind>(["casa","casaAzul","casaVerde","oficina"]);

export function closest(a:Point,b:Point,p:Point){
  const dx=b.x-a.x,dy=b.y-a.y;
  const length=dx*dx+dy*dy;
  const t=length?clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/length,0,1):0;
  return {x:a.x+t*dx,y:a.y+t*dy};
}
export function land(p:Point){
  if(p.x<24||p.y<24||p.x>scene.width-24||p.y>scene.height-24)return false;
  return !river.slice(1).some((b,i)=>distance(closest(river[i],b,p),p)<76);
}
// The crossing uses one fixed sprite axis. Snap its center to a nearby river segment.
export const bridgeEnds=(p:Point):[Point,Point]=>[{x:p.x-83,y:p.y+9},{x:p.x+81,y:p.y-25}];
export function bridgeSite(p:Point){
  return river.slice(1).map((b,i)=>closest(river[i],b,p))
    .filter(at=>distance(at,p)<120&&bridgeEnds(at).every(end=>bridgeBank(end)))
    .sort((a,b)=>distance(a,p)-distance(b,p))[0];
}
function bridgeBank(p:Point){
  return p.x>30&&p.x<scene.width-30&&p.y>30&&p.y<scene.height-30&&
    river.slice(1).every((b,i)=>distance(closest(river[i],b,p),p)>54);
}
export const turnable=(kind:Kind)=>buildings.has(kind)||kind==="muro"||kind==="escada";
export const floorPoint=({x,y}:Point):Point=>({x:x-y,y:(x+y)/2});
export const floorInverse=({x,y}:Point):Point=>({x:y+x/2,y:y-x/2});

export function snapBuilding(at:Point){
  const {x,y}=floorInverse(at);
  return floorPoint({x:18*Math.round(x/18),y:18*Math.round(y/18)});
}

const doorOffsets:Partial<Record<Kind,Point>>={
  casa:{x:-27,y:10},casaAzul:{x:-26,y:11},casaVerde:{x:-10,y:9},oficina:{x:-31,y:13},
};
export function door(p:Piece){
  const offset=doorOffsets[p.kind]??{x:0,y:0};
  return {x:p.x+offset.x*p.scale*(p.facing%2?-1:1),y:p.y+offset.y*p.scale};
}
export function joinRoad(at:Point, roads:Road[], pieces:Piece[], limit=25){
  let result=at;
  function check(point:Point){
    const delta=distance(at,point);
    if(delta<limit){limit=delta;result=point;}
  }
  for(const road of roads)for(let i=1;i<road.length;i++)check(closest(road[i-1],road[i],at));
  for(const p of pieces){
    if(buildings.has(p.kind))check(door(p));
    if(p.kind==="ponte")bridgeEnds(p).forEach(check);
  }
  return result;
}
export function paintCanCross(a:Point,b:Point,pieces:Piece[]=[]){
  const steps=Math.max(1,Math.ceil(distance(a,b)/8));
  for(let step=0;step<=steps;step++){
    const t=step/steps;
    const at={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t};
    if(!land(at)&&!pieces.some(p=>p.kind==="ponte"&&distance(closest(...bridgeEnds(p),at),at)<15))return false;
  }
  return true;
}
export function newLayout(clearing:boolean):Layout{
  if(clearing)return {pieces:basePieces.filter(p=>!buildings.has(p.kind)&&p.kind!=="fonte"),roads:[],areas:[]};
  return {pieces:basePieces,roads:baseRoads,areas:[
    {kind:"patio",a:{x:550,y:424},b:{x:679,y:514}},
    {kind:"garden",a:{x:711,y:503},b:{x:811,y:570}},
  ]};
}
export function loadLayout(key:string,fallback:()=>Layout){
  try{
    const raw=localStorage.getItem(key);
    if(raw){
      const result=JSON.parse(raw) as Layout;
      if(Array.isArray(result.pieces)&&Array.isArray(result.roads)&&Array.isArray(result.areas)&&
        result.pieces.every(p=>p&&typeof p.id==="string"&&p.kind in data.regions&&Number.isFinite(p.x)&&Number.isFinite(p.y))&&
        result.roads.every(r=>Array.isArray(r)&&r.length>=2&&r.every(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)))&&
        result.areas.every(a=>a&&(a.kind==="patio"||a.kind==="garden")&&a.a&&a.b))return result;
    }
  }catch{}
  return fallback();
}
