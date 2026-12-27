import { HALF_HEIGHT, HALF_WIDTH, project, type Luxury } from "../prototype/valley";
import { bridgeOutlineContains, drawPaintedBridge } from "../prototype/modularBridge";
import { curveSamples as sampleStreet, streetRadius, type UrbanStroke } from "../prototype/urbanCurves";
import type { RoadMaterial } from "../prototype/territorialRoads";
import { lakeEdge, type ValleyLake } from "../prototype/sharedValleyWater";
import { seedHash, woodlandField, type valleyLandscape } from "../prototype/valleyGeography";
import type { urbanCourts } from "./tecidoUrbano";

export type Point = {x:number;y:number};
type TerritorialPath = {points:Point[];width:number;material:RoadMaterial;arrivals?:Point[][]};
export type Item = {x:number;y:number;w:number;d:number;kind:string;turn:number;natural:boolean;model:string;rank:number;art?:string;lot?:Point;opacity?:number;surface?:boolean;
  bridgeLuxury?:Luxury;scenery?:boolean;field?:{alongX:boolean;green:boolean};visualScale?:number;spriteWidth?:number;spriteView?:{asset:string;anchor:Point;widthInLots:number;framing?:"trimmed";mirror?:true}};
export type DistrictGround = {color:string;edge:Path2D;core:Path2D};
export type World = {size:number;seed?:string;banks:number[][];bankStart?:number;lake:{x:number;y:number;rx:number;ry:number};lakes?:ValleyLake[];districtGround?:DistrictGround[];
  landscape?:ReturnType<typeof valleyLandscape>};
export type View = {x:number;y:number;zoom:number;width:number;height:number;moving?:boolean};
export type SpriteBounds = readonly [number,number,number,number];
export type Sprite = {image:HTMLImageElement;hitMask?:Uint8Array;rect:SpriteBounds};
type SpriteStamp = {item:Item;sprite:Sprite;x:number;y:number;w:number;h:number;mirror:boolean;sheet:boolean};
type Stamp = SpriteStamp | {item:Item;bridge:ReturnType<typeof drawPaintedBridge>};

const art = "/prototype/art/";
const materials = "/lab-maquete-3d/materials/";
const sheet = (key:string)=>"/comparacao-vila/sprites/"+key+".webp";
const legacy: Record<string,string[]> = {
  house:["house-prosperous-0","house-prosperous-1"],
  hall:["hall-prosperous-0","hall-prosperous-1"],
  forge:["forge-prosperous-0","forge-prosperous-1"],
  market:["market-luxury-noble-front","market-luxury-noble-rear"],
  garden:["garden-luxury-noble-front"], fountain:["fountain-luxury-noble-front"],
  plaza:["plaza-luxury-noble-front"], crop:["crop-luxury-noble-front"],
  tree:["environment/env-oak","environment/env-willow"], conifers:["environment/env-pine"],
  flowers:["flowers"], shrub:["environment/env-shrub"], outcrop:["environment/env-rock"], rock:["environment/env-rock"],
  "stone-bridge":["stone-bridge-luxury-noble-front"], bridge:["stone-bridge"],
  citadel:["citadel-luxury-rustic"], granary:["granary-luxury-rustic-front"],
};
const artUrl=(file:string)=>art+file+".webp";
export const bakedFamily=(kind:string)=>kind==="townhouse"?"azul":kind==="tavern"?"estalagem":undefined;
const flat = (item:Item)=>item.model==="Solo";
const residentialFrontage=new Set(["house","townhouse","noblehouse"]);

async function image(url:string) {
  const img=new Image();
  img.src=url;
  await img.decode();
  return img;
}

export type RegionalSpriteSample = {url:string;started:number;ready:number;decodeMs:number;readbackMs:number;maskMs:number;pixels:number};
export type PaintedLayer = "ground"|"terrainBase"|"water"|"verges"|"courtCache"|"courtPaint"|"roads"|"territorialRoads"|"pavement"|"objects";
export const worldOverviewZoom=.23;
const closeGroundZoom=.48;
// Adjacent depth colors composited in pairs for the short camera-motion pass.
const motionWaterDepth=["#3d827f8f","#28627095","#184a5eac","#10354779"];
type ReadSpriteObserver=(sample:RegionalSpriteSample)=>void;

function readAlpha(img:HTMLImageElement,observe?: (readbackMs:number,maskMs:number)=>void) {
  const decoded=observe?performance.now():0;
  const canvas=document.createElement("canvas");
  canvas.width=img.width;canvas.height=img.height;
  const ctx=canvas.getContext("2d",{willReadFrequently:true})!;
  ctx.drawImage(img,0,0);
  const data=ctx.getImageData(0,0,img.width,img.height).data;
  const readback=observe?performance.now():0;
  const hitMask=new Uint8Array(Math.ceil(img.width*img.height/8));
  let l=img.width,t=img.height,r=0,b=0;
  for(let y=0;y<img.height;y++)for(let x=0;x<img.width;x++){
    const i=y*img.width+x;
    const alpha=data[i*4+3];
    if(alpha>70)hitMask[i>>>3]|=1<<(i&7);
    if(alpha>32){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x+1);b=Math.max(b,y+1);}
  }
  const ready=observe?performance.now():0;
  canvas.width=0;
  observe?.(readback-decoded,ready-readback);
  return {hitMask,rect:[l,t,r-l,b-t] as const};
}

async function readSprite(url:string,observe?:ReadSpriteObserver,bounds?:SpriteBounds):Promise<Sprite> {
  const started=observe?performance.now():0;
  const img=await image(url);
  const decoded=observe?performance.now():0;
  let readbackMs=0,maskMs=0;
  const valid=bounds&&bounds[0]+bounds[2]<=img.width&&bounds[1]+bounds[3]<=img.height;
  const sprite:Sprite=valid?{image:img,rect:bounds}:{image:img,...readAlpha(img,observe?(readback,mask)=>{
    readbackMs=readback;maskMs=mask;
  }:undefined)};
  observe?.({url,started,ready:performance.now(),decodeMs:decoded-started,readbackMs,maskMs,
    pixels:img.width*img.height});
  return sprite;
}

export async function loadPalette(kinds:string[]) {
  const urls=new Set(kinds.flatMap(kind=>{
    const family=bakedFamily(kind);
    return family?[0,1,2,3].map(turn=>sheet(family+"-"+turn)):(legacy[kind]??["house-prosperous-0"]).map(artUrl);
  }));
  const images=new Map<string,Sprite>();
  const [,grass,paving,silt,flow,dirt]=await Promise.all([
    Promise.all([...urls].map(async url=>images.set(url,await readSprite(url)))),
    image(materials+"cais-solo.webp"),image(materials+"bairro-pavimento.webp"),
    image(materials+"bairro-margem.webp"),image(materials+"water.png"),image(artUrl("environment/env-soil")),
  ]);
  return {images,grass,paving,silt,flow,dirt};
}
type Palette=Awaited<ReturnType<typeof loadPalette>>;
export function spriteCacheStats(palette:Palette){
  let hitMaskBytes=0,previousMaskBytes=0;
  for(const sprite of palette.images.values()){
    hitMaskBytes+=sprite.hitMask?.byteLength??0;
    previousMaskBytes+=sprite.image.width*sprite.image.height;
  }
  return {count:palette.images.size,hitMaskBytes,previousMaskBytes};
}
export const spriteUnits=HALF_WIDTH*Math.SQRT2;
export const lowPlantSpriteWidth=48;
export const treeSpriteWidth=85;
export const naturalSpriteAnchor=.87;

export function appearance(item:Item,palette:Palette) {
  const family=!item.art&&bakedFamily(item.kind);
  const artSet=legacy[item.kind]??["house-prosperous-0"];
  const orient=item.turn%4;
  const url=item.spriteView?.asset||item.art||(family?sheet(family+"-"+orient):artUrl(artSet[Math.floor(orient/2)%artSet.length]));
  const sprite=palette.images.get(url)??palette.images.get(artUrl("house-prosperous-0"))!;
  const [,,sw,sh]=sprite.rect;
  const squareSprite=Boolean((item.spriteView&&item.spriteView.framing!=="trimmed")||family);
  const bridge=item.model==="Ponte";
  const nature=["Carvalho","Espinheiro","Arbusto","Rocha","Flores"].includes(item.model);
  const magnitude=bridge?(item.w+item.d)*36: nature ?
    (item.model==="Carvalho"||item.model==="Espinheiro"?treeSpriteWidth:lowPlantSpriteWidth):Math.max(62,(item.w+item.d)*31);
  const width=(item.spriteView?item.spriteView.widthInLots*spriteUnits:family?2.15*spriteUnits:item.spriteWidth??magnitude)*(item.visualScale??1);
  const height=squareSprite?width:width*sh/sw;
  const anchor=item.spriteView?.anchor.y??(squareSprite?.62:bridge?.64:nature?naturalSpriteAnchor:.80);
  const mirror=item.spriteView?Boolean(item.spriteView.mirror):bridge?orient%2===0:!squareSprite&&orient%2===1;
  return {url,sprite,width,height,anchor,mirror,family:squareSprite};
}

export function regionalPalette(palette:Palette,onChange:()=>void,observe?:ReadSpriteObserver,bounds?:ReadonlyMap<string,SpriteBounds>) {
  const staticArt=new Set(palette.images.keys());
  const pending=new Set<string>();
  const failed=new Set<string>();
  return (visible:Item[],view:View)=>{
    const priorities=new Map<string,number>();
    for(const item of visible){
      const url=item.spriteView?.asset??item.art;
      if(!url)continue;
      const position=screen(center(item),view);
      const distance=(position.x-view.width*.5)**2+(position.y-view.height*.56)**2;
      if(distance<(priorities.get(url)??Infinity))priorities.set(url,distance);
    }
    // Keep nearby decoded surfaces and release faraway art as the camera travels.
    if(palette.images.size>staticArt.size+56){
      for(const key of palette.images.keys())if(!staticArt.has(key)&&!priorities.has(key))palette.images.delete(key);
    }
    const missing=[...priorities].filter(([url])=>!palette.images.has(url)&&!pending.has(url)&&!failed.has(url));
    const capacity=6-pending.size;
    if(capacity<=0)return;
    for(const [url] of missing.sort((a,b)=>a[1]-b[1]).slice(0,capacity)){
      pending.add(url);
      void readSprite(url,observe,bounds?.get(url)).then(sprite=>palette.images.set(url,sprite),()=>failed.add(url))
        .finally(()=>{pending.delete(url);onChange();});
    }
  };
}

