/// <reference types="vite/client" />
import { Capacitor } from "@capacitor/core";
import {
  SIZE, HALF_HEIGHT, HALF_WIDTH, canTurn, cellsOf, footprint, hasStageArt, hasLuxuryArt, geographyKey, isBridgeKind, isRoad, key, pond, project, riverBank, tileAt, worldPoint,
  type Camera, type Cell, type Piece,
} from "./valley";
import sizes from "./art/dimensions.json";
import groundBounds from "./art/ground-bounds.json";
import type { SpriteBounds } from "../comparacao-vila/pintura";
import environmentSizes from "./art/environment/dimensions.json";
import { TexturePool, freezeSurface, type RenderSurface, type Texture as BitmapTexture } from "./renderTextures";
import { useEnvironmentArt, isFinishProof, isLandscapeProof, isUrbanProof } from "./territoryStudy";
import { spriteWidth } from "./assetScale";
import type { AmbientScene } from "./ambient";
import { extraBuilding } from "./buildingCatalog";
import { boundaryPoints, cities, contains, type City, type WallCircle } from "./cities";
import { boundaryMemory, boundaryModules, boundaryStamp, drawBoundaryVector } from "./perimeter";
import { seedHash } from "./valleyGeography";
import { drawModularBridge, modularBridgeContains } from "./modularBridge";
import { drawCarvedBanks, receivesPaintedLight } from "./valeFinish";
import { drawUrbanGround, drawUrbanRelief } from "./urbanGround";
import { gridRoadVisible, roadWidth, sampleRoad, resolveRoadPoints, type RoadPoint, type TerritoryRoad } from "./territorialRoads";

type ManifestEntry = [number,number,number,number,string];
type Sprite = {url:string;lod?:string;width:number;height:number;mask:ManifestEntry;pool:TexturePool};
type Mask = {width:number;height:number;opaque:Uint8Array};
export type Art = Record<string, Sprite>;

export function spriteBoundsByUrl(art:Art){
  const bounds=new Map<string,SpriteBounds>();
  for(const [key,{url}] of Object.entries(art)){
    const frame=(groundBounds as Record<string,number[]>)[key];
    if(frame)bounds.set(url,frame as unknown as SpriteBounds);
  }
  return bounds;
}
const urls = import.meta.glob<string>([
  "./art/*.webp", "!./art/cozy-{house-*,townhouse-*,mill-*,forge-*,hall,crop}.webp",
  "!./art/era-{rustic,prosperous,noble,imperial}.webp",
], { eager: true, query: "?url", import: "default" });
const environmentUrls = import.meta.glob<string>("./art/environment/*.webp",{eager:true,query:"?url",import:"default"});
const lodUrls = import.meta.glob<string>("./art/lod/*.webp",{eager:true,query:"?url",import:"default"});

export async function loadArt(onReady?:()=>void): Promise<Art> {
  const pool=new TexturePool((Capacitor.isNativePlatform()?18:32)*1024**2);
  const art: Art = {};
  const dimensions=sizes as unknown as Record<string,ManifestEntry>;
  for(const [path,url] of Object.entries(urls)) {
    const id=path.slice(6,-5);
    const size=dimensions[id];
    if(size) art[id]={url,lod:lodUrls["./art/lod/"+id+".webp"],width:size[0],height:size[1],mask:size,pool};
  }
  if(useEnvironmentArt) for(const [path,url] of Object.entries(environmentUrls)){
    const id=path.slice("./art/environment/".length,-5);
    const size=(environmentSizes as unknown as Record<string,ManifestEntry>)[id];
    if(size)art[id]={url,width:size[0],height:size[1],mask:size,pool};
  }
  const textures=["grass","dirt","stone","water","meadow","cozy-dirt","cozy-stone","cozy-water",...(useEnvironmentArt?["env-grass","env-soil","env-stone","env-water"]:[])];
  await pool.preload(textures.flatMap(key=>art[key]?[art[key].url]:[]));
  pool.onReady=onReady;
  return art;
}

const masks=new Map<Sprite,Mask>();

function hitSprite(sprite: Sprite,u: number,v: number) {
  let mask=masks.get(sprite);
  if(!mask) {
    const [, , width,height,packed]=sprite.mask;
    mask={width,height,opaque:Uint8Array.from(atob(packed),char=>char.charCodeAt(0))};
  } else masks.delete(sprite);
  masks.set(sprite,mask);
  if(masks.size>32) masks.delete(masks.keys().next().value!);
  const index=Math.floor(v*mask.height)*mask.width+Math.min(mask.width-1,Math.floor(u*mask.width));
  return Boolean(mask.opaque[index>>3]&(1<<(index%8)));
}

const daylightViews = new WeakSet<Art>();
const alternateArt = new WeakMap<Art, Art>();

export function viewArt(art: Art, daylight: boolean) {
  if (!daylight) return art;
  let view = alternateArt.get(art);
  if (!view) {
    view = { ...art };
    for (const material of ["grass","dirt","stone","water"]) {
      if (art["cozy-"+material]) view[material] = art["cozy-"+material];
    }
    if (art.meadow) view.grass = art.meadow;
    daylightViews.add(view);
    alternateArt.set(art,view);
  }
  return view;
}

const textureSizes = { grass: 330, dirt: 108, stone: 145, water: 200 };
type Texture = keyof typeof textureSizes;
const patterns = new WeakMap<CanvasRenderingContext2D, Map<Sprite, CanvasPattern>>();

function material(ctx: CanvasRenderingContext2D, art: Art, texture: Texture, fallback: string, useEnvironment=true) {
  const envName=texture==="dirt"?"soil":texture;
  const sprite = (useEnvironmentArt&&useEnvironment?art["env-"+envName]:undefined)??art[texture];
  if (!sprite) return fallback;
  let cache = patterns.get(ctx);
  if (!cache) { cache = new Map(); patterns.set(ctx, cache); }
  const cached = cache.get(sprite);
  if (cached) return cached;
  const bitmap = sprite.pool.peek(sprite.url);
  if (!bitmap) return fallback;
  const pattern = ctx.createPattern(bitmap.source, "repeat");
  if (!pattern) return fallback;
  const scale = (useEnvironmentArt?{grass:510,dirt:145,stone:164,water:260}[texture]:textureSizes[texture]) / bitmap.width;
  pattern.setTransform(new DOMMatrix().scale(scale));
  cache.set(sprite, pattern);
  return pattern;
}

function region(ctx: CanvasRenderingContext2D, points: Cell[]) {
  ctx.beginPath();
  points.forEach((point, index) => index ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y));
  ctx.closePath();
}

function polygon(points: Cell[]) {
  const path=new Path2D();
  points.forEach((p,i)=>i ? path.lineTo(p.x,p.y) : path.moveTo(p.x,p.y));
  path.closePath();
  return path;
}

