import { cityAtlas } from "./sharedValleyReign";
import { sharedGround } from "./sharedValleyGround";
import { sharedCity, REGION_SIZE, WORLD_WIDTH, WORLD_HEIGHT, type SharedGeography } from "./sharedValleyGeography";
import { cityInView } from "./sharedValleyWorld";
import { mapPoint, project, type Camera, type Piece } from "./valley";
import type { City } from "./cities";
import type { SharedReign } from "./useSharedReign";

export const sharedExtent={left:project(0,WORLD_HEIGHT).x,right:project(WORLD_WIDTH,0).x,top:0,bottom:project(WORLD_WIDTH,WORLD_HEIGHT).y};
export const sharedOverview=(width:number,height:number):Camera=>({
  ...project(WORLD_WIDTH/2,WORLD_HEIGHT/2),zoom:Math.max(.018,
    Math.min((width-24)/(sharedExtent.right-sharedExtent.left),(height-100)/sharedExtent.bottom)),
});
export function sharedNeighborhood(reign:SharedReign["state"]){
  return reign?.realms.filter(realm=>realm.slot!==reign.slot).flatMap(realm=>realm.cities.map(place=>({
    slot:realm.slot,realm:realm.name,atlas:place.atlas,city:sharedCity(place.center.x,place.center.y,place.name,place.id==="capital"),
  })))??[];
}

export function sharedViewRegions(camera:Camera,width:number,height:number){
  if(camera.zoom<.12)return [];
  const corners=[{x:-160,y:-180},{x:width+160,y:-180},{x:-160,y:height+180},{x:width+160,y:height+180}]
    .map(point=>mapPoint(point,camera,width,height));
  const maxX=Math.ceil(WORLD_WIDTH/REGION_SIZE)-1,maxY=Math.ceil(WORLD_HEIGHT/REGION_SIZE)-1;
  const keys:{key:string;priority:number}[]=[];
  const left=Math.max(0,Math.floor(Math.min(...corners.map(p=>p.x))/REGION_SIZE)-1);
  const right=Math.min(maxX,Math.floor(Math.max(...corners.map(p=>p.x))/REGION_SIZE)+1);
  const top=Math.max(0,Math.floor(Math.min(...corners.map(p=>p.y))/REGION_SIZE)-1);
  const bottom=Math.min(maxY,Math.floor(Math.max(...corners.map(p=>p.y))/REGION_SIZE)+1);
  for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
    const p=project((x+.5)*REGION_SIZE,(y+.5)*REGION_SIZE);
    keys.push({key:x+","+y,priority:Math.hypot((p.x-camera.x)/width,(p.y-camera.y)/height)});
  }
  return keys.sort((a,b)=>a.priority-b.priority).slice(0,72).map(item=>item.key).sort();
}

export function createSharedScene(geo:SharedGeography) {
  const ground=sharedGround(geo);
  const growth=new Map<string,Piece[]>();
  const noLinks:NonNullable<SharedReign["state"]>["links"]=[];
  let lastLinks=noLinks;
  let cleared=new Set<string>();
  let entrances=noLinks.flatMap(link=>link.points);
  let ownPieces:Piece[]|undefined,ownCities:City[]|undefined;
  let ownAtlas:ReturnType<typeof cityAtlas>[]=[];
  let last:{refs:unknown[];keys:string;pieces:Piece[];places:City[]}|undefined;
  return (camera:Camera,width:number,height:number,reign:SharedReign,pieces:Piece[],cities:City[],neighbors:ReturnType<typeof sharedNeighborhood>,editing:boolean,flight:Camera|null)=>{
    const atlas=Boolean(flight)||camera.zoom<.125;
    const full=!atlas&&camera.zoom>=.18;
    const bounds={left:camera.x-width/2/camera.zoom,right:camera.x+width/2/camera.zoom,
      top:camera.y-height/2/camera.zoom,bottom:camera.y+height/2/camera.zoom};
    const nearby=flight?[]:sharedViewRegions(camera,width,height);
    if(!flight)reign.watch(nearby);
    const regions=reign.regions;
    const links=reign.state?.links??noLinks;
    if(lastLinks!==links){
      lastLinks=links;entrances=links.flatMap(link=>[link.points[0],link.points.at(-1)!]);
      cleared=new Set(links.flatMap(link=>link.points.map(point=>Math.floor(point.x)+","+Math.floor(point.y))));
    }
    const all=[...cities,...neighbors.map(realm=>realm.city)];
    if(ownPieces!==pieces||ownCities!==cities){
      ownPieces=pieces;ownCities=cities;ownAtlas=cities.map(city=>cityAtlas(city,pieces));
    }
    const detailAlpha=flight?0:Math.max(0,Math.min(1,(camera.zoom-.18)/.10));
    const fading=1-detailAlpha;
    const summaries=[
      ...cities.map((city,i)=>({city,atlas:ownAtlas[i],opacity:fading})),
      ...neighbors.map(({city,atlas})=>({city,atlas,opacity:regions?.[Math.floor(city.center.x/REGION_SIZE)+","+Math.floor(city.center.y/REGION_SIZE)]?fading:1})),
    ].filter(item=>item.opacity>0&&cityInView(item.city,bounds));
    const signature=nearby.join(",");
    const refs=[regions,pieces,cities,neighbors,atlas,full,links];
    if(!last||last.keys!==signature||refs.some((ref,index)=>ref!==last!.refs[index])){
      const selected:Piece[]=[];
      const places=full?all.filter(city=>cityInView(city,bounds,720)):[];
      if(!atlas){
        const wanted=new Set(nearby);
        for(const id of nearby) {
          let trees=growth.get(id);
          if(!trees){
            const [x,y]=id.split(",").map(Number);
            trees=geo.naturalInRegion(x,y);
            if(growth.size>=120)growth.delete(growth.keys().next().value!);
            growth.set(id,trees);
          }
          selected.push(...trees.filter(tree=>(full||geo.unit(tree.x,tree.y,19)<.19)&&
            !cleared.has(Math.floor(tree.x)+","+Math.floor(tree.y))&&
            !all.some(city=>Math.hypot(tree.x-city.wall.x,tree.y-city.wall.y)<city.wall.radius+.7)));
          for(const [slot,list] of Object.entries(regions?.[id]?.pieces??{}))if(Number(slot)!==reign.state?.slot)
            selected.push(...(full?list:list.filter(piece=>piece.kind==="citadel"||piece.kind==="hall"||piece.kind==="mill")));
        }
        for(const piece of pieces){
          if(!wanted.has(Math.floor(piece.x/REGION_SIZE)+","+Math.floor(piece.y/REGION_SIZE)))continue;
          if(full||piece.kind==="citadel"||piece.kind==="hall"||piece.kind==="mill")selected.push(piece);
        }
      }
      last={refs,keys:signature,pieces:selected,places};
    }
    return {pieces:last.pieces,places:last.places, options:{
      objectExtent:sharedExtent,
      entrances:entrances.length?entrances:undefined,
      gridPlaces:editing?cities:undefined,
      waterAt:(x:number,y:number)=>geo.wet(x,y),
      tiles:full,objectAlpha:full?detailAlpha:0,
      terrain:(ctx:CanvasRenderingContext2D,area:typeof bounds,pixels:number,texture:CanvasPattern|null)=>ground(ctx,area,0,false,pixels,{
        cities:summaries,links,texture:flight?undefined:texture,
      }),
    }};
  };
}