export function visibleItems(items:Item[],view:View,padding=240) {
  return items.filter(item=>{
    const at=screen(center(item),view);
    const reach=Math.max(padding,(item.w+item.d)*38*view.zoom);
    return at.x>=-reach&&at.x<=view.width+reach&&at.y>=-reach&&at.y<=view.height+reach;
  });
}

export function packHybridAtlas(palette:Palette) {
  const atlas=document.createElement("canvas");
  const tile=256, columns=8;
  atlas.width=tile*columns;
  atlas.height=Math.ceil(palette.images.size/columns)*tile;
  const canvas=atlas.getContext("2d")!;
  const regions=new Map<string,number[]>();
  [...palette.images].forEach(([url,sprite],i)=>{
    const x=(i%columns)*tile+2,y=Math.floor(i/columns)*tile+2;
    const [sx,sy,sw,sh]=url.startsWith("/comparacao-vila/")?[0,0,sprite.image.width,sprite.image.height]:sprite.rect;
    const scale=(tile-4)/Math.max(sw,sh);
    const w=Math.round(sw*scale),h=Math.round(sh*scale);
    canvas.drawImage(sprite.image,sx,sy,sw,sh,x,y,w,h);
    if(url.includes("/environment/")){
      const cutout=canvas.getImageData(x,y,w,h);
      const pixels=cutout.data;
      for(let index=0;index<pixels.length;index+=4){
        const r=pixels[index],g=pixels[index+1],b=pixels[index+2],a=pixels[index+3];
        if(a>3&&a<240&&Math.min(r,g,b)>144){
          const rim=1-a/255;
          pixels[index]=r*(1-rim*.62);
          pixels[index+1]=g*(1-rim*.50);
          pixels[index+2]=b*(1-rim*.74);
        }
      }
      canvas.putImageData(cutout,x,y);
    }
    regions.set(url,[x,y,w,h]);
  });
  return {regions,webp:atlas.toDataURL("image/webp",.93).split(",")[1]};
}

export function screen(p:Point,view:View) {
  const q=project(p.x,p.y);
  return {x:view.width*.5+(q.x-view.x)*view.zoom,y:view.height*.5+(q.y-view.y)*view.zoom};
}
export function toWorld(p:Point,view:View) {
  const x=((p.x-view.width*.5)/view.zoom+view.x)/HALF_WIDTH;
  const y=((p.y-view.height*.5)/view.zoom+view.y)/HALF_HEIGHT;
  return {x:(y+x)*.5,y:(y-x)*.5};
}
export function bankAt(world:World,y:number) {
  const fraction=Math.min(world.banks.length-1,Math.max(0,(y-(world.bankStart??0))*2));
  const a=world.banks[Math.floor(fraction)],b=world.banks[Math.ceil(fraction)];
  return a.map((edge,i)=>edge+(b[i]-edge)*(fraction%1));
}
export const center=(piece:Item)=>({x:piece.x+piece.w*.5,y:piece.y+piece.d*.5});

export function footprintPath(view:View,item:Item) {
  const path=new Path2D();
  [[0,0],[item.w,0],[item.w,item.d],[0,item.d]].forEach(([dx,dy],i)=>{
    const at=screen({x:item.x+dx,y:item.y+dy},view);
    if(i)path.lineTo(at.x,at.y);else path.moveTo(at.x,at.y);
  });
  path.closePath();
  return path;
}

export function curve(points:Point[],view:View) {
  return tracedLine(curveSamples(points).map(point=>screen(point,view)));
}

export function tracedLine(points:Point[]) {
  const path=new Path2D();
  points.forEach((p,i)=>i?path.lineTo(p.x,p.y):path.moveTo(p.x,p.y));
  return path;
}

const pathOutlines=new WeakMap<Point[],Map<number,Path2D>>();
const pathBounds=new WeakMap<Point[],{left:number;right:number;top:number;bottom:number}>();
function pathInView(points:Point[],view:View){
  let bounds=pathBounds.get(points);
  if(!bounds){
    bounds={left:Infinity,right:-Infinity,top:Infinity,bottom:-Infinity};
    for(const point of points){
      const p=project(point.x,point.y);
      bounds.left=Math.min(bounds.left,p.x);bounds.right=Math.max(bounds.right,p.x);
      bounds.top=Math.min(bounds.top,p.y);bounds.bottom=Math.max(bounds.bottom,p.y);
    }
    pathBounds.set(points,bounds);
  }
  const pad=100;
  return bounds.right>=view.x-(view.width*.5+pad)/view.zoom&&bounds.left<=view.x+(view.width*.5+pad)/view.zoom&&
    bounds.bottom>=view.y-(view.height*.5+pad)/view.zoom&&bounds.top<=view.y+(view.height*.5+pad)/view.zoom;
}
function pathOutline(samples:Point[],view:View,radius:number){
  let widths=pathOutlines.get(samples);
  if(!widths){
    widths=new Map();
    pathOutlines.set(samples,widths);
  }
  let world=widths.get(radius);
  if(!world){
    world=new Path2D();
    for(const point of samples){
      world.moveTo(point.x+radius,point.y);
      world.arc(point.x,point.y,radius,0,Math.PI*2);
      world.closePath();
    }
    widths.set(radius,world);
  }
  const origin=screen({x:0,y:0},view);
  const projected=new Path2D();
  projected.addPath(world,new DOMMatrix([HALF_WIDTH*view.zoom,HALF_HEIGHT*view.zoom,
    -HALF_WIDTH*view.zoom,HALF_HEIGHT*view.zoom,origin.x,origin.y]));
  return projected;
}

const roadRibbons=new WeakMap<Point[],Map<number,Path2D>>();
function roadRibbon(points:Point[],radius:number,projection:DOMMatrix){
  let layers=roadRibbons.get(points);
  if(!layers){layers=new Map();roadRibbons.set(points,layers);}
  let path=layers.get(radius);
  if(!path){
    path=new Path2D();
    const left:Point[]=[],right:Point[]=[];
    let distance=0;
    for(const [i,p] of points.entries()){
      const a=points[Math.max(0,i-3)],b=points[Math.min(points.length-1,i+3)];
      const length=Math.hypot(b.x-a.x,b.y-a.y)||1;
      if(i)distance+=Math.hypot(p.x-points[i-1].x,p.y-points[i-1].y);
      const terminal=Math.min(i,points.length-1-i);
      const width=radius*(1+.1*Math.sin(distance*1.19)+.045*Math.sin(distance*4.31)+.28*Math.exp(-terminal/11));
      const dx=(a.y-b.y)*width/length,dy=(b.x-a.x)*width/length;
      left.push({x:p.x+dx,y:p.y+dy});right.push({x:p.x-dx,y:p.y-dy});
    }
    [...left,...right.reverse()].forEach((p,i)=>i?path!.lineTo(p.x,p.y):path!.moveTo(p.x,p.y));
    path.closePath();
    layers.set(radius,path);
  }
  const projected=new Path2D();
  projected.addPath(path,projection);
  return projected;
}

const streetSamples=new WeakMap<Point[],Point[]>();
export function streetOutline(points:Point[],view:View,radius=streetRadius){
  let samples=streetSamples.get(points);
  if(!samples){samples=sampleStreet(points);streetSamples.set(points,samples);}
  return pathOutline(samples,view,radius);
}

export function curveSamples(points:Point[]) {
  if(points.length<3)return points;
  const steps=[points[0]];
  let start=steps[0];
  for(let i=1;i<points.length-1;i++){
    const mid=points[i],next=points[i+1];
    const end={x:(mid.x+next.x)*.5,y:(mid.y+next.y)*.5};
    const count=Math.max(2,Math.ceil((Math.hypot(mid.x-start.x,mid.y-start.y)+Math.hypot(end.x-mid.x,end.y-mid.y))/.12));
    for(let j=1;j<=count;j++){
      const t=j/count,q=1-t;
      steps.push({x:q*q*start.x+2*t*q*mid.x+t*t*end.x,y:q*q*start.y+2*t*q*mid.y+t*t*end.y});
    }
    start=end;
  }
  steps.push(points.at(-1)!);
  return steps;
}

type WaterPaths={floodplain:Path2D;edge:Path2D;water:Path2D;shelf:Path2D;deep:Path2D;sandbars:Path2D[];depth:Path2D[];banks:BankCuts};
const reliefByWorld=new WeakMap<World,WaterPaths>();
const legacyWaterByWorld=new WeakMap<World,WaterPaths>();
type BankCuts={slope:Path2D;crest:Path2D;under:Path2D};