function terrainPaths() {
  const strips=[];
  for(let start=-192;start<SIZE+192;start+=16) {
    const bank=(side:-1|1,extra:number)=>Array.from({length:129},(_,i)=>{
      const y=start+i/8;
      return project(riverBank(y,side)+extra*side*(1+.52*Math.sin(y*1.08+side)+.25*Math.cos(y*2.4)),y);
    });
    const left=bank(-1,0),right=bank(1,0);
    const depths=useEnvironmentArt?Array.from({length:7},(_,i)=>{
      const scale=.13+i*.118;
      return polygon([...bank(-1,-scale),...bank(1,-scale).reverse()]);
    }):undefined;
    const channel=(isLandscapeProof||useEnvironmentArt)?polygon([...bank(-1,-.32),...bank(1,-.32).reverse()]):undefined;
    const bed=(isLandscapeProof||useEnvironmentArt)?polygon([...bank(-1,-.74),...bank(1,-.74).reverse()]):undefined;
    const shore=[...bank(-1,.29),...bank(1,.29).reverse()];
    const outline=new Path2D();
    for(const edge of [left,right]) edge.forEach((p,i)=>i?outline.lineTo(p.x,p.y):outline.moveTo(p.x,p.y));
    const gleam=new Path2D();
    if(useEnvironmentArt)for(let y=start+.18;y<start+16;y+=.27){
      if(Math.cos(y*29)<-.2)continue;
      const a=riverBank(y,-1),b=riverBank(y,1);
      const t=.24+.45*Math.abs(Math.sin(y*21));
      const from=project(a+(b-a)*t,y);
      const span=2+Math.abs(Math.sin(y*7.2))*11;
      gleam.moveTo(from.x,from.y);gleam.quadraticCurveTo(from.x+span*.6,from.y-1.7,from.x+span,from.y-1);
    }
    const grains=[new Path2D(),new Path2D()];
    const reeds=new Path2D();
    const banks=[new Path2D(),new Path2D()];
    for(let y=start;y<start+16;y+=.21) {
      const phase=Math.sin(y*41),side=phase>0?1:-1;
      const p=project(riverBank(y,side)+side*(.04+Math.abs(phase)*.05),y);
      const radius=1.2+Math.abs(phase)*2.1;
      const mark=grains[Math.sin(y*97)>0?0:1];
      mark.moveTo(p.x+radius*Math.cos(-.35),p.y+radius*Math.sin(-.35));
      mark.ellipse(p.x,p.y,radius,1.15,-.35,0,Math.PI*2);
      const cluster=Math.sin(y*.83+side)+Math.cos(y*2.3);
      if(cluster>.22&&phase>.19) {
        const foot=project(riverBank(y,side)+side*(.22+Math.abs(phase)*.19),y);
        const size=2.4+Math.abs(phase)*3.1;
        const patch=banks[cluster>1?0:1];
        patch.moveTo(foot.x+size,foot.y);
        patch.ellipse(foot.x,foot.y,size,1.6+phase*.8,-.3,0,Math.PI*2);
        const stem=project(riverBank(y,side)+side*.21,y);
        for(let blade=-2;blade<=2;blade++) {
          reeds.moveTo(stem.x+blade,stem.y);
          reeds.lineTo(stem.x+blade*2,stem.y-4-(2-Math.abs(blade))*2);
        }
      }
    }
    strips.push({x0:Math.min(...shore.map(p=>p.x))-10,x1:Math.max(...shore.map(p=>p.x))+10,
      y0:Math.min(...shore.map(p=>p.y))-10,y1:Math.max(...shore.map(p=>p.y))+10,
      shore:polygon(shore),river:polygon([...left,...right.reverse()]),channel,bed,depths,gleam,outline,grains,reeds,banks});
  }
  const lake=polygon(Array.from({length:56},(_,i)=>{
    const a=i*Math.PI/28, variation=1+.07*Math.sin(a*5)+.035*Math.cos(a*9);
    return project(pond.x+Math.cos(a)*pond.rx*variation,pond.y+Math.sin(a)*pond.ry*variation);
  }));
  const island=polygon(Array.from({length:20},(_,i)=>{
    const a=i*Math.PI/10;
    return project(pond.x+.65+Math.cos(a)*.56,pond.y-.28+Math.sin(a)*.51);
  }));
  return {strips,lake,island};
}

// A continuous tint field gives the grass variation without repeating circles.
const tintBounds={x:-2500,y:-450,width:5000,height:2900};
let meadowTint:HTMLCanvasElement|undefined;
function getMeadowTint() {
  if(meadowTint)return meadowTint;
  const canvas=document.createElement("canvas");
  canvas.width=512; canvas.height=288;
  const ctx=canvas.getContext("2d")!;
  const image=ctx.createImageData(canvas.width,canvas.height);
  const hash=(x:number,y:number)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n);};
  function noise(x:number,y:number) {
    const ix=Math.floor(x),iy=Math.floor(y);
    const fade=(t:number)=>t*t*(3-2*t);
    const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
    const a=fade(x-ix),b=fade(y-iy);
    return mix(mix(hash(ix,iy),hash(ix+1,iy),a),mix(hash(ix,iy+1),hash(ix+1,iy+1),a),b);
  }
  for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++){
    const shade=noise(x/61,y/43)*.63+noise(x/21,y/16)*.26+noise(x/6,y/7)*.11-.5;
    const upland=isLandscapeProof?noise((x+y*.3)/35,y/18)*.65+noise(x/10,y/9)*.35-.5:0;
    const light=isLandscapeProof?noise((x-3)/26,(y-3)/17)-noise((x+3)/26,(y+3)/17):0;
    const edge=Math.min(1,x/18,y/18,(canvas.width-1-x)/18,(canvas.height-1-y)/18);
    const tint=isLandscapeProof?shade*.55+upland*.52+light*.53:shade;
    const color=isLandscapeProof?(tint>0?[189,185,97]:[29,66,42]):(shade>0?[211,190,117]:[48,81,54]);
    const index=(y*canvas.width+x)*4;
    image.data[index]=color[0];image.data[index+1]=color[1];image.data[index+2]=color[2];
    image.data[index+3]=Math.min(isLandscapeProof?146:83,Math.abs(tint)*(isLandscapeProof?450:255))*edge;
  }
  ctx.putImageData(image,0,0);
  return meadowTint=canvas;
}

type GroundTile={image:RenderSurface;bytes:number};
const groundTiles=new Map<string,GroundTile>();
let groundArt:Art|undefined, groundPlaces:City[]|undefined, groundBytes=0;
let groundBuilds=0, groundHits=0, groundDirect=0;
const groundTileSize=512;
const groundBudget=24*1024**2;

function drawGroundCached(ctx:CanvasRenderingContext2D,art:Art,left:number,top:number,width:number,height:number,density:number,places:City[],size=groundTileSize, zooming=false, scenerySeed?:string, geographyVersion?:number) {
  const scale = zooming ? .625 : density<=.375 ? .375 : density<=.625 ? .625 : 1;
  const detail = zooming || density>=.43;
  const draw = (graphics:CanvasRenderingContext2D,x:number,y:number,w:number,h:number) => {
    drawGround(graphics,art,x,y,w,h,detail ? Math.max(density,.43) : density,undefined,scenerySeed);
    drawTownGround(graphics,places,{left:x,top:y,right:x+w,bottom:y+h});
  };
  if((!zooming&&density>1)||width*height>20_000_000){
    groundDirect++;
    draw(ctx,left,top,width,height);
    return;
  }
  if(art!==groundArt||places!==groundPlaces){
    for(const tile of groundTiles.values())tile.image.dispose();
    groundTiles.clear();groundBytes=0;groundArt=art;groundPlaces=places;
  }
  const firstX=Math.floor(left/size),firstY=Math.floor(top/size);
  const lastX=Math.ceil((left+width)/size),lastY=Math.ceil((top+height)/size);
  if((lastX-firstX)*(lastY-firstY)*(size*scale+2)**2*4>groundBudget){
    groundDirect++;
    draw(ctx,left,top,width,height);
    return;
  }
  for(let y=firstY;y<lastY;y++)for(let x=firstX;x<lastX;x++){
    const key=size+":"+x+":"+y+":"+scale+":"+Number(detail)+":"+(scenerySeed??"")+":"+(geographyVersion??1);
    let tile=groundTiles.get(key);
    if(!tile){
      groundBuilds++;
      const canvas=document.createElement("canvas");
      // One texel of bleed prevents fractional-pixel seams while the camera pans.
      const pixels=size*scale;
      canvas.width=canvas.height=pixels+2;
      const graphics=canvas.getContext("2d",{alpha:false})!;
      graphics.setTransform(scale,0,0,scale,1-x*size*scale,1-y*size*scale);
      const bleed=1/scale;
      draw(graphics,x*size-bleed,y*size-bleed,size+2*bleed,size+2*bleed);
      tile={image:freezeSurface(canvas),bytes:canvas.width*canvas.height*4};
      groundBytes+=tile.bytes;
    } else {
      groundHits++;
      groundTiles.delete(key);
    }
    groundTiles.set(key,tile);
    ctx.drawImage(tile.image.source,1,1,size*scale,size*scale,x*size,y*size,size,size);
    while(groundBytes>groundBudget&&groundTiles.size>1){
      const oldest=groundTiles.keys().next().value!;
      const discarded=groundTiles.get(oldest)!;
      groundTiles.delete(oldest);groundBytes-=discarded.bytes;discarded.image.dispose();
    }
  }
}

let paths:{key:string;terrain:ReturnType<typeof terrainPaths>}|undefined;
let frameSprites={indexed:0,visible:0};

export function rendererStats(art: Art) {
  return {textures:art.grass?.pool.stats(),groundBytes:groundBytes+(meadowTint?meadowTint.width*meadowTint.height*4:0),walls:boundaryMemory(),layers:layerBytes,tileBuilds,tileHits,groundBuilds,groundHits,groundDirect,sprites:frameSprites,
    masks:[...masks.values()].reduce((sum,m)=>sum+m.opaque.byteLength,0)};
}

