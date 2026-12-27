import { drawValley, loadArt, rendererStats, type RoadOverlay } from "./landscape";
import { cityInView, makeSharedValley, REGION_SIZE, WORLD_HEIGHT, WORLD_WIDTH } from "./sharedValleyWorld";
import { sharedGround } from "./sharedValleyGround";
import { mapPoint, project, worldPoint, type Camera, type Cell, type Piece } from "./valley";
import type { City } from "./cities";

const canvas = document.querySelector("canvas")!;
const ctx = canvas.getContext("2d",{alpha:false})!;
const count = document.querySelector<HTMLSelectElement>("#count")!;
const realmSelect = document.querySelector<HTMLSelectElement>("#realm")!;
const status = document.querySelector<HTMLOutputElement>("#status")!;
const seed = new URLSearchParams(location.search).get("semente")?.trim().slice(0,80) || "vale-dos-dez-v2";
const world = makeSharedValley(seed);
const ground = sharedGround(world,world);
const roadOverlay: RoadOverlay = {routes:[],anchors:[],active:false,draft:null,selected:null,point:null,invalid:false};
const cache = new Map<string,{pieces:Piece[];places:City[];regions:number;buildings:number}>();
const empty: Piece[] = [];
let active=Number(count.value), width=0,height=0,dpr=1,frame=0;
let art: Awaited<ReturnType<typeof loadArt>>;
const center=project(WORLD_WIDTH/2,WORLD_HEIGHT/2);
const camera: Camera = {...center,zoom:.05};
const atlasZoom = ()=>Math.min((width-32)/((WORLD_WIDTH+WORLD_HEIGHT)*36),(height-120)/((WORLD_WIDTH+WORLD_HEIGHT)*18));
const level = (zoom: number) => zoom<.135?"atlas":zoom<.26?"região":"cidade";
const total = ()=>world.districts.reduce((n,district)=>n+(district.realm<active?district.buildings.length:0),0);

function scene(atlas: boolean, regional: boolean) {
  if(atlas)return {pieces:empty,places:[],regions:0,buildings:0};
  const corners=[{x:-260*camera.zoom,y:-380*camera.zoom},{x:width+260*camera.zoom,y:-380*camera.zoom},
    {x:-260*camera.zoom,y:height+210*camera.zoom},{x:width+260*camera.zoom,y:height+210*camera.zoom}]
    .map(point=>mapPoint(point,camera,width,height));
  const startX=Math.max(0,Math.floor(Math.min(...corners.map(p=>p.x))/REGION_SIZE));
  const endX=Math.min(Math.ceil(WORLD_WIDTH/REGION_SIZE)-1,Math.floor(Math.max(...corners.map(p=>p.x))/REGION_SIZE));
  const startY=Math.max(0,Math.floor(Math.min(...corners.map(p=>p.y))/REGION_SIZE));
  const endY=Math.min(Math.ceil(WORLD_HEIGHT/REGION_SIZE)-1,Math.floor(Math.max(...corners.map(p=>p.y))/REGION_SIZE));
  const id=[active,regional,startX,endX,startY,endY].join(",");
  const cached=cache.get(id);
  if(cached)return cached;
  const pieces:Piece[]=[], places:City[]=[];
  let regions=0,buildings=0;
  for(let y=startY;y<=endY;y++)for(let x=startX;x<=endX;x++){
    const entries=world.regions.get(x+","+y);
    if(!entries)continue;
    regions++;
    for(const entry of entries) {
      if(entry.realm>=active || entry.realm<=-2 && -2-entry.realm<active)continue;
      const selected = regional ? entry.pieces.filter(piece => piece.natural
        ? world.unit(piece.x,piece.y,25)<.21
        : piece.kind==="citadel" || piece.kind==="mill" || piece.kind==="market") : entry.pieces;
      pieces.push(...selected);
      if(entry.realm>=0)buildings+=selected.filter(piece=>piece.kind!=="road" && piece.kind!=="stone" && piece.kind!=="inlaid-stone").length;
    }
  }
  const area={left:Infinity,right:-Infinity,top:Infinity,bottom:-Infinity};
  for(const x of [startX,endX+1])for(const y of [startY,endY+1]){
    const p=project(x*REGION_SIZE,y*REGION_SIZE);
    area.left=Math.min(p.x,area.left);area.right=Math.max(p.x,area.right);
    area.top=Math.min(p.y,area.top);area.bottom=Math.max(p.y,area.bottom);
  }
  for(const district of world.districts)if(!regional && district.realm<active && cityInView(district.city,area,0))places.push(district.city);
  const entry={pieces,places,regions,buildings};
  if(cache.size===9)cache.delete(cache.keys().next().value!);
  cache.set(id,entry);
  return entry;
}

