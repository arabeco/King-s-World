import { largoCenter, largoOpening } from "../prototype/largoDoVale";
import { campaignPlaces } from "../prototype/foundation";
import { projectCampaign3D } from "../prototype/campaign3D";
import { project } from "../prototype/valley";
import { appearance, bankAt, center, curve, curveSamples, footprintPath, loadPalette, packHybridAtlas, paint, screen, selectSprite, toWorld, tracedLine,
  type Item, type Point, type View } from "./pintura";

type Tool = "hand"|"house"|"tree"|"road";
type Mode = "painted"|"model"|"hybrid";
type Layout = {pieces:Item[];paths:Point[][]};
type Engine = Window & {kwCampaignScene?:(data:string)=>void;kwCampaignCamera?:(x:number,y:number,zoom:number,height:number)=>void;
  kwCampaignPick?:(x:number,y:number)=>void;kwCampaignHit?:string;
  kwCampaignAtlas?:(data:string)=>void;kwCampaignHybrid?:boolean;
  kwCampaignGround?:(x:number,y:number)=>void;kwCampaignGroundHit?:string;
  kwCampaignProject?:(x:number,y:number)=>void;kwCampaignProjected?:string};
const element=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
const canvas=element<HTMLCanvasElement>("mapa"), ctx=canvas.getContext("2d")!;
const stage=element("vale"), hint=element<HTMLOutputElement>("hint");
const iframe=document.querySelector("iframe")!;
const buttons=[...document.querySelectorAll<HTMLButtonElement>("[data-tool]")];
const views=[...document.querySelectorAll<HTMLButtonElement>("[data-view]")];
const options=new URLSearchParams(location.search);
if(options.get("acervo")==="1"||options.get("vista")==="relevo")views[0].parentElement!.hidden=false;
const turn=element<HTMLButtonElement>("turn"), undo=element<HTMLButtonElement>("undo");
const under=element<HTMLButtonElement>("under"), quiet=element<HTMLButtonElement>("quiet");
const snap=element<HTMLButtonElement>("snap");
const storage="kw:comparar-largo:v1";
const opening=largoOpening();
const scene=projectCampaign3D(opening.pieces,opening.roads,campaignPlaces([]),opening.architecture,opening.valleySeed,true);
const initial:Layout={pieces:scene.pieces.map(([x,y,w,d,model,rank,turn,kind,natural])=>({x,y,w,d,model,rank,turn,kind,natural})),
  paths:[[{x:20.2,y:17.9},{x:20.9,y:17.4},{x:21.7,y:17.4},{x:22.5,y:16.7},{x:23.5,y:16.4}]]};
function restore():Layout {
  try {
    const saved=JSON.parse(localStorage.getItem(storage)??"null");
    if(Array.isArray(saved?.pieces)&&Array.isArray(saved?.paths)&&saved.pieces.every((p:Item)=>
      [p.x,p.y,p.w,p.d,p.turn,p.rank].every(Number.isFinite)&&typeof p.kind==="string"&&typeof p.model==="string")
      &&saved.paths.every((path:Point[])=>Array.isArray(path)&&path.every(p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y))))return saved;
  } catch { /* A damaged local preview restarts from the authored layout. */ }
  return initial;
}
const layout=restore();
let state=layout;
const history:Layout[]=[];
let mode:Mode="painted",tool:Tool="hand",selected:Item|undefined;
let working:Item|undefined, road:Point[]=[];
let engineReady=false,enginePainted=false,engineStarted=false,groundPick=false,fineSnap=false;
let lastScene:Layout|undefined,frame=0,stamps:ReturnType<typeof paint>=[];
let lastMode:Mode|undefined,lastCamera="",atlas:ReturnType<typeof packHybridAtlas>|undefined;
const touches=new Map<number,Point>();
let drag:{id:number;start:Point;last:Point;item?:Item;travelled:boolean}|undefined;
const camera:View={...project(largoCenter.x,largoCenter.y),width:innerWidth,height:innerHeight,
  zoom:Math.max(.6,Math.min(1.75,innerWidth/890,innerHeight/520))};
const engine=()=>iframe.contentWindow as Engine|null;
const palette=await loadPalette([...new Set([...initial.pieces.map(item=>item.kind),"townhouse","tree"])]);
hint.value="";
stage.dataset.ready="true";