function drawGround(ctx: CanvasRenderingContext2D,art: Art,left: number,top: number,width: number,height: number,pixelsPerUnit:number, ground?:"grass"|"meadow",scenerySeed?:string) {
  ctx.fillStyle=material(ctx,art,"grass","#68734a");
  ctx.fillRect(left,top,width,height);
  if(isLandscapeProof&&!useEnvironmentArt&&daylightViews.has(art)){
    ctx.fillStyle="#3f79394c";
    ctx.fillRect(left,top,width,height);
  }
  if(!daylightViews.has(art)) {
    ctx.fillStyle="#74604422";
    ctx.fillRect(left,top,width,height);
  }
  if(useEnvironmentArt){ctx.fillStyle="#a6a17129";ctx.fillRect(left,top,width,height);}
  if(ground==="grass") return;
  if(paths?.key!==geographyKey)paths={key:geographyKey,terrain:terrainPaths()};
  const {terrain}=paths;
  const right=left+width,bottom=top+height;
  if(daylightViews.has(art)){
    const {x,y,width:w,height:h}=tintBounds;
    ctx.save();
    if(useEnvironmentArt)ctx.globalAlpha=.73;
    const offset=scenerySeed?seedHash(scenerySeed):0;
    ctx.drawImage(getMeadowTint(),x+(offset%419),y+((offset>>>9)%281),w,h);
    ctx.restore();
  }
  if(isUrbanProof&&!isFinishProof)drawUrbanRelief(ctx);
  if(ground==="meadow")return;
  const visible=terrain.strips.filter(s=>s.x0<=right&&s.x1>=left&&s.y0<=bottom&&s.y1>=top);
  ctx.fillStyle=material(ctx,art,"dirt","#8a805e");
  for(const strip of visible) ctx.fill(strip.shore);
  if(daylightViews.has(art)){
    ctx.fillStyle="#64593b38";
    for(const strip of visible)ctx.fill(strip.shore);
  }
  ctx.fillStyle=material(ctx,art,"water","#345853");
  for(const strip of visible) ctx.fill(strip.river);
  const lake=project(pond.x,pond.y);
  const showLake=lake.x+220>=left&&lake.x-220<=right&&lake.y+140>=top&&lake.y-140<=bottom;
  if(showLake) ctx.fill(terrain.lake);
  if(isLandscapeProof||useEnvironmentArt){
    ctx.fillStyle=useEnvironmentArt?"#64c4926b":"#1e9b9365";
    for(const strip of visible)ctx.fill(strip.river);
    ctx.fillStyle=useEnvironmentArt?"#167e875e":"#087c806e";
    for(const strip of visible)if(strip.channel&&!strip.depths)ctx.fill(strip.channel);
    ctx.fillStyle=useEnvironmentArt?"#10445580":"#126e8538";
    for(const strip of visible)if(strip.bed&&!strip.depths)ctx.fill(strip.bed);
    if(useEnvironmentArt){
      ctx.fillStyle="#0b425b24";
      for(const strip of visible)for(const depth of strip.depths??[])ctx.fill(depth);
      ctx.strokeStyle="#bce9d35c";ctx.lineWidth=.9;
      for(const strip of visible)ctx.stroke(strip.gleam);
    }
    ctx.strokeStyle="#d7edbb72";ctx.lineWidth=3;
    for(const strip of visible)ctx.stroke(strip.outline);
  }
  ctx.strokeStyle=daylightViews.has(art)?"#527b659b":"#a89b6ca0";ctx.lineWidth=2;
  for(const strip of visible) ctx.stroke(strip.outline);
  if(showLake) {
    ctx.stroke(terrain.lake);
    ctx.fillStyle=material(ctx,art,"grass","#68734a");
    ctx.fill(terrain.island);
  }
  if(isFinishProof||useEnvironmentArt)drawCarvedBanks(ctx,left,top,right,bottom,material(ctx,art,"dirt","#a68b62"));
  if(pixelsPerUnit>=.43&&!isFinishProof&&!useEnvironmentArt) {
    ctx.fillStyle="#9d9a7b";for(const strip of visible) ctx.fill(strip.grains[0]);
    ctx.fillStyle="#646a56";for(const strip of visible) ctx.fill(strip.grains[1]);
    ctx.fillStyle="#536b40";for(const strip of visible)ctx.fill(strip.banks[0]);
    ctx.fillStyle="#90866d";for(const strip of visible)ctx.fill(strip.banks[1]);
    ctx.strokeStyle="#7f8d56";ctx.lineWidth=1;for(const strip of visible)ctx.stroke(strip.reeds);
  }
}

const neighbors = [{ x: -1, y: 0 }, { x: 1, y: 0 }, { x: 0, y: -1 }, { x: 0, y: 1 }];
const plazaPieces = new Set(["fountain","stall","garden","marble-fountain","formal-garden","bronze-statue"]);

const roadCache = new WeakMap<Piece[], { road: Path2D; stone: Path2D; marble: Path2D; border: Path2D; inlay: Path2D }>();

function drawRoads(ctx: CanvasRenderingContext2D, art: Art, pieces: Piece[], anchors: RoadPoint[],places: City[]) {
  let paths=roadCache.get(pieces);
  if (!paths) {
    const network = new Set(pieces.filter(p => isRoad(p.kind) && !p.surface || isBridgeKind(p.kind)).flatMap(cellsOf).map(key));
    const paving = new Map(pieces.filter(p=>p.kind==="stone"||p.kind==="marble"||p.kind==="inlaid-stone")
      .map(p=>[key(p),p.kind]));
    const lightTiles=(p: Piece)=>cellsOf(p).some(cell=>neighbors.some(d=>{
      const surface=paving.get(key({x:cell.x+d.x,y:cell.y+d.y}));
      return surface==="marble"||surface==="inlaid-stone";
    }));
    paths = { road: new Path2D(), stone: new Path2D(), marble: new Path2D(), border: new Path2D(), inlay: new Path2D() };
    function box(path: Path2D, x: number, y: number, w: number, h: number) {
      const points = [project(x, y), project(x+w, y), project(x+w, y+h), project(x, y+h)];
      path.moveTo(points[0].x, points[0].y);
      for (const q of points.slice(1)) path.lineTo(q.x,q.y);
      path.closePath();
    }
    for (const p of pieces) {
      if (!gridRoadVisible(p,anchors,places)) continue;
      if (isBridgeKind(p.kind)) {
        if(p.adaptive&&p.facing){
          box(paths.road,p.x+.23,p.y-.01,.54,.66);
          box(paths.road,p.x+.23,p.y+footprint(p).y-.94,.54,.95);
        }else{
          box(paths.road,p.x-.01,p.y+.23,.66,.54);
          box(paths.road,p.x+footprint(p).x-.94,p.y+.23,.95,.54);
        }
      } else if (p.kind==="marble" || p.kind==="inlaid-stone") {
        box(paths.marble,p.x-.012,p.y-.012,1.024,1.024);
        box(paths.border,p.x+.045,p.y+.045,.91,.91);
        if(p.kind==="inlaid-stone") {
          box(paths.inlay,p.x+.04,p.y+.08,.92,.13);
          box(paths.inlay,p.x+.04,p.y+.79,.92,.13);
          box(paths.inlay,p.x+.41,p.y+.41,.18,.18);
        }
      } else if (p.kind === "stone" || (plazaPieces.has(p.kind) && (lightTiles(p) ||
        neighbors.filter(d => paving.has(key({ x: p.x+d.x, y: p.y+d.y }))).length >= 2))) {
        const area=footprint(p);
        box(p.kind!=="stone" && lightTiles(p) ? paths.marble : paths.stone,p.x-.005,p.y-.005,area.x+.01,area.y+.01);
      } else if (p.kind === "road") {
        box(paths.road,p.x+.24,p.y+.24,.52,.52);
        for (const d of neighbors) {
          if (!network.has(key({ x: p.x+d.x, y: p.y+d.y }))) continue;
          box(paths.road,p.x + (d.x < 0 ? -.016 : d.x > 0 ? .59 : .24),
            p.y + (d.y < 0 ? -.016 : d.y > 0 ? .59 : .24),
            d.x ? .43 : .52, d.y ? .43 : .52);
        }
      }
    }
    roadCache.set(pieces,paths);
  }
  ctx.fillStyle = material(ctx, art, "dirt", "#9e8c63"); ctx.fill(paths.road);
  ctx.fillStyle = material(ctx, art, "stone", "#9b8e76",false); ctx.fill(paths.stone);
  ctx.fillStyle = "#cabda0";ctx.fill(paths.marble);
  ctx.fillStyle = "#e2dbc7";ctx.fill(paths.border);
  ctx.fillStyle = "#7d857c";ctx.fill(paths.inlay);
}