function cutBanks(world:World):BankCuts{
  const result={slope:new Path2D(),crest:new Path2D(),under:new Path2D()};
  const phase=seedHash((world.seed??"vale")+"/banks")/4294967296*Math.PI*2;
  const strip=(path:Path2D,side:number,first:number,last:number,start:number,end:number,profile:(row:number)=>number)=>{
    const at=(row:number,reach:number)=>{
      const x=world.banks[row][side]+(side?1:-1)*reach*profile(row);
      return [x,row/2+(world.bankStart??0)] as const;
    };
    path.moveTo(...at(first,start));
    for(let row=first+1;row<=last;row++)path.lineTo(...at(row,start));
    for(let row=last;row>=first;row--)path.lineTo(...at(row,end));
    path.closePath();
  };
  for(const side of [0,1]){
    for(let row=3;row<world.banks.length-12;row+=10){
      const bank=world.banks[row][side],y=row/2+(world.bankStart??0);
      if(y<0||y>world.size)continue;
      const land=side?1:-1;
      const cover=world.landscape?.canopy(bank+land*2,y)??.48;
      const bend=Math.abs(world.banks[row-3][side]+world.banks[row+3][side]-2*bank);
      if(bend<.22&&Math.sin(row*.18+phase+side)<.22)continue;
      const width=.38+Math.min(.85,bend*1.2)+cover*.29;
      const profile=(r:number)=>Math.sin(Math.PI*(r-row)/10)**.62;
      strip(result.slope,side,row,row+10,.13,width+.17,profile);
      strip(result.crest,side,row,row+10,width*.77,width+.24,profile);
      strip(result.under,side,row,row+10,.11,.39+width*.18,profile);
    }
  }
  return result;
}
function waterPaths(world:World,finishedGround:boolean):WaterPaths{
  const cache=finishedGround?reliefByWorld:legacyWaterByWorld;
  const existing=cache.get(world);
  if(existing)return existing;
  const floodplain=new Path2D(),edge=new Path2D(),water=new Path2D(),shelf=new Path2D(),deep=new Path2D();
  const sandbars=[new Path2D(),new Path2D(),new Path2D()];
  const depthBands=finishedGround?Array.from({length:7},(_,i)=>[new Path2D(),-.06-i*.12] as const):[];
  const bankLayers=finishedGround?[[floodplain,1.18],[edge,.50],[water,.07],...depthBands] as const:
    [[edge,.50],[water,.07],[shelf,-.15],[deep,-.32]] as const;
  const last=world.banks.length-1;
  const bankStart=world.bankStart??0;
  // Continue the end tangents outside the playable map to avoid a visible cap.
  const margin=finishedGround?1024:0;
  for(const [path,reach] of bankLayers){
    for(const side of [0,1]){
      const extended=margin>0;
      const count=world.banks.length+(extended?2:0);
      const indexAt=(i:number)=>{
        const order=side?count-1-i:i;
        if(!extended)return order;
        if(order===0)return -margin;
        if(order===count-1)return last+margin;
        return order-1;
      };
      const bank=(row:number)=>{
        const edgeIndex=Math.max(0,Math.min(last,row));
        const neighbor=edgeIndex===0?1:last-1;
        const value=(index:number)=>bankStart?(world.banks[index][0]+world.banks[index][1])*.5:world.banks[index][side];
        const slope=row===edgeIndex?0:(value(edgeIndex)-value(neighbor))/(edgeIndex-neighbor);
        const continuation=world.banks[edgeIndex][side]+Math.max(-.16,Math.min(.16,slope))*(row-edgeIndex);
        const depthVariation=finishedGround&&reach<0
          ? reach*(Math.sin(row*.21+side*2.1)*.24+Math.sin(row*.092+side*3.8)*.45) : 0;
        const floodVariation=path===floodplain?.34*Math.sin(row*.26+side*5)+.19*Math.cos(row*.15):0;
        return continuation+(reach+depthVariation+floodVariation+Math.sin(row*.43+side*1.7)*.13+Math.sin(row*.97+side)*.06)*(side?1:-1);
      };
      for(let i=0;i<count;i++){
        const index=indexAt(i);
        const point={x:bank(index),y:index/2+bankStart};
        if(!i&&!side){path.moveTo(point.x,point.y);continue;}
        if(i>0&&i<count-1&&index>0&&index<last){
          const nextIndex=index+(side?-1:1);
          const next={x:bank(nextIndex),y:nextIndex/2+bankStart};
          path.quadraticCurveTo(point.x,point.y,(point.x+next.x)*.5,(point.y+next.y)*.5);
        }else path.lineTo(point.x,point.y);
      }
    }
    path.closePath();
    for(const lake of world.lakes??[{...world.lake,phase:0,ragged:0}]){
      for(let i=0;i<=64;i++){
        const t=i*Math.PI/32,edge=lakeEdge(lake,t);
        const x=lake.x+Math.cos(t)*(lake.rx*edge+reach),y=lake.y+Math.sin(t)*(lake.ry*edge+reach);
        if(i)path.lineTo(x,y);else path.moveTo(x,y);
      }
      path.closePath();
    }
  }
  if(finishedGround){
    const phase=seedHash(world.seed??"vale")/4294967296*Math.PI*2;
    for(const side of [0,1]){
      const direction=side===0?1:-1;
      for(let row=8;row<last-8;row+=12){
        const bend=world.banks[row-5][side]+world.banks[row+5][side]-2*world.banks[row][side];
        if(direction*bend<=.08||Math.sin(row*.23+phase+side)<-.2)continue;
        const span=Math.min(.94,Math.abs(bend)*1.48);
        for(const [layer,bar] of sandbars.entries()){
          const radius=6-layer;
          bar.moveTo(world.banks[row-radius][side],(row-radius)/2+bankStart);
          for(let d=-radius;d<=radius;d++){
            const currentRow=row+d, profile=Math.cos(d/radius*Math.PI*.5)**2;
            bar.lineTo(world.banks[currentRow][side]+direction*span*(1-layer*.26)*profile,currentRow/2+bankStart);
          }
          for(let d=radius;d>=-radius;d--){
            const currentRow=row+d;
            bar.lineTo(world.banks[currentRow][side]-direction*.12,currentRow/2+bankStart);
          }
          bar.closePath();
        }
      }
    }
  }
  const relief={floodplain,edge,water,shelf,deep,sandbars,depth:depthBands.map(([path])=>path),banks:cutBanks(world)};
  cache.set(world,relief);
  return relief;
}

function mapPatterns(ctx:CanvasRenderingContext2D,palette:Palette){
  return {
    grass:ctx.createPattern(palette.grass,"repeat")!,
    pavers:ctx.createPattern(palette.paving,"repeat")!,
    silt:ctx.createPattern(palette.silt,"repeat")!,
    flow:ctx.createPattern(palette.flow,"repeat")!,
    dirt:ctx.createPattern(palette.dirt,"repeat")!,
  };
}
const patternsByContext=new WeakMap<CanvasRenderingContext2D,{palette:Palette;patterns:ReturnType<typeof mapPatterns>}>();

