import type { Item, Point } from "./pintura";
import { curveSamples, type UrbanStroke } from "../prototype/urbanCurves";
import type { RoadMaterial } from "../prototype/territorialRoads";

type Approach = { point:Point;paved:boolean };
type TerritorialLane = {points:Point[];material:RoadMaterial};

const square=new Set(["plaza","fountain","marble-fountain","hall","palace","cathedral","monument","bronze-statue","formal-garden"]);
const trade=new Set(["market","stall","tavern","guildhall","warehouse"]);
const farm=new Set(["crop","orchard","mill","granary","garden"]);
const residential=new Set(["house","townhouse","noblehouse"]);
export type Court={item:Item;sharedFrontage:boolean;rusticWorkshopOrMarket:boolean;access?:{from:Point;to:Point};apron?:Point[];material:"stone"|"earth"|"garden";size:number};

export function urbanCourtLookup(figures:Item[],surfaces:Item[],curves:UrbanStroke[]=[],territorial:TerritorialLane[]=[],
  onLand:(point:Point)=>boolean=()=>true,allowApron:(item:Item)=>boolean=()=>false) {
  const solid=new Map<string,Item[]>(),streets=new Map<string,Approach[]>();
  const key=(x:number,y:number)=>`${x},${y}`;
  for(const item of figures){
    if(item.scenery)continue;
    for(let y=Math.floor(item.y);y<item.y+item.d;y++)for(let x=Math.floor(item.x);x<item.x+item.w;x++){
      const id=key(x,y),group=solid.get(id);
      if(group)group.push(item);else solid.set(id,[item]);
    }
  }
  const add=(point:Point,paved:boolean)=>{
    if(!onLand(point))return;
    const bucket=key(Math.floor(point.x),Math.floor(point.y));
    const lane=streets.get(bucket);
    if(lane)lane.push({point,paved});
    else streets.set(bucket,[{point,paved}]);
  };
  const curved=new Set(curves.flatMap(stroke=>stroke.lots.map(lot=>key(lot.x,lot.y))));
  for(const item of surfaces){
    if(!item.surface&&!curved.has(key(item.x,item.y)))add({x:item.x+.5,y:item.y+.5},item.kind!=="road");
  }
  for(const stroke of curves){
    const active=new Set(stroke.lots.map(lot=>key(lot.x,lot.y)));
    const samples=curveSamples(stroke.points);
    for(let i=0;i<samples.length;i++){
      const point=samples[i];
      if(i%3!==0&&i!==samples.length-1)continue;
      if(active.has(key(Math.floor(point.x),Math.floor(point.y))))add(point,stroke.material!=="road");
    }
  }
  for(const lane of territorial){
    for(const point of lane.points)add(point,lane.material==="stone"||lane.material==="imperial");
  }
  return (item:Item):Court|undefined=>{
    const agricultural=farm.has(item.kind),civic=square.has(item.kind),commercial=trade.has(item.kind);
    if(item.natural||item.scenery||!(item.model==="Villa"||item.model==="Terraco"||agricultural||civic))return;
    const center={x:item.x+item.w/2,y:item.y+item.d/2};
    let access:Court["access"],paved=false,best=Infinity;
    for(let y=Math.floor(item.y-2);y<=item.y+item.d+2;y++)for(let x=Math.floor(item.x-2);x<=item.x+item.w+2;x++){
      const approaches=streets.get(key(x,y));
      if(!approaches)continue;
      for(const {point:to,paved:isPaved} of approaches){
        const from={x:Math.max(item.x,Math.min(item.x+item.w,to.x)),y:Math.max(item.y,Math.min(item.y+item.d,to.y))};
        const distance=Math.hypot(from.x-to.x,from.y-to.y);
        const score=distance+Math.hypot(center.x-to.x,center.y-to.y)*.14;
        if(distance>1.95||score>=best)continue;
        const blocked=[.25,.5,.75].some(t=>{
          const step={x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t};
          return !onLand(step)||solid.get(key(Math.floor(step.x),Math.floor(step.y)))?.some(other=>other!==item);
        });
        if(blocked)continue;
        access={from,to};best=score;paved=isPaved;
      }
    }
    const sharedFrontage=residential.has(item.kind)&&paved&&!!access&&
      [[item.x-.38,center.y],[item.x+item.w+.38,center.y],[center.x,item.y-.38],[center.x,item.y+item.d+.38]]
        .some(([x,y])=>solid.get(key(Math.floor(x),Math.floor(y)))?.some(other=>other!==item&&residential.has(other.kind)));
    const rusticWorkshopOrMarket=item.rank===0&&(item.kind==="forge"||item.kind==="market");
    let apron:Point[]|undefined;
    if(access&&(residential.has(item.kind)||commercial||item.kind==="forge")&&allowApron(item)){
      const {from,to}=access;
      const dx=to.x-from.x,dy=to.y-from.y,length=Math.hypot(dx,dy);
      if(length>=.16){
        const width=commercial?.87:sharedFrontage?.62:.44;
        const side={x:-dy*width/length,y:dx*width/length};
        const point=(progress:number,lateral:number)=>({x:from.x+dx*progress+side.x*lateral,y:from.y+dy*progress+side.y*lateral});
        const edge=[point(.10,-.55),point(.51,-1),point(1,-.83),point(1,.83),point(.47,1),point(.10,.55)];
        const clear=[.12,.48,.78,1].every(t=>[-1,-.5,0,.5,1].every(offset=>{
          const at=point(t,offset);
          return onLand(at)&&!solid.get(key(Math.floor(at.x),Math.floor(at.y)))?.some(other=>other!==item);
        }));
        if(clear)apron=edge;
      }
    }
    return {item,access,apron,sharedFrontage,rusticWorkshopOrMarket,material:agricultural?"garden":civic||commercial||paved?"stone":"earth",
      size:rusticWorkshopOrMarket?.16:civic?.52:commercial?.39:agricultural?.22:access?.32:.18};
  };
}

export function urbanCourts(figures:Item[],surfaces:Item[]):Court[] {
  return figures.map(urbanCourtLookup(figures,surfaces)).filter(court=>court!==undefined);
}