export type RoadOverlay = {
  routes: TerritoryRoad[]; anchors: RoadPoint[]; active: boolean;
  draft: TerritoryRoad | null; selected: string | null; point: number | null; invalid: boolean;
};

const roadColors = {
  earth: ["#a88d5d", "#765e3c"], gravel: ["#c3b694", "#897959"],
  stone: ["#b6a990", "#706552"], imperial: ["#f1dfb6", "#a08761"],
} as const;

const territorialRoadGeometry = new WeakMap<TerritoryRoad, {
  anchors: RoadPoint[]; edges: Path2D[]; grains: Cell[];
}>();

function territoryRoadGeometry(route: TerritoryRoad, anchors: RoadPoint[]) {
  const cached = territorialRoadGeometry.get(route);
  if (cached?.anchors === anchors) return cached;
  const sampled = sampleRoad(route.points, anchors);
  if (sampled.length < 2) return;
  const width = roadWidth[route.material];
  const land:Cell[][]=[[]];
  for(const point of sampled){
    const wet=useEnvironmentArt&&point.x>riverBank(point.y,-1)&&point.x<riverBank(point.y,1);
    if(wet){
      if(land.at(-1)!.length)land.push([]);
    }else land.at(-1)!.push(point);
  }
  const edge = (offset: number) => {
    const path=new Path2D();
    for(const run of land){
      if(run.length<2)continue;
      const left: Cell[] = [], right: Cell[] = [];
      for (let i=0;i<run.length;i++) {
        const here=run[i], back=run[Math.max(0,i-1)], ahead=run[Math.min(run.length-1,i+1)];
        const dx=ahead.x-back.x, dy=ahead.y-back.y, length=Math.hypot(dx,dy)||1;
        left.push(project(here.x-dy/length*offset, here.y+dx/length*offset));
        right.push(project(here.x+dy/length*offset, here.y-dx/length*offset));
      }
      path.addPath(polygon([...left,...right.reverse()]));
    }
    return path;
  };
  const geometry = {
    anchors,
    edges: [edge(width * .5 + .19), edge(width * .5 + .075), edge(width * .5)],
    grains: route.material === "gravel" ? sampled.map(p => project(p.x, p.y)) : [],
  };
  territorialRoadGeometry.set(route, geometry);
  return geometry;
}

function drawTerritoryRoads(ctx: CanvasRenderingContext2D, art: Art, roads: RoadOverlay, zoom: number) {
  const draw = (route: TerritoryRoad, draft: boolean) => {
    const geometry = territoryRoadGeometry(route, roads.anchors);
    if (!geometry) return;
    const [shoulder, border, surface] = geometry.edges;
    const [fill,edge]=roadColors[route.material];
    ctx.save();
    ctx.globalAlpha=draft ? .78 : 1;
    if(!draft){
      ctx.fillStyle=useEnvironmentArt?"#8b785384":"#52654538";
      ctx.fill(shoulder);
    }
    ctx.fillStyle=draft ? roads.invalid ? "#a14c39" : "#ead69c" : edge;
    ctx.fill(border);
    ctx.fillStyle=material(ctx,art,route.material==="earth" || route.material==="gravel" ? "dirt" : "stone",fill);
    ctx.fill(surface);
    ctx.fillStyle=fill+(route.material==="gravel" ? "a8" : "62");
    ctx.fill(surface);
    if (route.material==="gravel") {
      ctx.save(); ctx.clip(surface);
      for (let i=0;i<geometry.grains.length;i++) {
        const {x,y}=geometry.grains[i];
        ctx.fillStyle=i%3 ? "#776a506c" : "#f4e5bcaa";
        ctx.fillRect(x+Math.sin(i*8)*6,y+Math.cos(i*13)*3,1.8,1.4);
      }
      ctx.restore();
    }
    if (route.material==="imperial") {
      ctx.strokeStyle="#fff3cc";
      ctx.lineWidth=1.35;
      ctx.stroke(surface);
    }
    ctx.restore();
  };
  for (const route of roads.routes) if (roads.draft?.id!==route.id) draw(route,false);
  if (roads.draft) draw(roads.draft,true);
  if (!roads.active) return;
  const label = (point: Cell, radius: number, color: string) => {
    const p=project(point.x,point.y);
    ctx.beginPath();ctx.arc(p.x,p.y,radius/zoom,0,Math.PI*2);
    ctx.fillStyle=color;ctx.fill();ctx.strokeStyle="#6d5637";ctx.lineWidth=1/zoom;ctx.stroke();
  };
  for (const point of roads.anchors) label(point,4,point.bridge ? "#97d4d6" : "#edd597");
  if (roads.draft) for (const road of roads.routes) if (road.id!==roads.draft.id) {
    for (const point of resolveRoadPoints(road.points,roads.anchors)) label(point,3,"#bba171");
  }
  const selected=roads.draft ?? roads.routes.find(route=>route.id===roads.selected);
  if (selected) resolveRoadPoints(selected.points,roads.anchors).forEach((point,i) =>
    label(point,6,i===roads.point ? "#fff3bc" : "#bba171"));
}

const frontAnchor: Partial<Record<Piece["kind"], Cell>> = {
  palace:{x:.49,y:.987}, citadel:{x:.50,y:.991}, cathedral:{x:.5,y:.988}, guildhall:{x:.50,y:.989},
  noblehouse:{x:.50,y:.991}, "marble-fountain":{x:.5,y:.988}, "bronze-statue":{x:.50,y:.989},
  "formal-garden":{x:.5,y:.99}, cypress:{x:.5,y:.991},
};

export function pieceThumbnail(art: Art | null, kind: Piece["kind"]) {
  if(kind==="sawmill"&&art?.["sawmill-luxury-prosperous"])return art["sawmill-luxury-prosperous"].url;
  if(extraBuilding(kind)&&art?.[kind])return art[kind].url;
  const borrowed=extraBuilding(kind)?.art;
  if(borrowed) return pieceThumbnail(art,borrowed);
  return (art?.[kind === "citadel" ? "citadel-luxury-rustic" : ""] ?? art?.[kind + "-0"] ?? art?.[kind] ??
    art?.[kind === "road" ? "dirt" : (kind === "stone" || kind==="marble" || kind==="inlaid-stone") ? "stone" : kind==="water-garden" ? "water" : ""])?.url;
}

export function pieceArtKey(piece: Piece, art: Art) {
  const { kind, facing, stage, appearanceStage, luxury } = piece;
  const variant = kind + "-luxury-" + (luxury ?? "rustic");
  const angle = facing === 1 ? "-rear" : "-front";
  if (art[variant + angle]) return variant + angle;
  if (art[variant + "-front"]) return variant + "-front";
  if (luxury === "prosperous" && art[kind + "-luxury-noble-front"]) {
    const established = kind + "-prosperous-" + facing;
    if (art[established]) return established;
    if (art[kind]) return kind;
  }
  if(kind==="sawmill"){
    const sawmill=luxury==="imperial"?"sawmill-luxury-imperial":"sawmill-luxury-prosperous";
    if(art[sawmill])return sawmill;
  }
  const borrowed=extraBuilding(kind)?.art;
  if(borrowed)return art[kind]?kind:pieceArtKey({...piece,kind:borrowed,luxury:undefined},art);
  if (kind === "citadel") {
    const key = "citadel-luxury-" + (luxury ?? "royal");
    return art[key] ? key : "citadel";
  }
  if (hasLuxuryArt(kind) && luxury) {
    const key = luxury === "royal" ? kind+"-luxury-royal-0" :
      luxury === "rustic" || luxury === "prosperous" ? kind+"-"+luxury+"-"+facing :
      kind+"-luxury-"+luxury+"-"+facing;
    if (art[key]) return key;
  }
  if(daylightViews.has(art)&&kind==="tree"&&art["leafy-tree"]&&Math.abs(piece.x*13+piece.y*7)%5<3)return "leafy-tree";
  if (daylightViews.has(art) && (kind === "tree" || kind === "conifers") && art["cozy-"+kind]) return "cozy-"+kind;
  const stageKey = kind+"-"+(appearanceStage ?? stage)+"-"+facing, facingKey = kind+"-"+facing;
  if (art[stageKey]) return stageKey;
  if (art[facingKey]) return facingKey;
  return kind;
}

