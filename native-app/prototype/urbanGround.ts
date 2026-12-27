import { isFinishProof } from "./territoryStudy";
import { isFinishBlock } from "./valeFinish";
import { buildingRule } from "./buildingCatalog";
import { cityAt, contains, type City } from "./cities";
import { cellsOf, isRiver, isRoad, key, project, type Piece } from "./valley";

const greens=new Set<Piece["kind"]>(["crop","orchard","garden","formal-garden","flowers","tree","conifers","cypress","shrub","water-garden"]);
const squares=new Set<Piece["kind"]>(["plaza","fountain","marble-fountain","bronze-statue","monument"]);
const adjacent=[[-1,0],[1,0],[0,-1],[0,1]];
type Ground={
  places:City[];
  courts:Path2D;
  streets:Path2D;
  yards:Path2D;
  edging:Path2D;
  shade:Path2D;
  warm:Path2D;
  district:Path2D[];
  joints:Path2D;
};
const cache=new WeakMap<Piece[],Ground>();

function lot(path:Path2D,x:number,y:number,size=1){
  const [a,b,c,d]=[project(x,y),project(x+size,y),project(x+size,y+size),project(x,y+size)];
  path.moveTo(a.x,a.y);
  path.lineTo(b.x,b.y);
  path.lineTo(c.x,c.y);
  path.lineTo(d.x,d.y);
  path.closePath();
}

function layout(pieces:Piece[],places:City[],waterAt?:(x:number,y:number)=>boolean):Ground {
  const prior=cache.get(pieces);
  if(prior?.places===places)return prior;
  const ground={places,courts:new Path2D(),streets:new Path2D(),yards:new Path2D(),edging:new Path2D(),
    shade:new Path2D(),warm:new Path2D(),district:Array.from({length:5},()=>new Path2D()),joints:new Path2D()};
  const byLot=new Map<string,Piece>();
  for(const piece of pieces)for(const cell of cellsOf(piece))byLot.set(key(cell),piece);
  for(const city of places){
    const {min,max}=city.bounds;
    for(let y=min.y;y<=max.y;y++) for(let x=min.x;x<=max.x;x++){
      const cell={x,y};
      if(!contains(city.bounds,cell)||(waterAt?waterAt(x+.5,y+.5):isRiver(cell)))continue;
      const here=byLot.get(key(cell));
      if(here&&greens.has(here.kind)){
        if(isFinishProof&&city.id==="capital"&&(here.kind==="orchard"||here.kind==="crop"))lot(ground.district[4],x,y);
        continue;
      }
      const sides=adjacent.map(([dx,dy])=>byLot.get(key({x:x+dx,y:y+dy})));
      const fronts=sides.filter(piece=>piece&&isRoad(piece.kind)).length;
      const built=sides.filter(piece=>piece&&buildingRule(piece.kind)&&!greens.has(piece.kind)).length;
      if(here&&squares.has(here.kind)||fronts>=2&&built>=1)lot(ground.courts,x,y);
      else if(here&&isRoad(here.kind)||fronts&&built)lot(ground.streets,x,y);
      else if(here&&buildingRule(here.kind)||built>=2)lot(ground.yards,x,y);
      else if(built||fronts)lot(ground.warm,x+.07,y+.07,.86);
      if(isFinishProof&&city.id==="capital"&&(here||built>=2)){
        // The historic avenue is limestone. Commercial forecourts, lanes and work yards use their own materials.
        const zone=x<=17&&y>=12&&y<=18?0:isFinishBlock(cell)?1:y>=20?2:x>=20?3:2;
        lot(ground.district[zone],x,y);
        if(isFinishBlock(cell)&&!here){
          for(const step of [.18,.42,.67,.89]){
            const a=project(x+.05,y+step),b=project(x+.93,y+step);
            ground.joints.moveTo(a.x,a.y);ground.joints.lineTo(b.x,b.y);
          }
        }
      }
      if(here&&isRoad(here.kind)){
        const a=project(x+.07,y+.07),b=project(x+.93,y+.07),c=project(x+.07,y+.93);
        ground.edging.moveTo(b.x,b.y);ground.edging.lineTo(a.x,a.y);ground.edging.lineTo(c.x,c.y);
      }
    }
  }
  for(const piece of pieces){
    if(!buildingRule(piece.kind)||greens.has(piece.kind))continue;
    const city=cityAt(piece,places);
    if(!city)continue;
    for(const cell of cellsOf(piece)){
      if(contains(city.bounds,cell))lot(ground.shade,cell.x+.10,cell.y+.12,.91);
    }
  }
  cache.set(pieces,ground);
  return ground;
}