export function paint(ctx:CanvasRenderingContext2D,view:View,world:World,items:Item[],paths:Point[][],palette:Palette,
  streets:UrbanStroke[]=[],editingFocus?:Point,territorial:TerritorialPath[] = [],finishedGround=false,
  visibleCourts?:(items:Item[])=>ReturnType<typeof urbanCourts>,measure?:(layer:PaintedLayer,ms:number)=>void,cacheVerges=false,rectangularEarth=false,
  drawLots?:()=>void) {
  const groundStart=measure?performance.now():0;
  let layerStart=groundStart;
  const finish=(layer:PaintedLayer)=>{
    if(!measure)return;
    const now=performance.now();
    measure(layer,now-layerStart);
    layerStart=now;
  };
  const {width,height,zoom}=view;
  const moving=finishedGround&&view.moving;
  let cached=patternsByContext.get(ctx);
  if(cached?.palette!==palette){
    cached={palette,patterns:mapPatterns(ctx,palette)};
    patternsByContext.set(ctx,cached);
  }
  const {grass,pavers,silt,flow,dirt}=cached.patterns;
  const origin=screen({x:0,y:0},view);
  for(const [pattern,img,reach] of [[grass,palette.grass,finishedGround?7.4:6],[pavers,palette.paving,finishedGround?1.68:2.8],[silt,palette.silt,3.5],[flow,palette.flow,4.5],[dirt,palette.dirt,4.4]] as const){
    pattern.setTransform(new DOMMatrix([HALF_WIDTH*zoom*reach/img.width,HALF_HEIGHT*zoom*reach/img.width,
      -HALF_WIDTH*zoom*reach/img.height,HALF_HEIGHT*zoom*reach/img.height,origin.x,origin.y]));
  }
  const paintedValley=finishedGround?world.landscape:undefined;
  if(finishedGround){
    ctx.fillStyle=paintedValley?"#72834f":"#6e814e";
    ctx.fillRect(0,0,width,height);
    ctx.globalAlpha=Math.min(.25,.09+zoom*.11);
    ctx.fillStyle=grass;
    ctx.fillRect(0,0,width,height);
    ctx.globalAlpha=1;
  }else{
    ctx.fillStyle=grass;
    ctx.fillRect(0,0,width,height);
    ctx.fillStyle="#607b42a6";
    ctx.fillRect(0,0,width,height);
  }
  const middle=toWorld({x:width*.5,y:height*.5},view);
  const overview=Boolean(world.lakes)&&zoom<worldOverviewZoom;
  const step=overview?20:paintedValley?8:6,span=overview?100:paintedValley?16:12;
  const phase=world.lakes?seedHash(world.seed??"vale")/4294967296*2*Math.PI:0;
  const startX=Math.floor(middle.x/step)*step,startY=Math.floor(middle.y/step)*step;
  for(let y=startY-span;y<=(overview?startY+span:middle.y+span+2);y+=step){
    for(let x=startX-span;x<=(overview?startX+span:middle.x+span+2);x+=step){
      const weight=Math.sin(x*1.7+y*3.1);
      const p=screen({x:x+weight*2,y:y+Math.sin(y+x)*2},view);
      const reach=(98+Math.abs(weight)*84)*zoom*(overview?4.4:paintedValley?1.28:1);
      if(p.x+reach<0||p.x-reach>width||p.y+reach<0||p.y-reach>height)continue;
      const cover=paintedValley?.canopy(x,y)??(world.lakes?woodlandField(x,y,phase):.45);
      const color=paintedValley?
        (cover>.57?"#32564279":cover<.38?"#c5bb7958":"#81965836"):
        overview?(cover>.57?"#254b365f":cover<.35?"#c9b66d4d":"#7389573d"):weight>0?"#b6ab6745":"#28454063";
      const shade=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,reach);
      shade.addColorStop(0,color);shade.addColorStop(1,"#0000");
      ctx.fillStyle=shade;ctx.fillRect(p.x-reach,p.y-reach,reach*2,reach*2);
    }
  }
  if(world.landscape)drawLandmarks(ctx,view,world.landscape);
  finish("terrainBase");
  const fromWorld=(path:Path2D)=>{
    const projected=new Path2D();
    projected.addPath(path,groundProjection);
    return projected;
  };
  const groundProjection=new DOMMatrix([HALF_WIDTH*zoom,HALF_HEIGHT*zoom,-HALF_WIDTH*zoom,HALF_HEIGHT*zoom,origin.x,origin.y]);
  const channels=waterPaths(world,finishedGround);
  const edge=fromWorld(channels.edge),water=fromWorld(channels.water);
  if(finishedGround&&world.districtGround&&zoom>=.23){
    ctx.save();
    const land=new Path2D();
    land.rect(0,0,width,height);
    land.addPath(fromWorld(channels.floodplain));
    ctx.clip(land,"evenodd");
    ctx.transform(groundProjection.a,groundProjection.b,groundProjection.c,groundProjection.d,groundProjection.e,groundProjection.f);
    for(const district of world.districtGround){
      ctx.fillStyle=district.color;
      ctx.globalAlpha=.15;
      ctx.fill(district.edge);
      ctx.globalAlpha=.28;
      ctx.fill(district.core);
    }
    ctx.restore();
  }
  if(finishedGround&&zoom>=.29){
    ctx.fillStyle="#87976449";
    ctx.fill(fromWorld(channels.floodplain));
  }
  ctx.globalAlpha=finishedGround?.55:.66;ctx.fillStyle=silt;ctx.fill(edge);ctx.globalAlpha=1;
  if(finishedGround){
    ctx.fillStyle="#7583628f";
    ctx.fill(edge);
    if(world.landscape&&zoom>=.36){
      for(const [path,color] of [[channels.banks.slope,"#97815f87"],[channels.banks.under,"#493b2d75"],[channels.banks.crest,"#d4c38b80"]] as const){
        ctx.fillStyle=color;
        ctx.fill(fromWorld(path));
      }
    }
    ctx.fillStyle="#a1b195";
    ctx.fill(water);
  }
  ctx.fillStyle=finishedGround?"#579384b3":"#43887eac";ctx.fill(water);
  if(!finishedGround){ctx.fillStyle="#357b7b67";ctx.fill(fromWorld(channels.shelf));}
  const current=ctx.createLinearGradient(width*.75,0,width*.35,height);
  current.addColorStop(0,finishedGround?"#317982bc":"#327881cf");
  current.addColorStop(.55,finishedGround?"#265b6cc7":"#215e6edd");
  current.addColorStop(1,"#193d53e9");
  if(finishedGround){
    const depths=["#44877953","#397f8259","#30717b55","#24596a60","#1d52666b","#16465970","#10354779"];
    ctx.save();ctx.clip(water);
    ctx.transform(groundProjection.a,groundProjection.b,groundProjection.c,groundProjection.d,groundProjection.e,groundProjection.f);
    for(let i=0;i<channels.depth.length;i+=moving?2:1){
      ctx.fillStyle=moving?motionWaterDepth[i/2]:depths[i];
      ctx.fill(channels.depth[i]);
    }
    ctx.fillStyle="#c3c39236";
    for(const bar of channels.sandbars)ctx.fill(bar);
    ctx.restore();
  }else{ctx.fillStyle=current;ctx.fill(fromWorld(channels.deep));}
  ctx.save();ctx.clip(water);
  ctx.globalAlpha=finishedGround ? .12 : .25;ctx.fillStyle=flow;ctx.fillRect(0,0,width,height);ctx.globalAlpha=1;
  if(finishedGround){
    if(!moving)drawRiverDetails(ctx,view,world);
    drawBridgeShadows(ctx,view,items);
  }
  ctx.strokeStyle="#cbe7db55";ctx.lineWidth=1.1*zoom;
  for(let i=0;i<(finishedGround?0:175);i++){
    const y=i*.39,x=bankAt(world,y)[0]+.43+(.5+.5*Math.sin(i*33.1))*1.28;
    const a=screen({x,y},view),b=screen({x:x+.08,y:y+.20+(i%6)*.08},view);
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.quadraticCurveTo(b.x+2,b.y+1,b.x,b.y);ctx.stroke();
  }
  ctx.restore();
  finish("water");
  if(finishedGround){
    if(!overview&&!moving)drawBankGrowth(ctx,view,world,items);
    if(world.lakes&&zoom>=.25)lakeShore(ctx,view,world.lakes);
  }
  ctx.lineJoin="round";ctx.lineCap="round";
  const flatItems=items.filter(item=>flat(item)&&item.kind!=="grass");
  const figures=items.filter(item=>!item.field&&!flat(item)&&(finishedGround||!item.scenery))
    .sort((a,b)=>a.x+a.y+(a.w+a.d)*.5-b.x-b.y-(b.w+b.d)*.5);
  // A draft must stay visible even above trees that will be cleared on confirmation.
  if(editingFocus){
    const draft=figures.findIndex(item=>item.scenery&&item.opacity!==undefined&&item.lot);
    if(draft>=0)figures.push(...figures.splice(draft,1));
  }
  if(finishedGround){
    if(zoom>=.29)drawFieldStrips(ctx,view,items,moving||zoom<.38);
    if(zoom>=.36&&!moving)drawGroundEdges(ctx,view,world,water,flatItems,figures,dirt,cacheVerges);
    if(zoom>=.31||!world.lakes)drawForestFloor(ctx,view,figures,Boolean(world.lakes));
    finish("verges");
    if(visibleCourts){
      if(zoom>=.29){
        const courts=visibleCourts(figures);
        finish("courtCache");
        drawSettledGround(ctx,view,courts,pavers,dirt,rectangularEarth);
        finish("courtPaint");
      }
    }else drawUrbanCourts(ctx,view,figures,flatItems,pavers,dirt);
  }
  if(finishedGround&&zoom>=.29){
    const imperialSeat=figures.find(item=>item.kind==="citadel"&&item.rank===4);
    if(imperialSeat)drawImperialTerrace(ctx,view,imperialSeat,pavers);
  }
  if(measure){
    layerStart=performance.now();
    measure("ground",layerStart-groundStart);
  }
  if(territorial.length){
    const land=new Path2D();
    land.rect(0,0,width,height);
    for(const item of items){
      if(item.model!=="Ponte")continue;
      const lead=.32;
      land.addPath(footprintPath(view,item.w>item.d?
        {...item,x:item.x+lead,w:item.w-lead*2}:
        {...item,y:item.y+lead,d:item.d-lead*2}));
    }
    ctx.save();
    ctx.clip(land,"evenodd");
    for(const road of territorial){
      if(!pathInView(road.points,view))continue;
      const strip=(r:number)=>world.landscape?roadRibbon(road.points,r,groundProjection):pathOutline(road.points,view,r);
      if(finishedGround){
        if(zoom>=.32&&!moving&&road.arrivals){
          for(const arrival of road.arrivals){
            if(!pathInView(arrival,view))continue;
            const verge=roadRibbon(arrival,road.width*.5+.72,groundProjection);
            const gate=screen(arrival[0],view),edge=screen(arrival.at(-1)!,view);
            const shoulder=ctx.createLinearGradient(gate.x,gate.y,edge.x,edge.y);
            shoulder.addColorStop(0,"#a29a6600");
            shoulder.addColorStop(.22,"#a29a6672");
            shoulder.addColorStop(.64,"#a29a6672");
            shoulder.addColorStop(1,"#a29a6600");
            ctx.fillStyle=shoulder;
            ctx.fill(verge);
          }
        }
        const shoulder=strip(road.width*.5+.20);
        paintRoadVerge(ctx,shoulder,view.zoom);
      }
      ctx.fillStyle=finishedGround?"#8f8163":"#998560";
      ctx.fill(strip(road.width*.5+.04));
      ctx.fillStyle=road.material==="earth"||road.material==="gravel"?dirt:pavers;
      const surface=strip(road.width*.5);
      ctx.fill(surface);
      if(finishedGround&&(road.material==="earth"||road.material==="gravel")){
        ctx.fillStyle="#c3a779aa";
        ctx.fill(surface);
        if(zoom>=.29){
          ctx.fillStyle="#dbc59d31";
          ctx.fill(strip(road.width*.37));
        }
      }
    }
    ctx.restore();
  }
  const roadsStart=layerStart;
  finish("territorialRoads");
  const roadAt=new Map(flatItems.filter(item=>!item.surface).map(item=>[item.x+","+item.y,item]));
  const curved=new Set<Item>();
  const curvedEnds:Point[]=[];
  for(const street of streets){
    const mask=new Path2D();
    let visible=false;
    for(const lot of street.lots){
      const item=roadAt.get(lot.x+","+lot.y);
      if(item?.kind!==street.material)continue;
      visible=true;
      curved.add(item);
      mask.addPath(footprintPath(view,item));
    }
    if(!visible)continue;
    if(finishedGround){
      const coverage=new Set(street.lots.map(lot=>lot.x+","+lot.y));
      for(const end of [street.points[0],street.points.at(-1)]){
        if(!end)continue;
        const key=Math.floor(end.x)+","+Math.floor(end.y);
        if(coverage.has(key)&&roadAt.get(key)?.kind===street.material)curvedEnds.push(end);
      }
    }
    ctx.save();ctx.clip(mask);
    if(finishedGround&&street.material==="road"){
      paintRoadVerge(ctx,streetOutline(street.points,view,streetRadius+.09),zoom);
    }
    ctx.fillStyle=street.material==="road"?dirt:pavers;
    const lane=streetOutline(street.points,view);
    ctx.fill(lane);
    if(finishedGround&&street.material==="road"){
      ctx.fillStyle="#c3a779aa";
      ctx.fill(lane);
      ctx.fillStyle="#dbc59d31";
      ctx.fill(streetOutline(street.points,view,streetRadius*.74));
    }
    ctx.restore();
  }
  for(const item of flatItems){
    if(curved.has(item))continue;
    if(finishedGround&&item.kind==="road"&&!item.surface)continue;
    const paving=footprintPath(view,item);
    ctx.fillStyle=item.kind==="road"?dirt:pavers;
    ctx.fill(paving);
    if(item.kind==="marble"||item.kind==="inlaid-stone"){
      ctx.save();
      ctx.globalAlpha=.38;ctx.fillStyle=item.kind==="marble"?"#eee9d8":"#a88d5a";ctx.fill(paving);
      ctx.globalAlpha=.72;ctx.strokeStyle=item.kind==="marble"?"#f4eddb":"#d5b569";ctx.lineWidth=.7*zoom;ctx.stroke(paving);
      ctx.restore();
    }
  }
  if(finishedGround)drawEarthLanes(ctx,view,dirt,roadAt,curved,curvedEnds);
  for(const points of paths){
    const path=curve(points,view);
    ctx.lineWidth=25*zoom;ctx.strokeStyle="#998560";ctx.stroke(path);
    ctx.lineWidth=19*zoom;ctx.strokeStyle=pavers;ctx.stroke(path);
  }
  for(const item of figures){
    if(finishedGround||!item.art||item.rank<2||["Ponte","Carvalho","Arbusto","Espinheiro","Rocha","Flores","Cultivo"].includes(item.model))continue;
    const edge=.14+Math.min(.28,(item.w+item.d)*.035);
    ctx.fillStyle=pavers;ctx.globalAlpha=.37;
    ctx.fill(footprintPath(view,{...item,x:item.x-edge,y:item.y-edge,w:item.w+edge*2,d:item.d+edge*2}));
  }
  finish("pavement");
  if(measure)measure("roads",layerStart-roadsStart);
  ctx.globalAlpha=1;
  for(const item of figures){
    if(item.bridgeLuxury||item.scenery&&world.lakes&&zoom<.40)continue;
    const p=screen(center(item),view);
    const wooded=finishedGround&&item.natural&&["Carvalho","Espinheiro"].includes(item.model);
    const width=wooded?27*zoom*(item.visualScale??1):Math.max(9,(item.w+item.d)*15*zoom),height=width*.4;
    const x=p.x+(finishedGround?width*.26:4*zoom),y=p.y+(finishedGround?width*.15:3*zoom);
    const reach=width*1.4+2;
    if(finishedGround&&(x< -reach||x>view.width+reach||y< -reach||y>view.height+reach))continue;
    if(moving&&item.scenery)continue;
    ctx.save();
    ctx.translate(x,y);
    if(finishedGround)ctx.rotate(.27);
    ctx.scale(width*(finishedGround?1.26:1),height);
    const color=wooded?"#203827c0":"#263121a0";
    const shade=ctx.createRadialGradient(0,0,.12,0,0,1);
    shade.addColorStop(0,color);shade.addColorStop(1,"#26312100");
    ctx.fillStyle=shade;ctx.fillRect(-1,-1,2,2);
    ctx.restore();
  }
  drawLots?.();
  const stamps:Stamp[]=[];
  const focus=editingFocus?screen(editingFocus,view):undefined;
  for(const item of figures){
    if(item.bridgeLuxury){
      ctx.save();
      ctx.globalAlpha=item.opacity??1;
      const bridge=drawPaintedBridge(ctx,screen(item,view),{x:item.w,y:item.d},zoom,item.kind==="stone-bridge",item.bridgeLuxury);
      ctx.restore();
      if(!item.scenery)stamps.push({item,bridge});
      continue;
    }
    const asset=item.spriteView?.asset??item.art;
    if(asset&&!palette.images.has(asset))continue;
    const {sprite,width:baseWidth,height:baseHeight,anchor,mirror,family}=appearance(item,palette);
    const [sx,sy,sw,sh]=sprite.rect;
    const location=screen(center(item),view);
    const w=baseWidth*zoom,h=baseHeight*zoom;
    const pivot=item.spriteView?.anchor.x??.5;
    const groundBaseline=finishedGround&&(!item.spriteView||item.spriteView.framing==="trimmed")&&residentialFrontage.has(item.kind)
      ? Math.max(-6*zoom,Math.min(6*zoom,(item.w+item.d)*HALF_HEIGHT*.49*zoom-h*(1-anchor))) : 0;
    const x=location.x-w*(mirror?1-pivot:pivot),y=location.y-h*anchor+groundBaseline;
    if(x>width||x+w<0||y>height||y+h<0)continue;
    const stamp={item,sprite,x,y,w,h,mirror,sheet:family};
    const coversFocus=focus&&location.y>focus.y+3&&opaqueAt(stamp,focus);
    ctx.save();
    ctx.globalAlpha=item.opacity??(coversFocus ? .36 : 1);
    if(mirror){ctx.translate(x+w,y);ctx.scale(-1,1);}
    const atX=mirror?0:x,atY=mirror?0:y;
    if(family)ctx.drawImage(sprite.image,atX,atY,w,h);
    else ctx.drawImage(sprite.image,sx,sy,sw,sh,atX,atY,w,h);
    ctx.restore();
    if(!item.scenery)stamps.push(stamp);
  }
  const light=ctx.createRadialGradient(width*.51,height*.40,width*.12,width*.45,height*.44,width*.73);
  light.addColorStop(0,finishedGround?"#f4c47d14":"#0000");
  light.addColorStop(.58,"#0000");
  light.addColorStop(1,"#142e3380");
  ctx.fillStyle=light;ctx.fillRect(0,0,width,height);
  finish("objects");
  return stamps;
}