const millAxles: Record<string, Cell> = {
  "mill-body-rustic":{x:.39,y:.39},
  "mill-body-prosperous":{x:.39,y:.47},
  "mill-body-noble":{x:.39,y:.46},
  "mill-body-royal":{x:.39,y:.47},
  "mill-body-imperial":{x:.39,y:.45},
};
const turningMillViews = new WeakMap<Art,Art>();
const turningMills = new WeakSet<Art>();

export function withTurningMills(art: Art) {
  let view = turningMillViews.get(art);
  if (!view) {
    view = {...art};
    turningMillViews.set(art,view);
    turningMills.add(view);
    if (daylightViews.has(art)) daylightViews.add(view);
  }
  return view;
}

function spriteBox(piece: Piece, art: Art, terrain = false) {
  const body = "mill-body-" + (piece.luxury ?? "rustic");
  const baseArt = terrain && turningMills.has(art) && piece.kind === "mill" && piece.facing === 0 &&
    art[body] && art["mill-rotor"] ? body : pieceArtKey(piece,art);
  const nearWater=useEnvironmentArt&&Math.abs(piece.x+.5-riverBank(piece.y+.5,piece.x<riverBank(piece.y+.5,-1)?-1:1))<2.3;
  const variationSeed=(piece.x*37+piece.y*13)%7;
  const environmentKey=useEnvironmentArt?({
    tree:nearWater?"env-willow":"env-oak",
    conifers:variationSeed<2?"env-oak":"env-pine",
    shrub:"env-shrub",rock:"env-rock",outcrop:"env-rock",flowers:"env-rush",
  } as Partial<Record<Piece["kind"],string>>)[piece.kind]:undefined;
  const artKey=environmentKey&&art[environmentKey]?environmentKey:baseArt;
  const asset = art[artKey];
  const width = spriteWidth(piece,baseArt) || (environmentKey?52:undefined);
  if (!asset || !width) return null;
  const variation=(isUrbanProof||useEnvironmentArt)&&["tree","conifers","shrub"].includes(piece.kind)?
    .81+((piece.x*53+piece.y*97)%19)/44+((isFinishProof||useEnvironmentArt)? .13*Math.sin(piece.x*.43+piece.y*.31):0):1;
  const canopy=artKey==="env-oak"?1.22:artKey==="env-willow"?1.26:artKey==="env-pine"?.79:1;
  const w=width*variation*canopy;
  const area = footprint(piece);
  const center = project(piece.x + area.x / 2, piece.y + area.y / 2);
  const h = w * asset.height / asset.width * (isUrbanProof&&isBridgeKind(piece.kind)?5/6:1);
  const lotSpan = area.x + area.y;
  const visibleGroundSpan = piece.kind === "citadel" ? Math.min(lotSpan,w/HALF_WIDTH) : lotSpan;
  const base = visibleGroundSpan * HALF_HEIGHT * .49;
  const bottom = center.y + ((piece.kind === "tree" || piece.kind==="cypress") ? 4 : isBridgeKind(piece.kind) ? 31 : base);
  const mirror = isBridgeKind(piece.kind) || (canTurn(piece.kind) && piece.facing === 1 && !artKey.endsWith("-rear") &&
    (artKey.endsWith("-front") || !(hasStageArt(piece.kind)||hasStageArt(extraBuilding(piece.kind)?.art)) ||
      artKey.endsWith("-luxury-royal-0")||artKey.startsWith("sawmill-luxury-")||artKey===piece.kind));
  const anchor = frontAnchor[piece.kind] ?? {x:.5,y:1};
  const dedicatedLuxury = artKey in millAxles || Boolean(piece.luxury && artKey.startsWith(piece.kind + "-luxury-" + piece.luxury) &&
    (artKey.endsWith("-front") || artKey.endsWith("-rear")));
  return { asset, artKey, x: center.x-w*(mirror ? 1-anchor.x : anchor.x), y: bottom-h*anchor.y, w,h,center,mirror,dedicatedLuxury };
}

function spriteDepth(a: Piece, b: Piece) {
  const span = (piece: Piece) => { const bounds = footprint(piece); return bounds.x + bounds.y; };
  return a.x+a.y+span(a) - b.x-b.y-span(b) || a.x-b.x;
}

type SpriteBox = NonNullable<ReturnType<typeof spriteBox>>;
type Scene = { art: Art; entries: { piece: Piece; box: SpriteBox }[] };
const sceneCache = new WeakMap<Piece[], Scene>();

function sceneSprites(pieces: Piece[], art: Art) {
  const cached = sceneCache.get(pieces);
  if (cached?.art === art) return cached.entries;
  const entries = [...pieces].sort(spriteDepth).flatMap(piece => {
    const box = spriteBox(piece, art, true);
    return box ? [{ piece, box }] : [];
  });
  sceneCache.set(pieces, { art, entries });
  return entries;
}

export function windmillRotors(pieces: Piece[], art: Art) {
  return sceneSprites(pieces,art).flatMap(({piece,box}) => {
    const axle = millAxles[box.artKey];
    if (!axle) return [];
    return [{id:key(piece), x:box.x+axle.x*box.w, y:box.y+axle.y*box.h,
      size:box.w*.95, towerArt:box.asset.url, towerLod:box.asset.lod}];
  });
}

export function ambientScenery(pieces: Piece[], art: Art): AmbientScene {
  const chimney: Record<string, Cell> = {
    "townhouse-luxury-prosperous-front": {x:.82,y:.04},
    "noblehouse-luxury-prosperous-front": {x:.79,y:.04},
    "palace-luxury-prosperous-front": {x:.29,y:.06},
    "sawmill-luxury-rustic-front": {x:.76,y:.04},
    "townhouse-luxury-rustic-front": {x:.76,y:.04},
    "townhouse-luxury-noble-front": {x:.65,y:.03},
  };
  const scene: AmbientScene = {chimneys: [], flags: [], groves: []};
  for (const {piece, box} of sceneSprites(pieces, art)) {
    const point = chimney[box.artKey];
    if (point) scene.chimneys.push({x:box.x + (box.mirror ? 1-point.x : point.x)*box.w, y:box.y + point.y*box.h});
    if (piece.kind === "hall" || piece.kind === "market" || piece.kind === "plaza" || piece.kind === "barracks") {
      scene.flags.push({point: {x:box.center.x+box.w*.42, y:box.y+box.h-2},
        color: piece.ornament === "wine" || piece.kind === "market" ? "#a4474e" : "#31766a"});
    }
    if ((piece.kind === "tree" || piece.kind === "conifers" || piece.kind === "orchard") && (piece.x+piece.y)%2===0) {
      scene.groves.push({x:box.center.x+box.w*.22, y:box.y+box.h-4});
    }
  }
  return scene;
}

export function spriteObscures(point: Cell, pieces: Piece[], art: Art) {
  return sceneSprites(pieces, art).some(({piece, box}) => {
    if (box.center.y <= point.y || isBridgeKind(piece.kind)) return false;
    const u = (point.x - box.x) / box.w, v = (point.y - box.y) / box.h;
    return u >= 0 && u < 1 && v >= 0 && v < 1 && hitSprite(box.asset, box.mirror ? 1-u : u, v);
  });
}

export function pieceAt(point: Cell, camera: Camera, width: number, height: number, pieces: Piece[], art: Art) {
  const world = worldPoint(point, camera, width, height);
  const entries = sceneSprites(pieces, art);
  for (let i=entries.length-1; i>=0; i--) {
    const { piece, box } = entries[i];
    if((isUrbanProof||useEnvironmentArt)&&isBridgeKind(piece.kind)){
      if(modularBridgeContains(piece,world))return piece;
      continue;
    }
    const u = (world.x - box.x) / box.w;
    const v = (world.y - box.y) / box.h;
    if (u < 0 || v < 0 || u >= 1 || v >= 1) continue;
    if (hitSprite(box.asset,box.mirror ? 1-u : u,v)) return piece;
  }
  const cell = key(tileAt(point, camera, width, height));
  return pieces.find(piece => cellsOf(piece).some(candidate => key(candidate) === cell));
}

