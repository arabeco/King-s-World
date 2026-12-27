import { canonicalPlacement } from "./placementGeometry";
import { inMap, key, type Cell, type Piece } from "./valley";
import { urbanMaterials, type UrbanMaterial } from "./urbanEditor";

export const streetRadius=.30;
const maxStrokes=192;
export type UrbanStroke={material:UrbanMaterial;points:Cell[];lots:Cell[]};

export function curveSamples(points:Cell[]) {
  if(points.length<2)return points;
  const samples=[points[0]];
  let start=samples[0];
  for(let i=1;i<points.length;i++){
    const mid=points[i],next=points[i+1];
    const end=next?{x:(mid.x+next.x)*.5,y:(mid.y+next.y)*.5}:mid;
    const distance=Math.hypot(mid.x-start.x,mid.y-start.y)+Math.hypot(end.x-mid.x,end.y-mid.y);
    const count=Math.max(1,Math.ceil(distance/.075));
    for(let j=1;j<=count;j++){
      const t=j/count,q=1-t;
      samples.push({x:q*q*start.x+2*t*q*mid.x+t*t*end.x,y:q*q*start.y+2*t*q*mid.y+t*t*end.y});
    }
    start=end;
  }
  return samples;
}

export function curveLots(points:Cell[]) {
  if(points.length<2)return [];
  const lots=new Map<string,Cell>();
  for(const point of curveSamples(points)){
    for(let x=Math.floor(point.x-streetRadius);x<=Math.floor(point.x+streetRadius);x++){
      for(let y=Math.floor(point.y-streetRadius);y<=Math.floor(point.y+streetRadius);y++){
        const dx=Math.max(x-point.x,point.x-x-1,0),dy=Math.max(y-point.y,point.y-y-1,0);
        if(dx*dx+dy*dy<streetRadius*streetRadius)lots.set(key({x,y}),{x,y});
      }
    }
  }
  return [...lots.values()];
}

export function joinUrbanStroke(points:Cell[],strokes:UrbanStroke[],pieces:Piece[]=[]):Cell[] {
  if(points.length<2)return points;
  const curved=new Set(strokes.flatMap(stroke=>stroke.lots.map(key)));
  const network=strokes.flatMap(stroke=>{
    const lots=new Set(stroke.lots.map(key));
    return curveSamples(stroke.points).filter(point=>lots.has(key({x:Math.floor(point.x),y:Math.floor(point.y)})));
  });
  for(const piece of pieces){
    if(!piece.surface&&Object.hasOwn(urbanMaterials,piece.kind)&&!curved.has(key(piece))){
      network.push({x:piece.x+.5,y:piece.y+.5});
    }
  }
  return points.map((point,index)=>{
    if(index!==0&&index!==points.length-1)return point;
    let distance=.42,target=point;
    for(const sample of network){
      const d=Math.hypot(point.x-sample.x,point.y-sample.y);
      if(d<distance){distance=d;target=sample;}
    }
    return canonicalPlacement(target);
  });
}

export function readUrbanStrokes(value:unknown):UrbanStroke[]{
  if(!Array.isArray(value))return [];
  const result:UrbanStroke[]=[];
  for(const item of value.slice(0,maxStrokes)){
    if(!item||!Object.hasOwn(urbanMaterials,item.material)||!Array.isArray(item.points)||
      item.points.length<2||item.points.length>64)continue;
    if(item.points.some((p:Cell)=>!p||typeof p.x!=="number"||typeof p.y!=="number"||!inMap(p)))continue;
    const points=item.points.map((p:Cell)=>canonicalPlacement(p));
    const covered=new Set(curveLots(points).map(key));
    const lots=Array.isArray(item.lots)?item.lots.slice(0,covered.size).filter((lot:Cell)=>lot&&inMap(lot)&&covered.has(key(lot)))
      .map((lot:Cell)=>({x:lot.x,y:lot.y})):[];
    if(lots.length)result.push({material:item.material,points,lots});
  }
  return result;
}

export function reconcileUrbanStrokes(strokes:UrbanStroke[],pieces:Piece[],added?:UrbanStroke){
  const land=new Map(pieces.filter(piece=>!piece.surface&&Object.hasOwn(urbanMaterials,piece.kind)).map(piece=>[key(piece),piece.kind]));
  return [...strokes,...(added?[added]:[])].flatMap(stroke=>{
    const lots=stroke.lots.filter(lot=>land.get(key(lot))===stroke.material);
    return lots.length?[lots.length===stroke.lots.length?stroke:{...stroke,lots}]:[];
  }).slice(-maxStrokes);
}

export function urbanStroke(points:Cell[],material:UrbanMaterial,lots:Cell[],before:Piece[],strokes:UrbanStroke[]):UrbanStroke{
  const curved=new Set(strokes.flatMap(stroke=>stroke.lots).map(key));
  const legacy=new Set(before.filter(piece=>!piece.surface&&Object.hasOwn(urbanMaterials,piece.kind)&&!curved.has(key(piece))).map(key));
  return {points,material,lots:lots.filter(lot=>!legacy.has(key(lot)))};
}
