import { footprints, paintVillage, projection, riverAt, wet, type Hit, type Piece, type Point, type Terrain } from "./geometry";

type Tool="select"|"house"|"road"|"shrub"|"garden"|"patio";
type Layout={pieces:Piece[];roads:Point[][];plots:Terrain[]};
const canvas=document.querySelector<HTMLCanvasElement>("#vila")!;
const ctx=canvas.getContext("2d",{alpha:false})!;
const control=<T extends HTMLElement=HTMLElement>(id:string)=>document.querySelector<T>("#"+id)!;
const angles=[40,45,50,55];
const requested=Number(new URLSearchParams(location.search).get("angulo"));
let angle=angles.includes(requested)?requested:50;
const key="kw:vila:geometria:v1";
const starting:Layout={
  pieces:[
    {id:"casal-1",kind:"house",x:13.5,y:9.2},
    {id:"casal-3",kind:"house",x:17.1,y:8.2},
    {id:"loja",kind:"shop",x:16.4,y:15.7},
    {id:"fonte",kind:"fountain",x:15.9,y:12.2},
    {id:"oculta",kind:"shrub",x:13.25,y:7.87},
    {id:"arvore",kind:"tree",x:11.7,y:13.2},
    {id:"arvore2",kind:"tree",x:20,y:8},
    {id:"escada",kind:"stairs",x:20.5,y:11.3},
    {id:"ponte",kind:"bridge",x:riverAt(13),y:13},
    {id:"arvore3",kind:"tree",x:29.7,y:13.2},
  ],
  roads:[[{x:11.3,y:17.7},{x:12.5,y:15.7},{x:14.5,y:13.7},{x:17.8,y:12.7},{x:20.4,y:13.3},{x:22.6,y:13},{x:riverAt(13)-2,y:13}],
    [{x:riverAt(13)+2,y:13},{x:28.5,y:13},{x:30.5,y:14.7}]],
  plots:[{a:{x:13.15,y:10.45},b:{x:18.15,y:14.48},garden:false},{a:{x:11.6,y:14},b:{x:13.1,y:15.5},garden:true}],
};
let layout=starting;
try{
  const saved=JSON.parse(localStorage.getItem(key)??"null");
  if(saved&&Array.isArray(saved.pieces)&&Array.isArray(saved.roads)&&Array.isArray(saved.plots))layout=saved;
}catch{}
const history:Layout[]=[];
const fingers=new Map<number,Point>();
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
const midpoint=(a:Point,b:Point)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(n,b));
const initialCenter={x:18,y:12.5};
let size={x:1,y:1},ratio=1,zoom=1,pan={x:0,y:0};
let camera=projection(angle,25,{x:0,y:0});
let hits:Hit[]=[];
let raf=0,frames=0,valid=true;
let tool:Tool="select",selected:string|undefined;
let move=false,review=false,pinch=false,contemplate=false;
let drag:{start:Point;world:Point;source?:Piece;offset?:Point;moved:boolean}|undefined;
let ghost:Piece|undefined,road:Point[]=[],plot:Terrain|undefined;
const instructions:Record<Tool,string>={
  select:"Toque para selecionar · Arraste para passear ou mover uma peça",
  house:"Arraste a casa até o lote e solte",
  road:"Desenhe o caminho com o dedo",
  shrub:"Toque ou arraste para plantar",
  garden:"Arraste para formar o jardim",
  patio:"Arraste para pavimentar",
};