function drawImperialTerrace(ctx:CanvasRenderingContext2D,view:View,castle:Item,pavers:CanvasPattern){
  const {x,y,w,d}=castle;
  const platform=footprintPath(view,{...castle,x:x-.22,y:y-.26,w:w+.62,d:d+.54});
  const at=screen({x:x+w+.4,y:y+d+.28},view);
  const side=screen({x:x+w+.4,y:y-.26},view);
  const foot=screen({x:x-.22,y:y+d+.28},view);
  const drop=9*view.zoom;
  const face=(a:Point,b:Point,color:string)=>{
    ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.lineTo(b.x,b.y+drop);
    ctx.lineTo(a.x,a.y+drop);ctx.closePath();ctx.fillStyle=color;ctx.fill();
    ctx.strokeStyle="#5e523b88";ctx.lineWidth=Math.max(.65,view.zoom);
    ctx.beginPath();ctx.moveTo(a.x,a.y+drop*.55);ctx.lineTo(b.x,b.y+drop*.55);ctx.stroke();
  };
  face(foot,at,"#8d7c60");
  face(side,at,"#b9a480");
  ctx.fillStyle="#cdb991";ctx.fill(platform);
  ctx.save();ctx.globalAlpha=.57;ctx.fillStyle=pavers;ctx.fill(platform);ctx.restore();
  for(let i=3;i>=0;i--){
    const step=footprintPath(view,{...castle,x:x+w+.04+i*.16,y:y+d*.53-.15,w:.42,d:1.42-i*.08});
    ctx.fillStyle=i%2?"#b09a75":"#dbc6a0";ctx.fill(step);
  }
}

function drawLandmarks(ctx:CanvasRenderingContext2D,view:View,landscape:ReturnType<typeof valleyLandscape>){
  for(const feature of landscape.landmarks){
    const at=screen(feature,view),radius=(feature.rx+feature.ry)*28*view.zoom;
    if(at.x+radius<0||at.y+radius<0||at.x-radius>view.width||at.y-radius>view.height)continue;
    const hill=feature.kind==="hill",grove=feature.kind==="grove";
    ctx.save();
    ctx.translate(at.x,at.y);
    ctx.rotate((feature.x%3-1)*.43-.34);
    ctx.scale(radius,radius*.48);
    const wash=ctx.createRadialGradient(hill?-.3:0,hill?-.16:0,.08,0,0,1);
    wash.addColorStop(0,grove?"#233c2e98":hill?"#c6b78395":"#c6ac715e");
    wash.addColorStop(.47,grove?"#28463678":hill?"#a49d636f":"#a6a76363");
    wash.addColorStop(.76,grove?"#263f2c33":hill?"#51644944":"#a0a66539");
    wash.addColorStop(1,"#0000");
    ctx.fillStyle=wash;
    ctx.fillRect(-1,-1,2,2);
    if(hill){
      ctx.rotate(.22);
      ctx.scale(1,.58);
      const ridge=ctx.createRadialGradient(-.24,-.2,.02,-.14,-.22,.83);
      ridge.addColorStop(0,"#e8d39a71");ridge.addColorStop(.58,"#b2a06a26");ridge.addColorStop(1,"#0000");
      ctx.fillStyle=ridge;ctx.fillRect(-1,-1.2,2,2.4);
      const lee=ctx.createRadialGradient(.20,.41,.04,.18,.46,.86);
      lee.addColorStop(0,"#3146346c");
      lee.addColorStop(.55,"#3c51343b");
      lee.addColorStop(1,"#283f3400");
      ctx.fillStyle=lee;ctx.fillRect(-1,-1.2,2.2,2.7);
    }
    if(hill){
      const contour=new Path2D();
      for(let i=0;i<4;i++){
        const y=(i-1)*.14,length=Math.sqrt(Math.max(.1,1.0-3*y*y))*.56;
        const offset=Math.sin(feature.x+i*1.72)*.12;
        contour.moveTo(-length+offset,y+.07);
        contour.bezierCurveTo(-.27,y-.18,.24,y-.06,length+offset,y+.03);
      }
      ctx.lineWidth=.016;
      ctx.strokeStyle="#514d341c";
      ctx.stroke(contour);
    }
    ctx.restore();
  }
}

function drawBridgeShadows(ctx:CanvasRenderingContext2D,view:View,items:Item[]){
  for(const item of items){
    if(item.model!=="Ponte")continue;
    const p=screen(center(item),view);
    const length=Math.max(item.w,item.d)*HALF_WIDTH*view.zoom;
    ctx.save();
    ctx.translate(p.x+7*view.zoom,p.y+7*view.zoom);
    ctx.rotate((item.w>item.d?1:-1)*Math.atan2(HALF_HEIGHT,HALF_WIDTH));
    ctx.scale(length*.68,Math.max(7,12*view.zoom));
    const shade=ctx.createRadialGradient(0,0,.1,0,0,1);
    shade.addColorStop(0,"#182f36aa");
    shade.addColorStop(.58,"#182f3677");
    shade.addColorStop(1,"#182f3600");
    ctx.fillStyle=shade;
    ctx.fillRect(-1,-1,2,2);
    ctx.restore();
  }
}