export function drawUrbanGround(ctx:CanvasRenderingContext2D,pieces:Piece[],places:City[],stone:string|CanvasPattern,waterAt?:(x:number,y:number)=>boolean){
  const ground=layout(pieces,places,waterAt);
  ctx.fillStyle="#9a86574c";ctx.fill(ground.warm);
  ctx.fillStyle="#b1a17e";ctx.fill(ground.yards);
  ctx.fillStyle=stone;ctx.fill(ground.streets);
  ctx.fillStyle="#d4bf92";ctx.fill(ground.courts);
  if(isFinishProof){
    const colors=["#efe3bd76","#c39f7670","#c8ad8370","#94745774","#65785059"];
    ground.district.forEach((path,i)=>{ctx.fillStyle=colors[i];ctx.fill(path);});
    ctx.strokeStyle="#6f574344";ctx.lineWidth=.85;ctx.stroke(ground.joints);
  }
  ctx.fillStyle="#46473448";ctx.fill(ground.shade);
  ctx.strokeStyle="#e0cba876";ctx.lineWidth=1.5;ctx.stroke(ground.edging);
}

let relief: {base:Path2D;bank:Path2D;crest:Path2D;rocks:Path2D} | undefined;

function reliefPaths(){
  const base=new Path2D(),bank=new Path2D(),crest=new Path2D(),rocks=new Path2D();
  const hills=[[24,2,6.3,3.7],[35,1.7,4.7,3.3],[37,5.1,3.4,2.1],[18,34,5.7,2.2],[35,32,4.6,2.3]];
  for(const [x,y,rx,ry] of hills){
    const rim=Array.from({length:32},(_,i)=>{
      const t=2*Math.PI*i/32, wobble=1+.14*Math.cos(3*t+x)+.08*Math.sin(7*t+y);
      return project(x+Math.cos(t)*rx*wobble,y+Math.sin(t)*ry*wobble);
    });
    function trace(path:Path2D,points:{x:number;y:number}[]){
      points.forEach((pt,i)=>i?path.lineTo(pt.x,pt.y):path.moveTo(pt.x,pt.y));
      path.closePath();
    }
    trace(base,rim.map(pt=>({x:pt.x+9,y:pt.y+7})));
    trace(bank,rim);
    const top=project(x-.5,y-.36);
    trace(crest,rim.map(pt=>({x:top.x+(pt.x-top.x)*.79,y:top.y+(pt.y-top.y)*.72-12})));
    for(let i=3;i<15;i+=2){
      const a=rim[i],b=rim[i+1],t=.47+.15*Math.sin(i*4.7);
      trace(rocks,[{x:a.x,y:a.y-2},{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t-10},{x:b.x,y:b.y-4},
        {x:a.x+(b.x-a.x)*.70,y:a.y+(b.y-a.y)*.70+3}]);
    }
  }
  return {base,bank,crest,rocks};
}

// These contours are rendered below the forest and never change the traversable plane.
export function drawUrbanRelief(ctx:CanvasRenderingContext2D){
  const hill=relief??=reliefPaths();
  ctx.fillStyle="#203e2836";ctx.fill(hill.base);
  ctx.fillStyle="#24473049";ctx.fill(hill.bank);
  ctx.fillStyle="#b4c18453";ctx.fill(hill.crest);
  ctx.fillStyle="#b4a3828c";ctx.fill(hill.rocks);
}