let lastFrame = {mode:"",regions:0,buildingCandidates:0,total:0,payload:0,visible:0,geometryMs:0,textureBytes:0};
function render() {
  frame=0;
  if(!art)return;
  const started=performance.now();
  const mode=level(camera.zoom);
  const atlas=mode==="atlas";
  const regional=mode==="região";
  const current=scene(atlas,regional);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  drawValley(ctx,width,height,camera,art,current.pieces,null,null,false,false,atlas?0:1,null,roadOverlay,null,current.places,{
    terrain:(graphics,area,pixels)=>ground(graphics,area,active,atlas||regional,pixels),
    tiles:mode==="cidade",
    objectExtent:{left:project(0,WORLD_HEIGHT).x,top:0,right:project(WORLD_WIDTH,0).x,bottom:project(WORLD_WIDTH,WORLD_HEIGHT).y},
  });
  ctx.font=atlas?"600 11px system-ui":"600 13px system-ui";
  ctx.textAlign="center";ctx.textBaseline="middle";
  for(const [index,realm] of world.realms.slice(0,active).entries()){
    for(const place of atlas?[realm.places[0]]:realm.places){
      const capital=place===realm.places[0], pos=project(place.center.x,place.center.y);
      const x=(pos.x-camera.x)*camera.zoom+width/2;
      const y=(pos.y-camera.y)*camera.zoom+height/2+(atlas?12:place.wall.radius*23*camera.zoom);
      if(x<0||y<0||x>width||y>height)continue;
      const title=capital?realm.name:place.name.split(" · ")[1];
      const textWidth=ctx.measureText(title).width;
      ctx.fillStyle="#1e3a30ee";
      ctx.fillRect(x-textWidth/2-6,y-8,textWidth+12,16);
      ctx.fillStyle=capital?realm.color:"#f5ead2";
      ctx.fillText(title,x,y);
    }
  }
  const stats=rendererStats(art);
  lastFrame={mode,regions:current.regions,buildingCandidates:current.buildings,total:total(),payload:current.pieces.length,
    visible:stats.sprites.visible,geometryMs:performance.now()-started,textureBytes:stats.textures?.bytes??0};
  const summary=active+" / 10 soberanos · "+(active*5)+" cidades · "+lastFrame.total.toLocaleString("pt-BR")+" edifícios";
  if(status.textContent!==summary)status.textContent=summary;
}
function invalidate() { if(!frame) frame=requestAnimationFrame(render); }
function resize() {
  const wasAtlas=!width || camera.zoom<.135;
  width=canvas.clientWidth;height=canvas.clientHeight;
  dpr=Math.min(devicePixelRatio,1.5);
  canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
  if(wasAtlas)camera.zoom=atlasZoom();
  invalidate();
}
function setZoom(zoom: number, anchor={x:width/2,y:height/2}) {
  const before=worldPoint(anchor,camera,width,height);
  camera.zoom=Math.max(atlasZoom()*.83,Math.min(1.18,zoom));
  const after=worldPoint(anchor,camera,width,height);
  camera.x+=before.x-after.x;camera.y+=before.y-after.y;
}
function limit() {
  camera.x=Math.max(-WORLD_HEIGHT*36,Math.min(WORLD_WIDTH*36,camera.x));
  camera.y=Math.max(0,Math.min((WORLD_WIDTH+WORLD_HEIGHT)*18,camera.y));
}
function go(index: number, zoom=.48) {
  const target=world.realms[index]?.places[0].center;
  if(!target)return;
  Object.assign(camera,project(target.x,target.y),{zoom});
  realmSelect.value=String(index);
  invalidate();
}
function atlas() {
  Object.assign(camera,center,{zoom:atlasZoom()});
  realmSelect.value="";
  invalidate();
}
function options() {
  realmSelect.replaceChildren(new Option("Visitar soberano",""),...world.realms.slice(0,active).map(({name},i)=>new Option(name,String(i))));
}
canvas.addEventListener("wheel",e=>{e.preventDefault();setZoom(camera.zoom*Math.exp(-e.deltaY*.0017),{x:e.offsetX,y:e.offsetY});limit();invalidate();},{passive:false});
const pointers=new Map<number,Cell>();
canvas.addEventListener("pointerdown",e=>{canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.offsetX,y:e.offsetY});});
canvas.addEventListener("pointermove",e=>{
  const previous=pointers.get(e.pointerId);
  if(!previous)return;
  const point={x:e.offsetX,y:e.offsetY};
  const other=[...pointers.entries()].find(([id])=>id!==e.pointerId)?.[1];
  if(other){
    const from=Math.hypot(previous.x-other.x,previous.y-other.y);
    const to=Math.hypot(point.x-other.x,point.y-other.y);
    if(from>0)setZoom(camera.zoom*to/from,{x:(other.x+previous.x)/2,y:(other.y+previous.y)/2});
  }
  const factor=(other?.x!==undefined?.5:1)/camera.zoom;
  camera.x-=(point.x-previous.x)*factor;camera.y-=(point.y-previous.y)*factor;
  pointers.set(e.pointerId,point);limit();invalidate();
});
for(const type of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(type,event=>pointers.delete((event as PointerEvent).pointerId));
canvas.addEventListener("dblclick",e=>{setZoom(camera.zoom*2.5,{x:e.offsetX,y:e.offsetY});limit();invalidate();});
canvas.addEventListener("keydown",e=>{
  const step=85/camera.zoom;
  if(e.key==="ArrowLeft")camera.x-=step;
  else if(e.key==="ArrowRight")camera.x+=step;
  else if(e.key==="ArrowUp")camera.y-=step;
  else if(e.key==="ArrowDown")camera.y+=step;
  else if(e.key==="+"||e.key==="=")setZoom(camera.zoom*1.45);
  else if(e.key==="-")setZoom(camera.zoom/1.45);
  else return;
  e.preventDefault();limit();invalidate();
});
document.querySelector("#in")!.addEventListener("click",()=>{setZoom(camera.zoom*1.45);invalidate();});
document.querySelector("#out")!.addEventListener("click",()=>{setZoom(camera.zoom/1.45);invalidate();});
document.querySelector("#atlas")!.addEventListener("click",atlas);
realmSelect.addEventListener("change",()=>realmSelect.value===""?atlas():go(Number(realmSelect.value)));
count.addEventListener("change",()=>{active=Number(count.value);options();atlas();});
window.addEventListener("resize",resize);
options();resize();
void loadArt(invalidate).then(result=>{art=result;invalidate();}).catch(err=>{
  status.textContent="Falha ao abrir a paisagem";
  console.error(err);
});

export function sharedValleyDiagnostics() {
  return {
    frame:()=>lastFrame, world, atlas, go,
    async measure(index: number,zoom: number, frames: number, crossTo?: number) {
      if(zoom===0)atlas();
      else go(index,zoom);
      const rest={...camera};
      const destination=crossTo===undefined?rest:project(world.realms[crossTo].places[0].center.x,world.realms[crossTo].places[0].center.y);
      const intervals:number[]=[], drawTimes:number[]=[];
      let previous=0, peakRegions=0, peakCandidates=0, peakVisible=0;
      for(let i=0;i<frames+30;i++){
        await new Promise<void>(resolve=>requestAnimationFrame(time=>{
          const progress=Math.max(0,(i-30)/(frames-1));
          camera.x=rest.x+(destination.x-rest.x)*progress+Math.sin(i/32)*140;
          camera.y=rest.y+(destination.y-rest.y)*progress+Math.sin(i/51)*80;
          if(frame)cancelAnimationFrame(frame);
          render();
          if(i>=30){
            intervals.push(time-previous);drawTimes.push(lastFrame.geometryMs);
            peakRegions=Math.max(peakRegions,lastFrame.regions);
            peakCandidates=Math.max(peakCandidates,lastFrame.buildingCandidates);
            peakVisible=Math.max(peakVisible,lastFrame.visible);
          }
          previous=time;resolve();
        }));
      }
      const quantile=(values:number[])=>values.sort((a,b)=>a-b)[Math.ceil(values.length*.95)-1];
      const fps=1000/(intervals.reduce((a,b)=>a+b,0)/intervals.length);
      return {...lastFrame,peakRegions,peakCandidates,peakVisible,fps,frameP95:quantile(intervals),cpuP95:quantile(drawTimes)};
    },
  };
}