function drawRiverDetails(ctx:CanvasRenderingContext2D,view:View,world:World){
  const highlights=new Path2D(),eddy=new Path2D(),stones=new Path2D();
  for(let i=2;i<world.banks.length-2;i++){
    const y=i*.5+(world.bankStart??0);
    const [west,east]=world.banks[i];
    const breadth=east-west;
    const bank=screen({x:west,y},view);
    if(bank.x< -breadth*HALF_WIDTH*view.zoom-50||bank.x>view.width+50||bank.y< -50||bank.y>view.height+50)continue;
    const bias=Math.sin(i*2.399)*.36+.5;
    const x=west+breadth*bias;
    const slope=(world.banks[i+1][0]-world.banks[i-1][0])*.5;
    const start=screen({x,y},view);
    const next=screen({x:x+slope*.6,y:y+.30+Math.sin(i*.73)*.11},view);
    highlights.moveTo(start.x,start.y);
    highlights.quadraticCurveTo((start.x+next.x)*.5+view.zoom*2,(start.y+next.y)*.5,next.x,next.y);
    if(i%4===0){
      const side=i%8===0?0:1;
      const near=screen({x:world.banks[i][side]+(side?-.26:.26),y:y+.12},view);
      eddy.moveTo(near.x,near.y);
      eddy.quadraticCurveTo(near.x+3*view.zoom,near.y-3*view.zoom,near.x+8*view.zoom,near.y-2*view.zoom);
    }
    if(i%3===0&&view.zoom>=.65){
      const bend=screen({x:west+breadth*(.48+Math.sin(i*.43)*.28),y},view);
      const radius=(16+breadth*8)*view.zoom;
      const pool=ctx.createRadialGradient(bend.x,bend.y,0,bend.x,bend.y,radius);
      const shade=Math.sin(i*.46)>.1?"#1536474c":"#5aab9f55";
      pool.addColorStop(0,shade);
      pool.addColorStop(1,shade.slice(0,7)+"00");
      ctx.fillStyle=pool;
      ctx.fillRect(bend.x-radius,bend.y-radius,radius*2,radius*2);
    }
    if(i%3!==1||view.zoom<.72)continue;
    for(const side of [0,1]){
      const near=screen({x:world.banks[i][side]+(side?-.19:.19),y},view);
      const size=(1.8+Math.abs(Math.sin(i*1.83+side))*2.4)*view.zoom;
      stones.moveTo(near.x-size,near.y);
      stones.lineTo(near.x-size*.35,near.y-size*.54);
      stones.lineTo(near.x+size*.7,near.y-size*.23);
      stones.lineTo(near.x+size,near.y+size*.2);
      stones.lineTo(near.x-size*.35,near.y+size*.38);
      stones.closePath();
    }
  }
  ctx.fillStyle="#cbd0a272";
  ctx.fill(stones);
  ctx.lineWidth=Math.max(.65,view.zoom);
  ctx.strokeStyle="#add5cb55";
  ctx.stroke(highlights);
  ctx.strokeStyle="#e2e7ba77";
  ctx.stroke(eddy);
}

const edgeDirections=[[1,0],[-1,0],[0,1],[0,-1]] as const;
const vergePaths=new WeakMap<Item,{phase:number;neighbors:number;close:boolean;paths:Path2D[]}>();

function drawGroundEdges(ctx:CanvasRenderingContext2D,view:View,world:World,water:Path2D,
  surfaces:Item[],figures:Item[],dirt:CanvasPattern,cacheVerges:boolean){
  const ground=new Path2D();
  ground.rect(0,0,view.width,view.height);
  ground.addPath(water);
  const lots=new Set(surfaces.map(({x,y})=>x+","+y));
  const dust=new Path2D(),moss=new Path2D(),stones=new Path2D(),grass=new Path2D(),landings=new Path2D(),meadow=new Path2D();
  const phase=seedHash(world.seed??"vale")/4294967296*Math.PI*2;
  const mark=(path:Path2D,x:number,y:number,radius:number,depth:number)=>{
    const p=screen({x,y},view),r=radius*view.zoom;
    path.moveTo(p.x+r,p.y);
    path.ellipse(p.x,p.y,r,r*depth,.19,0,Math.PI*2);
  };
  const origin=screen({x:0,y:0},view);
  const transform=new DOMMatrix([view.zoom,0,0,view.zoom,origin.x,origin.y]);
  const targets=[dust,moss,stones,grass];
  const close=view.zoom>=closeGroundZoom;
  for(const item of surfaces){
    const {x,y}=item;
    let neighbors=0;
    for(const [index,[dx,dy]] of edgeDirections.entries()){
      if(lots.has((x+dx)+","+(y+dy)))neighbors|=1<<index;
    }
    let cached=cacheVerges?vergePaths.get(item):undefined;
    if(!cached||cached.phase!==phase||cached.neighbors!==neighbors||cached.close!==close){
      const paths=cacheVerges?targets.map(()=>new Path2D()):targets;
      const zoom=cacheVerges?1:view.zoom;
      const position=(x:number,y:number)=>cacheVerges?project(x,y):screen({x,y},view);
      const ellipse=(path:Path2D,x:number,y:number,r:number,depth:number)=>{
        const p=position(x,y),radius=r*zoom;
        path.moveTo(p.x+radius,p.y);
        path.ellipse(p.x,p.y,radius,radius*depth,.19,0,Math.PI*2);
      };
      for(const [index,[dx,dy]] of edgeDirections.entries()){
        if(neighbors&(1<<index))continue;
        const wave=Math.sin(x*3.71+y*2.33+phase+dx*2.02+dy*.81);
        if(wave<-.24)continue;
        const gx=x+.5+dx*.61+dy*wave*.20,gy=y+.5+dy*.61-dx*wave*.20;
        ellipse(paths[wave>.42?1:0],gx,gy,7+wave*5,.40);
        if(wave>.60&&close){
          ellipse(paths[2],gx+dy*.04,gy+dx*.04,1.1+wave*1.3,.51);
          const p=position(gx+dx*.08,gy+dy*.08);
          for(const lean of [-1,0,1]){
            paths[3].moveTo(p.x,p.y);
            paths[3].quadraticCurveTo(p.x+lean*zoom,p.y-3*zoom,p.x+lean*2*zoom,p.y-5*zoom);
          }
        }
      }
      cached={phase,neighbors,close,paths};
      if(cacheVerges)vergePaths.set(item,cached);
    }
    if(cacheVerges)targets.forEach((path,index)=>path.addPath(cached.paths[index],transform));
  }
  for(const item of figures){
    if(item.model!=="Ponte")continue;
    const alongX=item.w>item.d;
    const at=center(item);
    const span=(alongX?item.w:item.d)*.5;
    for(const sign of [-1,1]){
      const end={x:at.x+(alongX?sign*span:0),y:at.y+(alongX?0:sign*span)};
      mark(landings,end.x,end.y,24,.42);
      mark(dust,end.x+(alongX?sign*.24:0),end.y+(alongX?0:sign*.24),22,.43);
    }
  }
  // Seeded groups follow the river shelf, with open grass between groups.
  for(let i=3;i<world.banks.length-3;i+=3){
    const y=i/2+(world.bankStart??0);
    for(const side of [0,1]){
      const drift=Math.sin(i*.17+side*4+phase)+.42*Math.cos(i*.47+phase);
      if(drift<.23)continue;
      const outward=side?1:-1;
      const x=world.banks[i][side]+outward*(.82+drift*.73);
      const p=screen({x,y},view);
      if(p.x< -36||p.x>view.width+36||p.y< -36||p.y>view.height+36||
        lots.has(Math.floor(x)+","+Math.floor(y)))continue;
      mark(meadow,x,y,16+drift*12,.44);
      mark(moss,x+outward*.18,y+.2,8+drift*8,.43);
      if(drift>.68)mark(meadow,x+outward*.54,y+.38,12+drift*9,.40);
    }
  }
  ctx.save();
  ctx.clip(ground,"evenodd");
  ctx.fillStyle="#92805d46";ctx.fill(dust);
  ctx.fillStyle="#727e4c40";ctx.fill(meadow);
  ctx.fillStyle="#334d2f32";ctx.fill(moss);
  ctx.globalAlpha=.32;ctx.fillStyle=dirt;ctx.fill(landings);
  ctx.globalAlpha=1;
  ctx.fillStyle="#a49872ab";ctx.fill(stones);
  ctx.strokeStyle="#586438bb";ctx.lineWidth=Math.max(.60,view.zoom*.72);ctx.stroke(grass);
  ctx.restore();
}

function drawForestFloor(ctx:CanvasRenderingContext2D,view:View,figures:Item[],woodlands:boolean){
  if(woodlands){
    const moss=new Path2D();
    for(const item of figures){
      if(!item.scenery||item.kind!=="tree")continue;
      const point=screen(center(item),view),reach=24*view.zoom*(item.visualScale??1);
      moss.moveTo(point.x+reach,point.y+reach*.12);
      moss.ellipse(point.x,point.y+reach*.12,reach,reach*.42,.09,0,Math.PI*2);
    }
    ctx.fillStyle="#303e272a";
    ctx.fill(moss);
  }
  for(const item of figures){
    if(item.scenery||!item.natural||!["Carvalho","Espinheiro"].includes(item.model))continue;
    const p=screen(center(item),view);
    const crown=56*view.zoom;
    const shade=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,crown);
    shade.addColorStop(0,"#303b248a");
    shade.addColorStop(.56,"#41492d54");
    shade.addColorStop(1,"#5c553500");
    ctx.fillStyle=shade;
    ctx.fillRect(p.x-crown,p.y-crown,crown*2,crown*2);
  }
}