const paintedTextures=new WeakMap<BitmapTexture,HTMLCanvasElement>();
function paintedTexture(texture:BitmapTexture) {
  const prior=paintedTextures.get(texture);
  if(prior)return prior;
  const canvas=document.createElement("canvas");
  const scale=Math.min(1,240/Math.max(texture.width,texture.height));
  canvas.width=Math.max(1,Math.round(texture.width*scale));canvas.height=Math.max(1,Math.round(texture.height*scale));
  const ctx=canvas.getContext("2d")!;
  ctx.drawImage(texture.source,0,0,canvas.width,canvas.height);
  ctx.globalCompositeOperation="source-atop";
  const glaze=ctx.createLinearGradient(0,0,canvas.width,canvas.height);
  glaze.addColorStop(0,"#ffe1a136");glaze.addColorStop(.42,"#e5af6221");
  glaze.addColorStop(.7,"#61727513");glaze.addColorStop(1,"#3f49452c");
  ctx.fillStyle=glaze;ctx.fillRect(0,0,canvas.width,canvas.height);
  paintedTextures.set(texture,canvas);
  return canvas;
}

function drawSprite(ctx: CanvasRenderingContext2D, box: SpriteBox, pixelsPerUnit: number, painted=false): boolean {
  const {asset}=box;
  const preferSmall=!!asset.lod&&Math.max(box.w,box.h)*pixelsPerUnit<155;
  const primary=preferSmall ? asset.lod! : asset.url;
  const secondary=preferSmall ? asset.url : asset.lod;
  let texture: BitmapTexture|undefined=asset.pool.get(primary);
  if(!texture&&secondary&&asset.pool.peek(secondary)) texture=asset.pool.get(secondary);
  if(!texture) return false;
  const source=painted?paintedTexture(texture):texture.source;
  if (box.mirror) {
    ctx.save();
    ctx.translate(box.x+box.w,box.y);
    ctx.scale(-1,1);
    ctx.drawImage(source,0,0,box.w,box.h);
    ctx.restore();
  } else ctx.drawImage(source,box.x,box.y,box.w,box.h);
  return Boolean(asset.pool.peek(primary));
}

function drawLuxury(ctx: CanvasRenderingContext2D, box: SpriteBox, piece: Piece) {
  if (!piece.luxury||piece.luxury==="rustic"||(piece.luxury==="prosperous"&&hasLuxuryArt(piece.kind))) return;
  const range=Math.max(8,Math.min(34,box.w*.24));
  const floor=box.y+box.h-4;
  for (const side of piece.luxury==="prosperous"?[1]:[-1,1]) {
    const x=box.center.x+side*range, y=floor-5;
    ctx.fillStyle="#4e402b56";
    ctx.beginPath();ctx.ellipse(x+2,y+3,8,3.1,0,0,2*Math.PI);ctx.fill();
    ctx.fillStyle=piece.luxury==="imperial"?"#ded7c3":piece.luxury==="royal"?"#a3a4a0":"#b18860";ctx.fillRect(x-5,y-2,10,4.5);
    ctx.fillStyle=piece.luxury==="imperial"?"#e7ba63":"#ead5a0";ctx.fillRect(x-5.5,y-3,11,1.6);
    for (let i=0;i<4;i++) {
      ctx.fillStyle=i%2 ? "#708346" : "#53663b";
      ctx.beginPath();ctx.ellipse(x-4+i*2.8,y-4.5-i%2,2.8,2.3,0,0,2*Math.PI);ctx.fill();
      ctx.fillStyle=piece.ornament==="teal" ? "#b5d4af" : "#d9a781";
      ctx.fillRect(x-4+i*2.8,y-6-i%2,1.35,1.2);
    }
    if (piece.luxury==="imperial") {
      const pole=x+side*7;
      ctx.fillStyle="#7d6750";ctx.fillRect(pole-1,y-16,2,19);
      ctx.fillStyle="#e1ba72";ctx.fillRect(pole-2.7,y-22,5.4,6);
      ctx.fillStyle="#fff0bc";ctx.fillRect(pole-1.4,y-21,2.8,3);
      ctx.fillStyle="#7b6049";ctx.fillRect(pole-3.2,y-23,6.4,1.5);
    }
  }
}

function drawStandard(ctx: CanvasRenderingContext2D, box: SpriteBox, facing: 0 | 1, ornament: "teal" | "wine") {
  const x = box.center.x+(facing ? 1 : -1)*box.w*.39;
  const y = box.y+box.h-8;
  ctx.fillStyle = "#735537";
  ctx.fillRect(x-.7,y-24,1.4,24);
  ctx.fillStyle = ornament === "teal" ? "#31746d" : "#8e424a";
  ctx.beginPath();
  ctx.moveTo(x,y-22);
  ctx.lineTo(x+9,y-20);
  ctx.lineTo(x+9,y-8);
  ctx.lineTo(x+4.5,y-11);
  ctx.lineTo(x,y-9);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#e4bd78";
  ctx.lineWidth = .75;
  ctx.stroke();
}

function tile(ctx: CanvasRenderingContext2D, { x, y }: Cell) {
  region(ctx, [project(x,y), project(x+1,y), project(x+1,y+1), project(x,y+1)]);
}

let townGround: { places:City[]; land: Path2D; towns: { outline: Path2D; center: Cell; radius: number }[];
  gradients: WeakMap<CanvasRenderingContext2D, CanvasGradient[]> } | undefined;

function drawTownGround(ctx: CanvasRenderingContext2D,places: City[], bounds: Bounds) {
  let cached = townGround;
  if (cached?.places !== places) {
    const land = new Path2D();
    land.rect(-SIZE*HALF_WIDTH*1.6,-1800,SIZE*HALF_WIDTH*3.2,6000);
    const banks = (side: -1 | 1) => Array.from({ length:(SIZE+8)*4+1 }, (_,i) => {
      const y = -4 + i*.25;
      return project(riverBank(y, side) + side*.14, y);
    });
    [...banks(-1), ...banks(1).reverse()].forEach(({x,y},i) => i ? land.lineTo(x,y) : land.moveTo(x,y));
    land.closePath();
    const towns = places.map(city => {
      const circle = city.wall;
      return {
        outline: polygon(boundaryPoints(circle).map(({x,y}) => project(x,y))),
        center: project(circle.x,circle.y), radius: circle.radius,
      };
    });
    cached = { places,land,towns,gradients:new WeakMap() };
    townGround = cached;
  }
  const onscreen = cached.towns.some(({center,radius}) => center.x+radius*52 >= bounds.left &&
    center.x-radius*52 <= bounds.right && center.y+radius*26 >= bounds.top && center.y-radius*26 <= bounds.bottom);
  if (!onscreen) return;
  let gradients = cached.gradients.get(ctx);
  if (!gradients) {
    gradients = cached.towns.map(({center,radius},i) => {
      const wash = ctx.createRadialGradient(center.x,center.y,12,center.x,center.y,radius*53);
      wash.addColorStop(0, isLandscapeProof?(i===0?"#d5bd85a1":"#b4a97174"):["#c6a77862","#b5a46b47","#b7aa7540"][Math.min(i,2)]);
      wash.addColorStop(.78,["#b2976b3b","#b0a0682b","#b7aa751e"][Math.min(i,2)]);
      wash.addColorStop(1,"#a4906021");
      return wash;
    });
    cached.gradients.set(ctx, gradients);
  }
  ctx.save();
  ctx.clip(cached.land,"evenodd");
  cached.towns.forEach(({outline,center,radius},i) => {
    if (center.x+radius*52 < bounds.left || center.x-radius*52 > bounds.right ||
        center.y+radius*26 < bounds.top || center.y-radius*26 > bounds.bottom) return;
    ctx.fillStyle = gradients[i];
    ctx.fill(outline);
  });
  ctx.restore();
}

function drawLakePiece(ctx: CanvasRenderingContext2D, art: Art, piece: Piece) {
  const {x,y}=piece, area=footprint(piece);
  const shore=Array.from({length:42},(_,i)=>{
    const t=i*Math.PI/21, swell=1+.085*Math.sin(t*3)+.05*Math.cos(t*7);
    return project(x+area.x/2+Math.cos(t)*1.78*swell,y+area.y/2+Math.sin(t)*1.21*swell);
  });
  region(ctx,shore);
  ctx.fillStyle=material(ctx,art,"water","#547b75");
  ctx.fill();
  ctx.strokeStyle="#b6ad7fbd";
  ctx.lineWidth=3;
  ctx.stroke();
  const tuft=project(x+2.9,y+1.1);
  ctx.beginPath();ctx.ellipse(tuft.x,tuft.y,5.7,2.5,-.25,0,Math.PI*2);
  ctx.fillStyle="#75905c";ctx.fill();
}