function schedule(){if(!frame)frame=requestAnimationFrame(draw);}
function resize(){
  const box=canvas.getBoundingClientRect();
  camera.width=box.width;camera.height=box.height;
  const scale=Math.min(devicePixelRatio||1,1.25);
  canvas.width=Math.round(box.width*scale);canvas.height=Math.round(box.height*scale);
  schedule();
}
function syncModel(){
  if(!engineReady)return;
  const model=engine();
  if(lastScene!==state||lastMode!==mode){
    if(mode==="hybrid"&&!atlas){
      atlas=packHybridAtlas(palette);
      model?.kwCampaignAtlas?.(atlas.webp);
    }
    lastScene=state;
    lastMode=mode;
    const pieces=state.pieces.map(p=>{
      let sprite;
      if(mode==="hybrid"&&!["Solo","Ponte","Terraco"].includes(p.model)){
        const art=appearance(p,palette);
        sprite=[...atlas!.regions.get(art.url)!,art.width,art.anchor,art.mirror];
      }
      return [p.x,p.y,p.w,p.d,p.model,p.rank,p.turn,p.kind,p.natural,sprite];
    });
    const roads=state.paths.map(points=>({material:"stone",width:.62,points:curveSamples(points).map(p=>[p.x,p.y])}));
    model?.kwCampaignScene?.(JSON.stringify({...scene,pieces,roads,hybrid:mode==="hybrid"}));
  }
  const stamp=[camera.x,camera.y,camera.zoom,camera.width,camera.height].join("/");
  if(lastCamera!==stamp){
    lastCamera=stamp;
    const middle=toWorld({x:camera.width*.5,y:camera.height*.5},camera);
    model?.kwCampaignCamera?.(middle.x,middle.y,camera.zoom,camera.height);
  }
}
function groundAt(screen:Point):Point{
  const model=engine();
  if(mode==="hybrid"&&enginePainted&&model?.kwCampaignGround){
    model.kwCampaignGround(screen.x/camera.width,screen.y/camera.height);
    if(model.kwCampaignGroundHit){
      const [x,y]=JSON.parse(model.kwCampaignGroundHit);
      return {x,y};
    }
  }
  return toWorld(screen,camera);
}
function groundOnScreen(point:Point):Point{
  const model=engine();
  if(mode!=="hybrid"||!enginePainted||!model?.kwCampaignProject)return screen(point,camera);
  model.kwCampaignProject(point.x,point.y);
  const [x,y]=JSON.parse(model.kwCampaignProjected!);
  return {x:x*camera.width,y:y*camera.height};
}
function outline(item:Item){
  if(mode!=="hybrid"||!enginePainted)return footprintPath(camera,item);
  const path=new Path2D();
  [[0,0],[item.w,0],[item.w,item.d],[0,item.d]].forEach(([x,y],index)=>{
    const at=groundOnScreen({x:item.x+x,y:item.y+y});
    if(index)path.lineTo(at.x,at.y);
    else path.moveTo(at.x,at.y);
  });
  path.closePath();
  return path;
}
function draw(){
  frame=0;
  ctx.setTransform(canvas.width/camera.width,0,0,canvas.height/camera.height,0,0);
  ctx.clearRect(0,0,camera.width,camera.height);
  const places=working&&drag?.item?state.pieces.filter(item=>item!==drag?.item):state.pieces;
  if(mode==="painted"||!enginePainted){
    stamps=paint(ctx,camera,scene.world,working?[...places,working]:places,state.paths,palette);
  }else syncModel();
  if(stage.dataset.quiet==="true")return;
  const item=working??selected;
  if(item){
    const highlight=outline(item);
    ctx.fillStyle=working&&!valid(working,drag?.item)?"#d3776355":"#ffe29644";
    ctx.strokeStyle=working&&!valid(working,drag?.item)?"#f1a28c":"#ffeba9";
    ctx.lineWidth=2;ctx.fill(highlight);ctx.stroke(highlight);
  }
  if(road.length>1){
    const preview=mode==="hybrid"&&enginePainted?tracedLine(curveSamples(road).map(groundOnScreen)):curve(road,camera);
    ctx.strokeStyle="#fae4a3";ctx.lineWidth=4;ctx.lineCap="round";ctx.stroke(preview);
  }
}
function commit(next:Layout,item?:Item){
  history.push(state);state=next;selected=item;
  try{localStorage.setItem(storage,JSON.stringify(state));}catch{/* Editing remains available without storage. */}
  controls();schedule();
}
function controls(){
  turn.disabled=!selected||selected.model==="Ponte";
  undo.disabled=!history.length;
}
function view(modeNext:Mode){
  mode=modeNext;
  views.forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.view===mode)));
  if(mode!=="painted"&&!engineStarted){
    engineStarted=true;
    iframe.src="/lab-maquete-3d/export-luxo/campanha-render.html?comparacao=1";
  }
  iframe.hidden=mode==="painted";
  lastCamera="";
  hint.value=mode!=="painted"&&!enginePainted?"Abrindo o terreno com relevo…":"";
  schedule();
}
window.addEventListener("message",event=>{
  if(event.origin!==location.origin||event.source!==iframe.contentWindow)return;
  if(event.data==="kw-campanha-3d:ready"){engineReady=true;syncModel();}
  if(event.data==="kw-campanha-3d:painted"){enginePainted=true;hint.value="";schedule();}
});
for(const button of views)button.onclick=()=>view(button.dataset.view as typeof mode);
for(const button of buttons)button.onclick=()=>{
  tool=button.dataset.tool as Tool;selected=undefined;working=undefined;road=[];
  buttons.forEach(option=>option.setAttribute("aria-pressed",String(button===option)));
  hint.value=tool==="road"?"Desenhe o caminho no terreno.":tool==="hand"?"":"Toque em terra livre para posicionar.";
  controls();schedule();
};
quiet.onclick=()=>{
  const enabled=stage.dataset.quiet!=="true";
  stage.dataset.quiet=String(enabled);
  quiet.setAttribute("aria-label",enabled?"Mostrar ferramentas":"Contemplar");schedule();
};
under.onclick=()=>{
  groundPick=!groundPick;under.setAttribute("aria-pressed",String(groundPick));
  hint.value=groundPick?"Toque no chão, inclusive atrás das fachadas.":"";schedule();
};
snap.onclick=()=>{
  fineSnap=!fineSnap;
  snap.setAttribute("aria-pressed",String(fineSnap));
};
turn.onclick=()=>{
  if(!selected)return;
  const prior=selected,p=center(prior);
  const turned={...prior,x:p.x-prior.d*.5,y:p.y-prior.w*.5,w:prior.d,d:prior.w,turn:(prior.turn+1)%4};
  if(valid(turned,prior))commit({...state,pieces:state.pieces.map(item=>item===prior?turned:item)},turned);
  else hint.value="Falta espaço para girar aqui.";
};
undo.onclick=()=>{
  const before=history.pop();
  if(!before)return;
  state=before;selected=undefined;
  try{localStorage.setItem(storage,JSON.stringify(state));}catch{}
  controls();schedule();
};
function land(point:Point){
  const [a,b]=bankAt(scene.world,point.y);
  const lake=scene.world.lake;
  return point.x>=0&&point.y>=0&&point.x<scene.world.size&&point.y<scene.world.size&&
    (point.x<a||point.x>b)&&((point.x-lake.x)/lake.rx)**2+((point.y-lake.y)/lake.ry)**2>1;
}
function valid(piece:Item,except?:Item){
  return [[0,0],[piece.w,0],[piece.w,piece.d],[0,piece.d],[piece.w*.5,piece.d*.5]].every(([x,y])=>land({x:piece.x+x,y:piece.y+y}))
    &&!state.pieces.some(other=>other!==except&&other.model!=="Solo"&&piece.x+.06<other.x+other.w&&piece.x+piece.w>other.x+.06
      &&piece.y+.06<other.y+other.d&&piece.y+piece.d>other.y+.06);
}
function pick(point:Point,world:Point) {
  if(!groundPick){
    if(mode==="painted"||!enginePainted){
      const hit=selectSprite(stamps,point);
      if(hit)return hit;
    }else{
      const model=engine();
      model?.kwCampaignPick?.(point.x/camera.width,point.y/camera.height);
      if(model?.kwCampaignHit){
        const [x,y,kind]=JSON.parse(model.kwCampaignHit);
        const hit=state.pieces.find(p=>p.x===x&&p.y===y&&p.kind===kind);
        if(hit)return hit;
      }
    }
  }
  return state.pieces.find(p=>p.model!=="Solo"&&world.x>=p.x&&world.x<p.x+p.w&&world.y>=p.y&&world.y<p.y+p.d);
}
function zoom(point:Point,factor:number){
  const world=toWorld(point,camera);
  const anchor=project(world.x,world.y);
  camera.zoom=Math.max(.35,Math.min(2.8,camera.zoom*factor));
  camera.x=anchor.x-(point.x-camera.width*.5)/camera.zoom;
  camera.y=anchor.y-(point.y-camera.height*.5)/camera.zoom;
  schedule();
}
const cssPoint=(event:PointerEvent|WheelEvent)=>({x:event.clientX,y:event.clientY});
const coordinate=(value:number)=>fineSnap?Math.round(value*8)/8:value;
function placement(point:Point,item?:Item):Item{
  const base=item??{kind:tool==="tree"?"tree":"townhouse",model:tool==="tree"?"Carvalho":"CasaAzul",
    turn:0,rank:1,w:tool==="tree"?.55:1,d:tool==="tree"?.55:1,natural:false,x:0,y:0};
  return {...base,x:coordinate(point.x-base.w*.5),y:coordinate(point.y-base.d*.5)};
}
canvas.onpointerdown=event=>{
  const point=cssPoint(event),world=groundAt(point);
  touches.set(event.pointerId,point);canvas.setPointerCapture(event.pointerId);
  if(touches.size>1){drag=undefined;working=undefined;road=[];return;}
  const item=tool==="hand"&&!event.shiftKey?pick(point,world):undefined;
  drag={id:event.pointerId,start:point,last:point,item,travelled:false};
  if(tool==="road")road=[world];
};
canvas.onpointermove=event=>{
  const point=cssPoint(event),world=groundAt(point);
  const old=touches.get(event.pointerId);
  if(old)touches.set(event.pointerId,point);
  if(touches.size>1&&old){
    const other=[...touches].find(([id])=>id!==event.pointerId)![1];
    const before=Math.hypot(old.x-other.x,old.y-other.y);
    if(before>4)zoom({x:(point.x+other.x)*.5,y:(point.y+other.y)*.5},Math.hypot(point.x-other.x,point.y-other.y)/before);
    return;
  }
  if(drag?.id!==event.pointerId){
    if(!drag&&(tool==="tree"||tool==="house")){working=placement(world);schedule();}
    return;
  }
  const {start,last,item}=drag;
  drag.travelled ||= Math.hypot(point.x-start.x,point.y-start.y)>4;
  if(tool==="road"){
    const tail=road.at(-1);
    if(tail&&Math.hypot(world.x-tail.x,world.y-tail.y)>.16)road.push(world);
  }else if(tool!=="hand")working=placement(world);
  else if(drag.travelled&&item&&item.model!=="Ponte") {
    const from=groundAt(start);
    working={...item,x:coordinate(item.x+world.x-from.x),y:coordinate(item.y+world.y-from.y)};
  }else if(drag.travelled&&!item){
    camera.x-=(point.x-last.x)/camera.zoom;camera.y-=(point.y-last.y)/camera.zoom;
  }
  drag.last=point;schedule();
};
canvas.onpointerup=event=>{
  touches.delete(event.pointerId);
  if(drag?.id!==event.pointerId)return;
  const {item,travelled}=drag;
  if(tool==="road"&&road.length>2){
    const connected=road.map((point,i)=>{
      if(i!==0&&i!==road.length-1)return point;
      return state.paths.flat().find(p=>Math.hypot(p.x-point.x,p.y-point.y)<.42)??point;
    });
    const sampled=curveSamples(connected);
    const dry=sampled.every((point,i)=>{
      const prior=sampled[Math.max(0,i-1)];
      return [0,.25,.5,.75,1].every(t=>land({x:prior.x+(point.x-prior.x)*t,y:prior.y+(point.y-prior.y)*t}));
    });
    if(dry)commit({...state,paths:[...state.paths,connected]});
    else hint.value="O caminho precisa ficar em terra.";
  }else if(tool==="house"||tool==="tree"){
    const placed=placement(groundAt(cssPoint(event)));
    if(valid(placed))commit({...state,pieces:[...state.pieces,placed]},placed);
    else hint.value="Escolha um espaço livre em terra.";
  }else if(working&&item){
    if(valid(working,item))commit({...state,pieces:state.pieces.map(p=>p===item?working!:p)},working);
    else hint.value="Este espaço está ocupado ou no rio.";
  }else if(!travelled){selected=item;controls();}
  drag=undefined;working=undefined;road=[];schedule();
};
canvas.onpointercancel=event=>{touches.delete(event.pointerId);drag=undefined;working=undefined;road=[];schedule();};
canvas.addEventListener("wheel",event=>{event.preventDefault();zoom(cssPoint(event),Math.exp(-event.deltaY*.0015));},{passive:false});
element("less").onclick=()=>zoom({x:camera.width*.5,y:camera.height*.5},.85);
element("more").onclick=()=>zoom({x:camera.width*.5,y:camera.height*.5},1.18);
new ResizeObserver(resize).observe(stage);
resize();controls();
if(options.get("vista")==="relevo")view("hybrid");