function lakeShore(ctx:CanvasRenderingContext2D,view:View,lakes:ValleyLake[]){
  const close=view.zoom>=.72;
  const gravel=new Path2D(),reeds=new Path2D(),ledge=new Path2D(),bankShadow=new Path2D();
  const section=(lake:ValleyLake,index:number,extra:number)=>{
    const angle=index*Math.PI/35,edge=lakeEdge(lake,angle);
    return screen({x:lake.x+Math.cos(angle)*(edge*lake.rx+extra),y:lake.y+Math.sin(angle)*(edge*lake.ry+extra)},view);
  };
  for(const lake of lakes)for(let i=0;i<70;i++){
    const cover=Math.sin(i*.78+lake.phase)+.42*Math.cos(i*2.9);
    const shore=section(lake,i,.22);
    if(shore.x< -40||shore.y< -40||shore.x>view.width+40||shore.y>view.height+40)continue;
    const slope=(j:number)=>.32+.78*Math.max(0,Math.sin(j*.38+lake.phase)+.24*Math.cos(j*1.91));
    const strip=(path:Path2D,inner:number,outer:number)=>{
      const a=section(lake,i,inner*slope(i)),b=section(lake,i+1,inner*slope(i+1));
      const c=section(lake,i+1,outer*slope(i+1)),d=section(lake,i,outer*slope(i));
      path.moveTo(a.x,a.y);path.lineTo(b.x,b.y);path.lineTo(c.x,c.y);path.lineTo(d.x,d.y);path.closePath();
    };
    strip(ledge,.21,1.4);
    if(Math.sin(i*.19+lake.phase)>.06)strip(bankShadow,.18,.64);
    if(!close||cover<-.15)continue;
    const scale=view.zoom*(2.4+Math.abs(Math.sin(i*3.7))*3);
    gravel.moveTo(shore.x+scale,shore.y);
    gravel.ellipse(shore.x,shore.y,scale,scale*.48,-.19,0,Math.PI*2);
    if(cover>.7)for(const direction of [-1,0,1]){
      reeds.moveTo(shore.x,shore.y);
      reeds.quadraticCurveTo(shore.x+direction*scale*.8,shore.y-scale,shore.x+direction*scale*1.3,shore.y-scale*(1.7-Math.abs(direction)*.28));
    }
  }
  ctx.fillStyle="#9d885948";
  ctx.fill(ledge);
  ctx.fillStyle="#493f2b60";
  ctx.fill(bankShadow);
  ctx.fillStyle="#a99d79ba";
  ctx.fill(gravel);
  ctx.lineWidth=Math.max(.65,view.zoom);
  ctx.strokeStyle="#687044";
  ctx.stroke(reeds);
}

function drawFieldStrips(ctx:CanvasRenderingContext2D,view:View,items:Item[],moving?:boolean){
  const green=new Path2D(),earth=new Path2D(),rows=new Path2D(),stubble=new Path2D(),leaves=new Path2D();
  for(const item of items){
    if(!item.field)continue;
    const {alongX,green:planted}=item.field;
    const at=(u:number,v:number)=>screen({x:item.x+item.w*(alongX?u:v),y:item.y+item.d*(alongX?v:u)},view);
    const outline=planted?green:earth;
    const first=at(.02,.12);
    outline.moveTo(first.x,first.y);
    for(const [u,v] of [[.13,.01],[.91,.05],[.99,.24],[.97,.87],[.86,.98],[.10,.94],[.01,.77]]){
      const point=at(u,v);
      outline.lineTo(point.x,point.y);
    }
    outline.closePath();
    if(moving)continue;
    for(const v of [.21,.36,.51,.66,.81]){
      const a=at(.10,v),b=at(.91,v+.012),middle=at(.54,v-.015);
      rows.moveTo(a.x,a.y);
      rows.quadraticCurveTo(middle.x,middle.y,b.x,b.y);
      const paleStart=at(.11,v+.025),paleEnd=at(.89,v+.037);
      const tops=planted?leaves:stubble;
      tops.moveTo(paleStart.x,paleStart.y);
      tops.lineTo(paleEnd.x,paleEnd.y);
      if(planted&&view.zoom>=.7){
        for(const u of [.19,.33,.47,.61,.75,.87]){
          const p=at(u,v);
          const radius=1.4*view.zoom;
          leaves.moveTo(p.x+radius,p.y);
          leaves.ellipse(p.x,p.y,radius,radius*.63,-.28,0,Math.PI*2);
        }
      }
    }
  }
  ctx.fillStyle="#947044df";ctx.fill(earth);
  ctx.fillStyle="#697b43eb";ctx.fill(green);
  if(!moving){
    ctx.strokeStyle="#493b2890";ctx.lineWidth=Math.max(.75,1.8*view.zoom);ctx.stroke(rows);
    ctx.strokeStyle="#d8b27692";ctx.lineWidth=Math.max(.65,1.1*view.zoom);ctx.stroke(stubble);
    ctx.strokeStyle="#a5a3589c";ctx.stroke(leaves);
  }
}

function drawSettledGround(ctx:CanvasRenderingContext2D,view:View,courts:ReturnType<typeof urbanCourts>,pavers:CanvasPattern,dirt:CanvasPattern,rectangularEarth:boolean){
  const verge=new Path2D(),stone=new Path2D(),earth=new Path2D(),garden=new Path2D(),hedge=new Path2D(),edge=new Path2D(),fence=new Path2D();
  const thresholds=new Path2D(),entranceEarth=new Path2D(),contact=new Path2D(),frontage=new Path2D();
  const earthAprons=new Path2D(),stoneAprons=new Path2D();
  const wornGround=new Path2D();
  for(const {item,material,size,access,apron,rusticWorkshopOrMarket,sharedFrontage} of courts){
    const at=screen(center(item),view),padding=(item.w+item.d+5)*38*view.zoom;
    if(at.x< -padding||at.y< -padding||at.x>view.width+padding||at.y>view.height+padding)continue;
    const plot=(margin:number)=>footprintPath(view,{...item,x:item.x-margin,y:item.y-margin,w:item.w+2*margin,d:item.d+2*margin});
    const halo=(item.w+item.d+size*2)*26*view.zoom;
    verge.moveTo(at.x+halo,at.y);verge.ellipse(at.x,at.y,halo,halo*.49,0,0,Math.PI*2);
    const ground=material==="stone"?stone:material==="garden"?garden:earth;
    if(rusticWorkshopOrMarket){
      // The sprite already brings its own plinth. Extend only the access apron.
      const radius=(item.w+item.d)*15*view.zoom;
      contact.moveTo(at.x+radius,at.y+2*view.zoom);
      contact.ellipse(at.x,at.y+2*view.zoom,radius,radius*.32,.22,0,Math.PI*2);
    }else if(sharedFrontage)ground.addPath(plot(.08));
    else if(material==="earth"&&!rectangularEarth){
      const radius=(item.w+item.d+size*2)*HALF_WIDTH*view.zoom*.48;
      const y=at.y+1.5*view.zoom;
      wornGround.moveTo(at.x+radius,y);
      wornGround.ellipse(at.x,y,radius,radius*.46,.08,0,Math.PI*2);
    }else ground.addPath(plot(size));
    if(apron){
      const landing=material==="stone"?stoneAprons:earthAprons;
      apron.forEach((point,index)=>{
        const at=screen(point,view);
        if(index)landing.lineTo(at.x,at.y);else landing.moveTo(at.x,at.y);
      });
      landing.closePath();
    }
    if(access&&!apron){
      const {from,to}=access,dx=to.x-from.x,dy=to.y-from.y,length=Math.hypot(dx,dy);
      if(length>.04){
        const apron=rusticWorkshopOrMarket?Math.min(1,.46/length):1;
        const entrance={x:from.x+dx*apron,y:from.y+dy*apron};
        const half=(material==="stone"?.40:.24)/length;
        const strip=(path:Path2D,end:Point,taper:number)=>{
          const points=[{x:from.x-dy*half,y:from.y+dx*half},{x:end.x-dy*half*taper,y:end.y+dx*half*taper},
            {x:end.x+dy*half*taper,y:end.y-dx*half*taper},{x:from.x+dy*half,y:from.y-dx*half}].map(point=>screen(point,view));
          points.forEach((p,i)=>i?path.lineTo(p.x,p.y):path.moveTo(p.x,p.y));
          path.closePath();
        };
        if(rusticWorkshopOrMarket){
          strip(entranceEarth,to,.70);
          strip(thresholds,entrance,.73);
        }else if(sharedFrontage){
          strip(frontage,to,.88);
        }else strip(ground,to,.57);
      }
    }
    if(item.kind==="garden"||item.kind==="orchard"||item.kind==="formal-garden"){
      const a=screen({x:item.x-.05,y:item.y+.16},view),b=screen({x:item.x-.05,y:item.y+item.d-.12},view);
      hedge.moveTo(a.x,a.y);hedge.lineTo(b.x,b.y);
      if(item.kind==="orchard"&&view.zoom>=.48){
        const top=7*view.zoom;
        fence.moveTo(a.x,a.y-top);fence.lineTo(b.x,b.y-top);
        for(const t of [0,.5,1]){
          const x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;
          fence.moveTo(x,y);fence.lineTo(x,y-top-1);
        }
      }
    }
    if(item.kind==="plaza"||item.kind==="fountain"||item.kind==="marble-fountain"){
      const radius=(item.w+item.d)*24*view.zoom;
      edge.moveTo(at.x+radius,at.y);edge.ellipse(at.x,at.y,radius,radius*.49,0,0,Math.PI*2);
    }
  }
  ctx.fillStyle="#7e775044";ctx.fill(verge);
  ctx.fillStyle="#8a8b4f96";ctx.fill(garden);
  if(view.zoom>=.42){
    ctx.save();
    ctx.translate(view.zoom,2.5*view.zoom);
    ctx.fillStyle="#4c4c355b";
    ctx.fill(stone);
    ctx.restore();
  }
  ctx.save();
  ctx.fillStyle="#94774a50";ctx.fill(entranceEarth);
  ctx.fillStyle="#a58b5b85";ctx.fill(earthAprons);
  ctx.fillStyle="#9d8e70a3";ctx.fill(stoneAprons);
  ctx.globalAlpha=.42;ctx.fillStyle=dirt;ctx.fill(entranceEarth);
  ctx.globalAlpha=.64;ctx.fill(earthAprons);
  if(!rectangularEarth){ctx.globalAlpha=.24;ctx.fill(wornGround);}
  ctx.globalAlpha=.50;ctx.fill(earth);
  ctx.globalAlpha=.80;ctx.fillStyle=pavers;ctx.fill(stone);
  ctx.fill(stoneAprons);
  ctx.globalAlpha=.84;ctx.fill(thresholds);
  ctx.globalAlpha=.71;ctx.fill(frontage);
  ctx.globalAlpha=.18;ctx.fillStyle="#443725";ctx.fill(contact);
  ctx.restore();
  ctx.strokeStyle="#dcca9eaf";ctx.lineWidth=Math.max(1,2.6*view.zoom);ctx.stroke(edge);
  ctx.strokeStyle="#28452f9e";ctx.lineWidth=Math.max(1,5*view.zoom);ctx.stroke(hedge);
  ctx.strokeStyle="#81915cba";ctx.lineWidth=Math.max(.7,2.4*view.zoom);ctx.stroke(hedge);
  ctx.strokeStyle="#574733";ctx.lineWidth=Math.max(.8,2.3*view.zoom);ctx.stroke(fence);
}

