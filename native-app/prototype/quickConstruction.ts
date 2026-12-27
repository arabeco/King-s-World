import { buildingRule, buildingFamilies } from "./buildingCatalog";
import { contains, type City } from "./cities";
import { roadAnchors, sampleRoad, type TerritoryRoad } from "./territorialRoads";
import { canonicalPlacement, footprintBounds, footprintInsideCircle, footprintsOverlap, type FootprintBounds } from "./placementGeometry";
import { cellsOf, footprint, isBridgeKind, isRoad, isSurface, key, type Cell, type Kind, type Piece, type QuarterTurn } from "./valley";

export const canBuildQuickly=(kind:Kind)=>kind!=="citadel"&&!isBridgeKind(kind)&&!isRoad(kind)&&Boolean(buildingRule(kind));

const frontByTurn=[{x:0,y:1},{x:1,y:0},{x:0,y:-1},{x:-1,y:0}] as const;
const turns=[0,1,2,3] as const;
const distance=(a:Cell,b:Cell)=>Math.hypot(a.x-b.x,a.y-b.y);
const lot=(cell:Cell)=>key({x:Math.floor(cell.x),y:Math.floor(cell.y)});

export function findQuickConstruction({
  city,kind,pieces,places,roads,create,validate,
}:{
  city:City;kind:Kind;pieces:Piece[];places:City[];roads:TerritoryRoad[];
  create:(x:number,y:number,turn:QuarterTurn)=>Piece|undefined;
  validate:(piece:Piece)=>boolean;
}) {
  const occupied=new Set<string>();
  const settled:{bounds:FootprintBounds;farm:boolean}[]=[];
  const farming=(piece:Piece)=>piece.kind==="crop"||piece.kind==="orchard";
  const accesses=new Set<string>();
  const protectedAccess=new Set<string>();
  const obstacles=new Map<string,FootprintBounds[]>();
  const roadPoints=new Map<string,Cell[]>();
  const neighbors:Cell[]=[];
  const family:readonly Kind[]=buildingFamilies.find(item=>item.variants.some(variant=>variant===kind))?.variants??[kind];
  const anchors=roadAnchors(pieces,places);
  const markAccess=(point:Cell)=>accesses.add(lot(point));
  const protectPoint=(point:Cell)=>{
    markAccess(point);
    const id=lot(point);
    const points=roadPoints.get(id);
    if(points)points.push(point);
    else roadPoints.set(id,[point]);
  };
  for(const route of roads)for(const point of sampleRoad(route.points,anchors))protectPoint(point);
  for(const anchor of anchors){
    if(anchor.gate&&anchor.gate!==city.id)continue;
    protectPoint(anchor);
    const x=Math.floor(anchor.x), y=Math.floor(anchor.y);
    for(const dx of [-1,0,1])for(const dy of [-1,0,1])protectedAccess.add(key({x:x+dx,y:y+dy}));
  }
  for(const piece of pieces){
    if(piece.natural)continue;
    const cells=cellsOf(piece).filter(cell=>contains(city.bounds,cell));
    if(isRoad(piece.kind)||isBridgeKind(piece.kind)){
      cells.forEach(markAccess);
    }else if(cells.length&&(family.includes(piece.kind)||piece.kind==="hall"))neighbors.push(piece);
    if(isSurface(piece))continue;
    const bounds=footprintBounds(piece,footprint(piece));
    if(cells.length&&!isRoad(piece.kind)&&!isBridgeKind(piece.kind))settled.push({bounds,farm:farming(piece)});
    for(const cell of cells){
      const id=key(cell);
      occupied.add(id);
      const entries=obstacles.get(id);
      if(entries)entries.push(bounds);
      else obstacles.set(id,[bounds]);
    }
  }
  const accessPoints=[...accesses].map(entry=>{
    const [x,y]=entry.split(",").map(Number);
    return {x:x+.5,y:y+.5};
  }).filter(point=>contains(city.bounds,point)||distance(point,city.center)<=city.wall.radius+3);
  const {min,max}=city.bounds;
  const available=(cell:Cell)=>contains(city.bounds,cell)&&!occupied.has(key(cell))&&!accesses.has(key(cell))&&!protectedAccess.has(key(cell));
  function search(fallback:boolean){
    const candidates:{piece:Piece;score:number}[]=[];
    for(let tileY=min.y;tileY<=max.y;tileY++)for(let tileX=min.x;tileX<=max.x;tileX++){
      const cell={x:tileX,y:tileY};
      if(fallback?obstacles.get(key(cell))?.some(bounds=>bounds.left<=tileX&&bounds.top<=tileY&&
        bounds.right>=tileX+1&&bounds.bottom>=tileY+1):!available(cell))continue;
      const xOffsets=new Set(fallback?[0,.25,.5,.75]:[0]);
      const yOffsets=new Set(xOffsets);
      if(fallback){
        // At tight infill, try exact adjoining edges as well as regular fractional coordinates.
        for(let j=-1;j<=5;j++)for(let i=-1;i<=5;i++){
          for(const bounds of obstacles.get(key({x:tileX+i,y:tileY+j}))??[]){
            for(const edge of [bounds.left,bounds.right])xOffsets.add(edge-Math.floor(edge));
            for(const edge of [bounds.top,bounds.bottom])yOffsets.add(edge-Math.floor(edge));
          }
        }
      }
      for(const yOffset of yOffsets)for(const xOffset of xOffsets)for(const turn of turns){
      const {x,y}=canonicalPlacement({x:tileX+xOffset,y:tileY+yOffset});
      const piece=create(x,y,turn);
      if(!piece)continue;
      const actual=footprintBounds(piece,footprint(piece));
      // Artwork extends beyond the occupied lot. Automatic placement leaves a visual passage.
      if(settled.some(other=>{
        const gap=(farming(piece)||other.farm)?0.75:0.2;
        return footprintsOverlap({left:actual.left-gap,top:actual.top-gap,right:actual.right+gap,bottom:actual.bottom+gap},other.bounds);
      }))continue;
      const cells=cellsOf(piece);
      if(fallback){
        const bounds=footprintBounds(piece,footprint(piece));
        if(city.bounds.circle&&!footprintInsideCircle(bounds,city.wall,city.wall.radius))continue;
        if(cells.some(cell=>{
          const id=key(cell);
          return obstacles.get(id)?.some(other=>footprintsOverlap(bounds,other))||
            roadPoints.get(id)?.some(point=>point.x>=bounds.left&&point.x<bounds.right&&point.y>=bounds.top&&point.y<bounds.bottom);
        }))continue;
      }else if(!cells.every(available))continue;
      const size=footprint(piece), center={x:x+size.x/2,y:y+size.y/2};
      const front=frontByTurn[turn];
      const door={x:center.x+front.x*(size.x/2+.3),y:center.y+front.y*(size.y/2+.3)};
      const frontage={x:Math.floor(door.x),y:Math.floor(door.y)};
      const blockedFront=!contains(city.bounds,frontage)||occupied.has(key(frontage))&&!accesses.has(key(frontage))||protectedAccess.has(key(frontage));
      if(!fallback&&blockedFront)continue;
      let street=Infinity;
      for(const point of accessPoints){
        const ahead=(point.x-center.x)*front.x+(point.y-center.y)*front.y>0;
        if(ahead)street=Math.min(street,distance(point,door));
      }
      const cluster=neighbors.reduce((nearest,other)=>Math.min(nearest,distance(other,center)),8);
      const core=distance(center,city.center);
      // Close to a frontage, leave a side passage and keep new pieces near the settled area.
      const openSide=(available({x:x-1,y})||available({x:x+size.x,y})?1:0)
        +(available({x,y:y-1})||available({x,y:y+size.y})?1:0);
      const score=(accessPoints.length?Math.min(street,12)*2.2:0)+cluster*.8+core*.45-openSide*.38+(blockedFront?4:0);
      candidates.push({piece,score});
      }
    }
    return candidates.sort((a,b)=>a.score-b.score).find(({piece})=>validate(piece))?.piece;
  }
  return search(false)??search(true);
}