type Bounds = {left:number;top:number;right:number;bottom:number};
type SceneEntry = Scene["entries"][number];
type WallModule = ReturnType<typeof boundaryModules>[number];
const visibleBox=(box: SpriteBox,b: Bounds)=>box.x+box.w>=b.left&&box.y+box.h>=b.top&&box.x<=b.right&&box.y<=b.bottom;

function paintObjects(ctx: CanvasRenderingContext2D,items: SceneEntry[],walls: WallModule[],bounds:Bounds,opacity:number,scale:number,shadows = true,vectorWalls = false) {
  let complete=true;
  if(shadows&&scale>=(isLandscapeProof?.39:.53)) {
    for(const {box,piece} of items) {
      if(isBridgeKind(piece.kind)||piece.kind==="crop"||piece.kind==="flowers"||piece.kind==="garden") continue;
      const radius=box.w*.57;
      if(isLandscapeProof||useEnvironmentArt){
        const area=footprint(piece);
        const base=project(piece.x+area.x/2,piece.y+area.y/2);
        ctx.fillStyle="#2c3b2247";
        ctx.beginPath();
        ctx.ellipse(base.x+5,base.y+4,Math.min(radius,19*(area.x+area.y)),Math.min(radius*.36,9*(area.x+area.y)),0,0,2*Math.PI);
        ctx.fill();
      }
      ctx.save();
      ctx.translate(box.center.x+8,box.center.y+7);
      ctx.scale(radius,radius*.52);
      const shade=ctx.createRadialGradient(-.094,0,.031,0,0,.969);
      shade.addColorStop(0,"#1920157f");
      shade.addColorStop(1,"#19201500");
      ctx.fillStyle=shade;
      ctx.fillRect(-1,-1,2,2);
      ctx.restore();
    }
  }
  let cursor=0;
  function paintWalls(depth:number) {
    const alpha=ctx.globalAlpha;
    ctx.globalAlpha=opacity*alpha;
    while(cursor<walls.length&&walls[cursor].depth<=depth) {
      const module=walls[cursor++];
      const at=project(module.x,module.y);
      if(at.x+63<bounds.left||at.x-63>bounds.right||at.y+36<bounds.top||at.y-(isLandscapeProof?101:84)>bounds.bottom) continue;
      if(vectorWalls&&opacity===1) drawBoundaryVector(ctx,module);
      else {
        const {stamp,x,y,width,height}=boundaryStamp(module,scale);
        ctx.drawImage(stamp,x,y,width,height);
      }
    }
    ctx.globalAlpha=alpha;
  }
  for(const {box,piece} of items) {
    const area=footprint(piece);
    const depth=piece.x+piece.y+area.x+area.y;
    if(cursor<walls.length&&walls[cursor].depth<=depth) paintWalls(depth);
    if((isUrbanProof||useEnvironmentArt)&&isBridgeKind(piece.kind))drawModularBridge(ctx,piece);
    else complete=drawSprite(ctx,box,scale,isFinishProof&&receivesPaintedLight(piece))&&complete;
    if(piece.kind!=="citadel"&&!box.dedicatedLuxury) drawLuxury(ctx,box,piece);
    if(piece.kind==="hall"&&piece.ornament&&piece.ornament!=="plain") drawStandard(ctx,box,piece.facing,piece.ornament);
  }
  if(cursor<walls.length) paintWalls(Infinity);
  return complete;
}

const tileSize=384;
const layerBudget=(Capacitor.isNativePlatform()?8:16)*1024**2;
type LayerTile = RenderSurface & {lastUsed:number;frame:number};
const layerTiles=new Map<string,LayerTile>();
let layerBytes=0;
let renderFrame=0;
let tileBuilds=0,tileHits=0;
let layerWake:ReturnType<typeof setTimeout>|undefined;
let layerWakeAt=Infinity;
type LayerScene = {pieces:Piece[];art:Art;places:City[]};
let layerScene:LayerScene|undefined;
function releaseLayer(key:string) {
  const tile=layerTiles.get(key);
  if(!tile) return;
  layerBytes-=tile.width*tile.height*4;
  layerTiles.delete(key);
  tile.dispose();
}

function trimLayers() {
  const now=performance.now();
  let deadline=Infinity;
  for(const [key,tile] of layerTiles) {
    if(tile.frame===renderFrame) continue;
    if(now-tile.lastUsed>=12000) releaseLayer(key);
    else deadline=Math.min(deadline,tile.lastUsed+12000);
  }
  if(deadline!==layerWakeAt) {
    if(layerWake) clearTimeout(layerWake);
    layerWakeAt=deadline;
    layerWake=Number.isFinite(deadline)?setTimeout(()=>{
      layerWake=undefined;layerWakeAt=Infinity;trimLayers();
    },Math.max(1,deadline-now+15)):undefined;
  }
}

function drawObjectTiles(
  ctx:CanvasRenderingContext2D,scene:LayerScene,items:SceneEntry[],
  walls:WallModule[],bounds:Bounds,opacity:number,pixelsPerUnit:number,zooming=false,limits?:Bounds,
) {
  if(layerScene?.pieces!==scene.pieces||layerScene?.art!==scene.art||layerScene?.places!==scene.places) {
    for(const key of layerTiles.keys()) releaseLayer(key);
    layerScene=scene;
  }
  const scale=zooming || pixelsPerUnit>=.48 ? .75 : .5;
  const now=performance.now();
  const startX=Math.max(Math.floor(bounds.left/tileSize),Math.floor((limits?.left??-SIZE*HALF_WIDTH)/tileSize)-1);
  const startY=Math.max(Math.floor(bounds.top/tileSize),Math.floor((limits?.top??0)/tileSize)-2);
  const stopX=Math.min(Math.ceil(bounds.right/tileSize),Math.ceil((limits?.right??SIZE*HALF_WIDTH)/tileSize)+1);
  const stopY=Math.min(Math.ceil(bounds.bottom/tileSize),Math.ceil((limits?.bottom??SIZE*HALF_HEIGHT*2)/tileSize)+1);
  for(let y=startY;y<stopY;y++) for(let x=startX;x<stopX;x++) {
    const tile={left:x*tileSize,top:y*tileSize,right:(x+1)*tileSize,bottom:(y+1)*tileSize};
    const id=[scale,opacity,x,y].join(",");
    const cached=layerTiles.get(id);
    if(cached) {
      tileHits++;
      cached.lastUsed=now;cached.frame=renderFrame;
      layerTiles.delete(id);layerTiles.set(id,cached);
      ctx.drawImage(cached.source,tile.left,tile.top,tileSize,tileSize);
      continue;
    }
    const edge=48;
    const extended={left:tile.left-edge,top:tile.top-edge,right:tile.right+edge,bottom:tile.bottom+edge};
    const selected=items.filter(({box})=>visibleBox(box,extended));
    const nearbyWalls=walls.filter(module=>{
      const at=project(module.x,module.y);
      return at.x+63>=tile.left&&at.x-63<=tile.right&&at.y+36>=tile.top&&at.y-84<=tile.bottom;
    });
    if(!selected.length&&!nearbyWalls.length) continue;
    tileBuilds++;
    const surface=document.createElement("canvas");
    surface.width=surface.height=tileSize*scale;
    const graphics=surface.getContext("2d")!;
    graphics.scale(scale,scale);
    graphics.translate(-tile.left,-tile.top);
    const ready=paintObjects(graphics,selected,nearbyWalls,tile,opacity,scale);
    ctx.drawImage(surface,tile.left,tile.top,tileSize,tileSize);
    if(ready) {
      const entry=Object.assign(freezeSurface(surface),{lastUsed:now,frame:renderFrame});
      layerTiles.set(id,entry);
      layerBytes+=entry.width*entry.height*4;
      while(layerBytes>layerBudget&&layerTiles.size>1) releaseLayer(layerTiles.keys().next().value!);
    } else {
      surface.width=surface.height=0;
    }
  }
}

export type DrawOptions = {
  objectExtent?: Bounds;
  entrances?: readonly Cell[];
  gridPlaces?: City[];
  objectAlpha?:number;
  waterAt?: (x:number,y:number)=>boolean;
  terrain?: (graphics:CanvasRenderingContext2D, area:Bounds, pixelsPerUnit:number,texture:CanvasPattern|null) => void;
  scenerySeed?:string;
  geographyVersion?:number;
  ground?:"empty"|"grass"|"meadow"; groundCache?:boolean; groundTileSize?:number;
  shadows?:boolean; tiles?:boolean; vectorWalls?:boolean;
  zoomTerrain?:boolean; zoomObjects?:boolean;
  measure?: (phase: "terrain" | "roads" | "objects", duration: number) => void;
};