function schedule(){if(!raf)raf=requestAnimationFrame(draw);}
function cameraFor(){
  const scale=Math.min(size.x/24,size.y/16)*zoom;
  const anchor=projection(angle,scale,{x:0,y:0}).project([initialCenter.x,initialCenter.y]);
  return projection(angle,scale,{x:size.x*.48-anchor.x+pan.x,y:size.y*.47-anchor.y+pan.y});
}
function draw(){
  raf=0;camera=cameraFor();
  ctx.setTransform(ratio,0,0,ratio,0,0);
  ctx.fillStyle="#20392e";ctx.fillRect(0,0,size.x,size.y);
  hits=paintVillage(ctx,camera,layout.pieces,road.length?[...layout.roads,road]:layout.roads,plot?[...layout.plots,plot]:layout.plots,
    selected,ghost,valid,review);
  frames++;
}
function resize(){
  const rect=canvas.getBoundingClientRect();
  size={x:rect.width,y:rect.height};ratio=Math.min(devicePixelRatio||1,1.5);
  const w=Math.round(size.x*ratio),h=Math.round(size.y*ratio);
  if(canvas.width!==w)canvas.width=w;
  if(canvas.height!==h)canvas.height=h;
  schedule();
}
function refresh(message=instructions[tool]){
  for(const b of document.querySelectorAll<HTMLButtonElement>("[data-tool],[data-angle]")){
    b.setAttribute("aria-pressed",String(b.dataset.tool===tool||Number(b.dataset.angle)===angle));
  }
  control("behind").setAttribute("aria-pressed",String(review));
  control("actions").hidden=!selected||move;
  control<HTMLButtonElement>("undo").disabled=history.length===0;
  control("hint").textContent=message;
  schedule();
}
function commit(next:Layout){
  history.push(layout);if(history.length>40)history.shift();
  layout=next;
  store();
  refresh();
}
function store(){try{localStorage.setItem(key,JSON.stringify(layout));}catch{}}
function pieceAt(p:Point,world:Point){
  const candidates=[...hits].reverse();
  if(review){
    const atGround=candidates.find(({piece})=>{
      const [w,d]=footprints[piece.kind];
      return Math.abs(piece.x-world.x)<=w/2+.13&&Math.abs(piece.y-world.y)<=d/2+.13;
    });
    if(atGround)return atGround.piece;
  }
  const hitsHere=candidates.filter(hit=>hit.faces.some(path=>ctx.isPointInPath(path,p.x*ratio,p.y*ratio)));
  const current=hitsHere.findIndex(hit=>hit.piece.id===selected);
  return (review?hitsHere[(current+1)%hitsHere.length]:hitsHere[0])?.piece;
}
function clearDraft(){ghost=undefined;road=[];plot=undefined;valid=true;}
function groundValid(p:Point){return p.x>=.6&&p.x<=35.4&&p.y>=.6&&p.y<=27.4&&!wet(p);}
function allowed(p:Piece){
  const [w,d]=footprints[p.kind];
  for(const x of [p.x-w/2,p.x+w/2])for(const y of [p.y-d/2,p.y+d/2])if(!groundValid({x,y}))return false;
  return !layout.pieces.some(other=>other.id!==p.id&&
    Math.abs(other.x-p.x)<(footprints[other.kind][0]+w)/2-.03&&Math.abs(other.y-p.y)<(footprints[other.kind][1]+d)/2-.03);
}
function snapRoad(p:Point){
  let point=p,best=.55;
  for(const path of layout.roads)for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],dx=b.x-a.x,dy=b.y-a.y;
    const t=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1),0,1);
    const chosen={x:a.x+t*dx,y:a.y+t*dy},d=distance(p,chosen);
    if(d<best){point=chosen;best=d;}
  }
  return point;
}
function roadLand(a:Point,b:Point){
  const n=Math.max(1,Math.ceil(distance(a,b)/.13));
  for(let i=0;i<=n;i++){
    const t=i/n;
    if(!groundValid({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t}))return false;
  }
  return true;
}
function draft(p:Point){
  if(!drag)return;
  const target=cameraFor().ground(p);
  if(tool==="road"){
    const next=road.length?target:snapRoad(target);
    const last=road.at(-1)??next;
    if(road.length&&distance(next,last)<.13)return;
    valid=roadLand(last,next);
    if(valid&&road.length<320)road.push(next);
  }else if(tool==="garden"||tool==="patio"){
    const a=drag.world,b=target;
    valid=Math.abs(a.x-b.x)>.23&&Math.abs(a.y-b.y)>.23;
    for(let i=0;i<=8&&valid;i++){
      const t=i/8,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;
      valid=groundValid({x:a.x,y})&&groundValid({x:b.x,y})&&groundValid({x,y:a.y})&&groundValid({x,y:b.y});
    }
    plot=valid?{a,b,garden:tool==="garden"}:undefined;
  }else{
    const source=drag.source;
    if(!source&&tool!=="house"&&tool!=="shrub")return;
    const kind=source?.kind??(tool==="house"?"house":"shrub");
    if(kind==="bridge")return;
    const size=kind==="shrub"?.01:.25;
    const offset=drag.offset??{x:0,y:0};
    ghost={kind,id:source?.id??"draft",x:Math.round((target.x-offset.x)/size)*size,y:Math.round((target.y-offset.y)/size)*size};
    valid=allowed(ghost);
  }
  schedule();
}
function local(event:PointerEvent|WheelEvent){
  const rect=canvas.getBoundingClientRect();
  return {x:event.clientX-rect.left,y:event.clientY-rect.top};
}
function zoomAt(from:Point,to:Point,factor:number){
  const focus=cameraFor().ground(from);
  zoom=clamp(zoom*factor,.68,2.15);
  const at=cameraFor().project([focus.x,focus.y]);
  pan={x:pan.x+to.x-at.x,y:pan.y+to.y-at.y};
  schedule();
}
canvas.addEventListener("pointerdown",event=>{
  if(event.button!==0)return;
  const p=local(event);
  fingers.set(event.pointerId,p);
  canvas.setPointerCapture(event.pointerId);
  if(fingers.size>1){pinch=true;drag=undefined;clearDraft();schedule();return;}
  const world=cameraFor().ground(p);
  const source=contemplate?undefined:move?layout.pieces.find(piece=>piece.id===selected):tool==="select"?pieceAt(p,world):undefined;
  drag={start:p,world,source,offset:source&&!move?{x:world.x-source.x,y:world.y-source.y}:undefined,moved:false};
  if(!contemplate&&(tool!=="select"||move))draft(p);
});
canvas.addEventListener("pointermove",event=>{
  const previous=fingers.get(event.pointerId);
  if(!previous)return;
  const p=local(event);
  fingers.set(event.pointerId,p);
  const other=[...fingers].find(([id])=>id!==event.pointerId)?.[1];
  if(other){zoomAt(midpoint(previous,other),midpoint(p,other),distance(p,other)/Math.max(1,distance(previous,other)));return;}
  if(pinch)return;
  if(!drag)return;
  drag.moved ||= distance(p,drag.start)>5;
  if(drag.moved&&(contemplate||tool==="select"&&!drag.source&&!move)){
    pan={x:pan.x+p.x-previous.x,y:pan.y+p.y-previous.y};schedule();
  }else if(drag.moved||tool==="road")draft(p);
});
function release(event:PointerEvent,finish:boolean){
  if(!fingers.delete(event.pointerId)||fingers.size)return;
  if(!finish||pinch||!drag){pinch=false;drag=undefined;clearDraft();schedule();return;}
  let next:Layout|undefined;
  let message=instructions[tool];
  if(!contemplate){
    if(ghost&&valid){
      const placed={...ghost,id:ghost.id==="draft"?crypto.randomUUID():ghost.id};
      next={...layout,pieces:ghost.id==="draft"?[...layout.pieces,placed]:layout.pieces.map(p=>p.id===placed.id?placed:p)};
      selected=tool==="select"?placed.id:undefined;
      move=false;
    }else if(road.length>1&&valid){
      const end=snapRoad(road.at(-1)!);
      if(roadLand(road.at(-2)!,end))road[road.length-1]=end;
      next={...layout,roads:[...layout.roads,road]};
    }else if(plot&&valid)next={...layout,plots:[...layout.plots,plot]};
    else if(!drag.moved&&tool==="select"&&!move)selected=drag.source?.id;
    if(!valid)message="Espaço ocupado ou fora da margem";
  }
  drag=undefined;clearDraft();
  if(next)commit(next);else refresh(message);
}
canvas.addEventListener("pointerup",event=>release(event,true));
canvas.addEventListener("pointercancel",event=>release(event,false));
canvas.addEventListener("lostpointercapture",event=>release(event,false));
canvas.addEventListener("wheel",event=>{event.preventDefault();const at=local(event);zoomAt(at,at,Math.exp(-event.deltaY*.002));},{passive:false});
for(const b of document.querySelectorAll<HTMLButtonElement>("[data-angle]"))b.onclick=()=>{
  angle=Number(b.dataset.angle);
  const url=new URL(location.href);url.searchParams.set("angulo",String(angle));window.history.replaceState(null,"",url);refresh();
};