function drawUrbanCourts(ctx:CanvasRenderingContext2D,view:View,figures:Item[],surfaces:Item[],pavers:CanvasPattern,dirt:CanvasPattern){
  const buildings=figures.filter(item=>!item.natural&&["Villa","Terraco"].includes(item.model));
  const paths=new Map(surfaces.map(item=>[item.x+","+item.y,item]));
  const lots=new Map<string,Item[]>();
  for(const item of buildings){
    for(let y=Math.floor(item.y);y<item.y+item.d;y++)for(let x=Math.floor(item.x);x<item.x+item.w;x++){
      const key=x+","+y;
      const cell=lots.get(key);
      if(cell)cell.push(item);
      else lots.set(key,[item]);
    }
  }
  const stone=new Path2D(),soil=new Path2D();
  for(const item of buildings){
    const middle=center(item);
    let connectsToStone=item.rank>=2;
    let connectsToRoad=false;
    let neighbor=false;
    for(let y=Math.floor(item.y-.7);y<=item.y+item.d+.7;y++)for(let x=Math.floor(item.x-.7);x<=item.x+item.w+.7;x++){
      const key=x+","+y;
      neighbor||=Boolean(lots.get(key)?.some(other=>other!==item&&
        Math.abs(center(other).x-middle.x)<(item.w+other.w)*.5+.42&&
        Math.abs(center(other).y-middle.y)<(item.d+other.d)*.5+.42));
      const path=paths.get(key);
      if(!path)continue;
      connectsToRoad=true;
      connectsToStone||=path.kind!=="road";
    }
    if(!connectsToRoad&&!neighbor&&item.rank<2)continue;
    const expansion=neighbor ? .37 : .23;
    const patch={...item,x:item.x-expansion,y:item.y-expansion,w:item.w+2*expansion,d:item.d+2*expansion};
    (connectsToStone?stone:soil).addPath(footprintPath(view,patch));
  }
  ctx.save();
  ctx.globalAlpha=.18;
  ctx.fillStyle=dirt;
  ctx.fill(soil);
  ctx.globalAlpha=.36;
  ctx.fillStyle=pavers;
  ctx.fill(stone);
  ctx.restore();
}

function paintRoadVerge(ctx:CanvasRenderingContext2D,verge:Path2D,zoom:number){
  if(zoom>=.29){
    ctx.save();
    ctx.translate(.7*zoom,1.9*zoom);
    ctx.fillStyle="#34462e41";
    ctx.fill(verge);
    ctx.restore();
  }
  ctx.fillStyle="#a99c7354";
  ctx.fill(verge);
}

function drawEarthLanes(ctx:CanvasRenderingContext2D,view:View,dirt:CanvasPattern,roads:Map<string,Item>,curved:Set<Item>,curvedEnds:Point[]){
  const surface=new Path2D();
  const shoulder=new Path2D();
  const crown=new Path2D();
  const origin=screen({x:0,y:0},view);
  const add=(path:Path2D,x:number,y:number,dx:number,dy:number,radius:number)=>{
    path.moveTo(x+radius,y);
    path.arc(x,y,radius,0,Math.PI*2);
    path.closePath();
    if(!dx&&!dy)return;
    path.rect(Math.min(x,x+dx*.54)-(dy?radius:0),Math.min(y,y+dy*.54)-(dx?radius:0),
      dx ? .54 : radius*2,dy ? .54 : radius*2);
  };
  for(const item of roads.values()){
    if(item.kind!=="road"||curved.has(item))continue;
    const {x,y}=item;
    for(const [dx,dy] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]){
      if((dx||dy)&&!roads.has((x+dx)+","+(y+dy)))continue;
      add(surface,x+.5,y+.5,dx,dy,.29);
      add(shoulder,x+.5,y+.5,dx,dy,.40);
      add(crown,x+.5,y+.5,dx,dy,.20);
    }
  }
  const transform=new DOMMatrix([HALF_WIDTH*view.zoom,HALF_HEIGHT*view.zoom,
    -HALF_WIDTH*view.zoom,HALF_HEIGHT*view.zoom,origin.x,origin.y]);
  const junctions=new Path2D();
  const approach=(from:Point,to:Point)=>{
    const dx=to.x-from.x,dy=to.y-from.y;
    const length=Math.hypot(dx,dy);
    if(length<.05)return;
    const side={x:-dy*.27/length,y:dx*.27/length};
    junctions.moveTo(from.x+side.x,from.y+side.y);
    junctions.lineTo(from.x-side.x,from.y-side.y);
    junctions.lineTo(to.x-side.x*.88,to.y-side.y*.88);
    junctions.lineTo(to.x+side.x*.88,to.y+side.y*.88);
    junctions.closePath();
  };
  for(const end of curvedEnds){
    const x=Math.floor(end.x),y=Math.floor(end.y);
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const neighbor=roads.get((x+dx)+","+(y+dy));
      if(!neighbor||neighbor.kind!=="road"||curved.has(neighbor))continue;
      const center={x:neighbor.x+.5,y:neighbor.y+.5};
      if(Math.hypot(center.x-end.x,center.y-end.y)>.94)continue;
      approach(center,end);
    }
  }
  const edges=new Path2D(),track=new Path2D(),high=new Path2D();
  edges.addPath(shoulder,transform);
  track.addPath(surface,transform);
  track.addPath(junctions,transform);
  high.addPath(crown,transform);
  paintRoadVerge(ctx,edges,view.zoom);
  ctx.fillStyle=dirt;
  ctx.fill(track);
  ctx.fillStyle="#c3a779aa";
  ctx.fill(track);
  ctx.fillStyle="#dbc59d31";
  ctx.fill(high);
}

function drawBankGrowth(ctx:CanvasRenderingContext2D,view:View,world:World,items:Item[]){
  const brush=["#888256","#a99c72","#675f43","#b1a386"];
  const reed=["#4a633e","#6e7842","#8e8d51"];
  const obstacles=items.filter(item=>flat(item)||item.model==="Ponte");
  let seed=0;
  for(const letter of world.seed??"vale")seed=(Math.imul(seed,31)+letter.charCodeAt(0))|0;
  const shelf=new Path2D(),cut=new Path2D();
  for(const side of [-1,1]){
    for(let i=1;i<world.banks.length-1;i++){
      const y=i/2+(world.bankStart??0);
      const variance=Math.sin(i*23.19+side*13.47+seed*.01);
      const cover=Math.sin(i*.33+side*1.9+seed*.001);
      const x=bankAt(world,y)[side>0?1:0]+side*(.29+variance*.17);
      const p=screen({x,y},view);
      if(p.x< -25||p.y< -25||p.x>view.width+25||p.y>view.height+25)continue;
      if(obstacles.some(item=>x>=item.x-.1&&x<=item.x+item.w+.1&&y>=item.y-.1&&y<=item.y+item.d+.1))continue;
      const zoom=view.zoom;
      if(world.landscape&&zoom>=.28&&cover>.14){
        const point=(row:number,offset:number)=>screen({x:bankAt(world,row)[side>0?1:0]+side*offset,y:row},view);
        const breadth=.25+cover*.64;
        const a=point(y,.12),b=point(y+.48,.12),c=point(y+.48,breadth),d=point(y,breadth*.84);
        shelf.moveTo(a.x,a.y);shelf.lineTo(b.x,b.y);shelf.lineTo(c.x,c.y);shelf.lineTo(d.x,d.y);shelf.closePath();
        if(side>0&&cover>.42){cut.moveTo(a.x,a.y);cut.lineTo(b.x,b.y);}
      }
      if(zoom<closeGroundZoom)continue;
      const count=cover>.35?3:variance>.4?2:1;
      if(cover>.25){
        const halo=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,(8+cover*12)*zoom);
        halo.addColorStop(0,"#40502c85");
        halo.addColorStop(1,"#40502c00");
        ctx.fillStyle=halo;
        ctx.fillRect(p.x-21*zoom,p.y-21*zoom,42*zoom,42*zoom);
      }
      for(let grain=0;grain<count;grain++){
        ctx.fillStyle=brush[(i+grain)%brush.length];
        ctx.beginPath();
        ctx.ellipse(p.x+(grain-1)*3*zoom,p.y+Math.sin(i+grain)*3*zoom,(1.4+grain*.45)*zoom,1.05*zoom,-.25,0,Math.PI*2);
        ctx.fill();
      }
      if(cover<.22||variance<-.35)continue;
      for(let leaf=0;leaf<5;leaf++){
        ctx.strokeStyle=reed[leaf%reed.length];
        ctx.lineWidth=Math.max(.55,zoom);
        ctx.beginPath();
        ctx.moveTo(p.x,p.y);
        const spread=(leaf-2)*(2.9+variance*.65);
        const height=(4+cover*5+Math.sin(i+leaf)*2)*zoom;
        ctx.quadraticCurveTo(p.x+spread*.38*zoom,p.y-height*.8,p.x+spread*zoom,p.y-height);
        ctx.stroke();
      }
    }
  }
  ctx.fillStyle="#9d89594a";ctx.fill(shelf);
  ctx.lineWidth=Math.max(.7,1.6*view.zoom);ctx.strokeStyle="#55482d77";ctx.stroke(cut);
}

function opaqueAt({sprite,x,y,w,h,mirror,sheet}:SpriteStamp,point:Point){
  if(point.x<x||point.x>=x+w||point.y<y||point.y>=y+h)return false;
  const [sx,sy,sw,sh]=sheet?[0,0,sprite.image.width,sprite.image.height]:sprite.rect;
  const u=Math.floor((point.x-x)/w*sw),v=Math.floor((point.y-y)/h*sh);
  const index=(sy+v)*sprite.image.width+sx+(mirror?sw-1-u:u);
  const hitMask=sprite.hitMask??=readAlpha(sprite.image).hitMask;
  return Boolean(hitMask[index>>>3]&(1<<(index&7)));
}

export function selectSprite(stamps:Stamp[],point:Point){
  for(let i=stamps.length-1;i>=0;i--){
    const stamp=stamps[i];
    if("bridge" in stamp ? bridgeOutlineContains(stamp.bridge,point) : opaqueAt(stamp,point))return stamp.item;
  }
}