export function drawValley(
  ctx: CanvasRenderingContext2D, width: number, height: number, camera: Camera, art: Art, pieces: Piece[],
  selection: Piece | null, preview: { piece: Piece; valid: boolean } | null, editing: boolean,
  showLimits: boolean, opacity: number,
  settled: { cell: Cell; progress: number; color?:string } | null, roads: RoadOverlay,
  foundingPreview: { circle: WallCircle; valid: boolean } | null, places = cities, audit?:DrawOptions,
) {
  const left = camera.x - width / (2 * camera.zoom);
  const top = camera.y - height / (2 * camera.zoom);
  const right=left+width/camera.zoom, bottom=top+height/camera.zoom;
  const pixelsPerUnit=camera.zoom*Math.abs(ctx.getTransform().a);
  const pool=art.grass?.pool;
  pool?.begin();
  renderFrame++;
  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);
  const drawBase=(graphics:CanvasRenderingContext2D,area:Bounds)=>{
    const start = audit?.measure && performance.now();
    const regionWidth=area.right-area.left,regionHeight=area.bottom-area.top;
    if(audit?.terrain) {const grass=material(graphics,art,"grass","#899458",false);
      audit.terrain(graphics,area,pixelsPerUnit,typeof grass==="string"?null:grass);}
    else if(audit?.ground==="empty") {
      graphics.fillStyle="#68734a";
      graphics.fillRect(area.left,area.top,regionWidth,regionHeight);
    } else {
      if(audit?.ground||audit?.groundCache===false) {
        drawGround(graphics,art,area.left,area.top,regionWidth,regionHeight,pixelsPerUnit,
          audit.ground==="grass"||audit.ground==="meadow"?audit.ground:undefined,audit.scenerySeed);
        if(!audit.ground) drawTownGround(graphics,places,area);
      } else drawGroundCached(graphics,art,area.left,area.top,regionWidth,regionHeight,pixelsPerUnit,places,audit?.groundTileSize,audit?.zoomTerrain,audit?.scenerySeed,audit?.geographyVersion);
    }
    for(const piece of pieces) if(piece.kind==="water-garden") {
      const at=project(piece.x+2,piece.y+1.5);
      if(at.x+160>=area.left&&at.x-160<=area.right&&at.y+80>=area.top&&at.y-80<=area.bottom) drawLakePiece(graphics,art,piece);
    }
    const painted = audit?.measure && performance.now();
    if (start !== undefined && painted !== undefined) audit?.measure?.("terrain",painted-start);
    if(isUrbanProof||useEnvironmentArt) drawUrbanGround(graphics,pieces,places,material(graphics,art,"stone","#b8a58b",false),audit?.waterAt);
    drawRoads(graphics,art,pieces,roads.anchors,places);
    drawTerritoryRoads(graphics,art,roads,camera.zoom);
    if (painted !== undefined) audit?.measure?.("roads",performance.now()-painted);
  };
  drawBase(ctx,{left,top,right,bottom});

  if (editing) {
    ctx.strokeStyle = "#f3e9bf54"; ctx.lineWidth = .65;
    ctx.beginPath();
    if(audit?.gridPlaces) for(const city of audit.gridPlaces) {
      for(let x=city.bounds.min.x;x<=city.bounds.max.x;x++)for(let y=city.bounds.min.y;y<=city.bounds.max.y;y++)if(contains(city.bounds,{x,y})){tile(ctx,{x,y});ctx.stroke();}
    } else for (let i = 0; i <= SIZE; i++) {
      let a=project(0,i), b=project(SIZE,i);
      ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y);
      a=project(i,0); b=project(i,SIZE);
      ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y);
    }
    ctx.stroke();
  }
  if (showLimits) {
    ctx.setLineDash([9 / camera.zoom, 5 / camera.zoom]);
    ctx.lineWidth = 1.6 / camera.zoom;
    for (const city of places) {
      region(ctx, boundaryPoints(city.wall).map(({ x,y }) => project(x,y)));
      ctx.strokeStyle = "#f7df9ce8";
      ctx.fillStyle = "#e7d4a312";
      ctx.fill();
      ctx.stroke();
    }
    ctx.setLineDash([]);
    if (!editing) for (const city of places) {
      const { min, max } = city.bounds;
      const x = max.x+1, y = max.y+1;
      if(city.bounds.circle){
        ctx.fillStyle="#e9df9c26";
        ctx.strokeStyle="#e9df9c8c";
        for(let i=min.x;i<=max.x;i++) for(let j=min.y;j<=max.y;j++) if(contains(city.bounds,{x:i,y:j})){
          tile(ctx,{x:i,y:j});ctx.fill();ctx.stroke();
        }
        continue;
      }
      region(ctx, [project(min.x,min.y), project(x,min.y), project(x,y), project(min.x,y)]);
      ctx.fillStyle = "#e9df9c26";
      ctx.strokeStyle = "#e9df9cb8";
      ctx.fill();
      ctx.stroke();
    }
  }
  if (foundingPreview) {
    region(ctx,boundaryPoints(foundingPreview.circle).map(({x,y})=>project(x,y)));
    ctx.fillStyle=foundingPreview.valid ? "#94d3b844" : "#b456464d";
    ctx.strokeStyle=foundingPreview.valid ? "#d0f3c6" : "#f4b29d";
    ctx.lineWidth=1.8/camera.zoom;
    ctx.fill();
    ctx.stroke();
  }
  if (editing) {
    ctx.fillStyle = "#e9df9c15";
    for (const city of places) {
      const bounds = city.bounds;
      for (let x = bounds.min.x; x <= bounds.max.x; x++) for (let y = bounds.min.y; y <= bounds.max.y; y++) {
        if(contains(bounds,{x,y})){tile(ctx, { x,y }); ctx.fill();}
      }
    }
  }
  for (const spot of [selection, preview?.piece]) {
    if (!spot) continue;
    ctx.fillStyle = spot === selection ? "#f2df8466" : preview?.valid ? "#e2ed9977" : "#cd605688";
    ctx.strokeStyle = spot === selection ? "#ffe4a0" : preview?.valid ? "#ecebc0" : "#ffd6b9";
    ctx.lineWidth = 1.6;
    for (const cell of cellsOf(spot)) { tile(ctx,cell); ctx.fill(); ctx.stroke(); }
  }

  const indexed=sceneSprites(pieces,art);
  const bounds={left,top,right,bottom};
  const sprites=indexed.filter(({box})=>visibleBox(box,bounds));
  frameSprites={indexed:indexed.length,visible:sprites.length};
  const walls=opacity ? boundaryModules(pieces,places,audit?.entrances) : [];
  const objectStart = audit?.measure && performance.now();
  ctx.save();
  ctx.globalAlpha*=audit?.objectAlpha??1;
  const tiled = audit?.zoomObjects || pixelsPerUnit<=.90;
  if(audit?.tiles!==false&&!audit?.vectorWalls&&audit?.shadows!==false&&indexed.length+walls.length>=35&&tiled&&(opacity===0||opacity===1)) {
    drawObjectTiles(ctx,{pieces,art,places},indexed,walls,bounds,opacity,pixelsPerUnit,audit?.zoomObjects,audit?.objectExtent);
  } else {
    paintObjects(ctx,sprites,walls,bounds,opacity,audit?.zoomObjects ? Math.min(.75,pixelsPerUnit) : pixelsPerUnit,
      audit?.shadows,audit?.vectorWalls);
  }
  ctx.restore();
  if (objectStart !== undefined) audit?.measure?.("objects",performance.now()-objectStart);
  if (settled) {
    const p = project(settled.cell.x+.5,settled.cell.y+.5);
    ctx.globalAlpha = .65*(1-settled.progress);
    ctx.strokeStyle = settled.color ?? "#f9df98";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const radius = 12+settled.progress*26;
    ctx.ellipse(p.x,p.y,radius,radius*.5,0,0,Math.PI*2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  if (preview?.valid) {
    const box = spriteBox(preview.piece, art);
    if (box) {
      ctx.globalAlpha=.55;
      if((isUrbanProof||useEnvironmentArt)&&isBridgeKind(preview.piece.kind)&&preview.valid)drawModularBridge(ctx,preview.piece);
      else drawSprite(ctx,box,pixelsPerUnit);
    }
  }
  ctx.restore();
  pool?.end();
  trimLayers();
}