for(const b of document.querySelectorAll<HTMLButtonElement>("[data-tool]"))b.onclick=()=>{
  tool=b.dataset.tool as Tool;selected=undefined;move=false;clearDraft();refresh();
};
control("move").onclick=()=>{
  const piece=layout.pieces.find(p=>p.id===selected);
  if(piece?.kind==="bridge"){refresh("A ponte tem um ponto fixo de travessia nesta prova");return;}
  move=true;refresh("Toque no destino ou arraste até ele");
};
control("remove").onclick=()=>{
  const pieces=layout.pieces.filter(p=>p.id!==selected);
  selected=undefined;commit({...layout,pieces});
};
control("undo").onclick=()=>{
  const prior=history.pop();
  if(prior){layout=prior;selected=undefined;move=false;clearDraft();store();refresh();}
};
control("behind").onclick=()=>{
  review=!review;
  refresh(review?"As fachadas ficam translúcidas · Toque no chão para selecionar atrás":"");
};
function quiet(value:boolean){
  contemplate=value;document.body.toggleAttribute("data-contemplating",value);
  control("restore").hidden=!value;review=false;selected=undefined;move=false;clearDraft();refresh();
}
control("view").onclick=()=>quiet(true);
control("restore").onclick=()=>quiet(false);
new ResizeObserver(resize).observe(canvas);
resize();refresh();

function blockedGround(){
  let visible=0,total=0;
  for(let x=10.5;x<=21.5;x+=.25)for(let y=7;y<=16;y+=.25){
    if(layout.pieces.some(p=>Math.abs(p.x-x)<footprints[p.kind][0]/2&&Math.abs(p.y-y)<footprints[p.kind][1]/2))continue;
    total++;
    const p=camera.project([x,y]);
    if(!hits.some(hit=>(hit.piece.kind==="house"||hit.piece.kind==="shop")&&hit.faces.some(path=>ctx.isPointInPath(path,p.x*ratio,p.y*ratio))))visible++;
  }
  return {visible,total};
}
Object.assign(window,{__vilaGeometry:{
  read:()=>({angle,zoom,frames,layout,selected,review}),
  sample:()=>blockedGround(),
  point:(x:number,y:number,z=0)=>cameraFor().project([x,y,z]),
}});
