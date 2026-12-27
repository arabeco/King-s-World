import { VillageLoad, loadConfig } from "./loads";
import { canvasRenderer, webglRenderer, type Quad } from "./renderers";
import { landscapeSurface, previewSurface } from "./landscaping";
import { between, bridgeSite, buildings, clamp, distance, joinRoad, land, loadLayout, newLayout, paintCanCross, scene, snapBuilding, turnable,
  type Area, type Kind, type Layout, type Piece, type Point, type Road, basePieces } from "./layout";

type Tool = "camera" | "road" | "patio" | "garden" | "casa" | "oak" | "fonte" | "details";
type Drag = {pointer:number;start:Point;piece?:Piece;offset?:Point;travelled:boolean};
const canvas=document.querySelector<HTMLCanvasElement>("#vila")!;
const control=<T extends HTMLElement>(id:string)=>document.querySelector<T>("#"+id)!;
const hint=control<HTMLOutputElement>("hint");
const undo=control<HTMLButtonElement>("undo");
const tools=[...document.querySelectorAll<HTMLButtonElement>("[data-tool]")];
const roofButtons=[...document.querySelectorAll<HTMLButtonElement>("[data-roof]")];
const detailButtons=[...document.querySelectorAll<HTMLButtonElement>("[data-detail]")];
const query=new URLSearchParams(location.search);
const engine=query.get("motor")==="webgl"?"webgl":"canvas";
const requestedVillage=query.get("vila");
const village=requestedVillage==="clareira"||requestedVillage==="travessia"?requestedVillage:"remanso";
const exampleQuery=query.get("mostra");
const examples={largo:"Largo da Fonte",jardins:"Jardins da Encosta",travessia:"Travessia do Salgueiro",solo:"Pátio da Ponte"};
const example=exampleQuery==="largo"||exampleQuery==="jardins"||exampleQuery==="travessia"||exampleQuery==="solo"?exampleQuery:undefined;
const comparison=example==="solo";
const library=comparison&&query.get("pecas")==="vale"?"vale":"artesanal";
const angleQuery=query.get("inclinacao");
const angle=comparison&&angleQuery==="39"?39:comparison&&angleQuery==="45"?45:30;
// Existing projected coordinates stay canonical. Only the ground is opened up.
const floorScale=angle===30?1:Math.sin(angle*Math.PI/180)*2;
const saveKey=comparison?"kw:vila:projecao:v1:"+library+":"+angle:example?"kw:vila:arte:v1:"+example:"kw:vila:layout:v2:"+village;
const instructions:Record<Tool,string>={
  camera:"Arraste para passear · Toque numa peça para editar",
  casa:"Arraste a casa e solte em terra livre",
  oak:"Toque ou arraste para plantar",
  fonte:"Toque ou arraste para posicionar a fonte",
  road:"Desenhe o caminho · As pontas próximas se conectam",
  patio:"Arraste de um canto ao outro para pavimentar",
  garden:"Arraste de um canto ao outro para plantar um jardim",
  details:"Escolha uma peça para colocar",
};
const labels:Record<Kind,string>={
  casa:"Casa",casaAzul:"Casa de telhas azuis",oficina:"Banca",fonte:"Fonte",
  oak:"Árvore",willow:"Salgueiro",pine:"Cipreste",shrub:"Arbusto",rock:"Rocha",junco:"Junco",orla:"Pedras com flores",
  casaVerde:"Casa de telhas verdes",ponte:"Ponte de pedra",muro:"Mureta",escada:"Escadaria",canteiro:"Canteiro elevado",
};
document.querySelectorAll<HTMLAnchorElement>("[data-engine],[data-village],[data-example]").forEach(link=>{
  const params=new URLSearchParams({motor:link.dataset.engine??engine,vila:link.dataset.village??village});
  const view=link.dataset.example??(link.dataset.engine?example:undefined);
  if(view)params.set("mostra",view);
  if(view==="solo"){params.set("pecas",library);params.set("inclinacao",String(angle));}
  link.href="?"+params;
  link.setAttribute("aria-current",String(link.dataset.engine===engine||
    (!example&&link.dataset.village===village)||Boolean(example&&link.dataset.example===example)));
});
if(comparison){
  const options=control("projection-options");
  options.hidden=false;
  for(const link of options.querySelectorAll<HTMLAnchorElement>("a")){
    const params=new URLSearchParams(location.search);
    if(link.dataset.angle)params.set("inclinacao",link.dataset.angle);
    if(link.dataset.library)params.set("pecas",link.dataset.library);
    link.href="?"+params;
    link.setAttribute("aria-current",String(link.dataset.angle===String(angle)||link.dataset.library===library));
  }
}
if(example||village!=="remanso")document.querySelector("h1")!.textContent=example?examples[example]:
  village==="clareira"?"Clareira do Rio":"Travessia do Salgueiro";

async function image(url:string){
  const value=new Image();
  value.src=url;await value.decode();return value;
}

function footprintRing(color:string){
  const ring=document.createElement("canvas");
  ring.width=100;ring.height=54;
  const ctx=ring.getContext("2d")!;
  ctx.beginPath();ctx.ellipse(50,27,46,22,0,0,Math.PI*2);
  ctx.fillStyle=color+"3b";ctx.strokeStyle=color;ctx.lineWidth=2;
  ctx.fill();ctx.stroke();return ring;
}

async function main(){
  const [ground,atlas,paving,sample,regions]=await Promise.all([
    image(new URL("./solo.webp",import.meta.url).href),image(library==="vale"
      ? new URL("./pecas-vale.webp",import.meta.url).href : new URL("./pecas.webp",import.meta.url).href),
    image(new URL("./piso.webp",import.meta.url).href),
    example?import("./composicoes.json").then(module=>module.default.find(item=>item.id===example)?.layout as Layout|undefined):undefined,
    library==="vale"?import("./regioes-vale.json").then(module=>module.default as typeof scene.regions):scene.regions,
  ]);
  const renderer=engine==="webgl"?webglRenderer(canvas):canvasRenderer(canvas);
  for(const button of roofButtons){
    const [sx,sy,sw,sh]=regions[button.dataset.roof as Kind];
    const preview=document.createElement("canvas");
    preview.className="roof-sample";
    preview.width=preview.height=64;
    preview.setAttribute("aria-hidden","true");
    const ratio=Math.min(61/sw,61/sh),w=sw*ratio,h=sh*ratio;
    preview.getContext("2d")!.drawImage(atlas,sx,sy,sw,sh,(64-w)/2,64-h,w,h);
    button.prepend(preview);
  }
  const cursor=footprintRing("#ffe1a2"),blockedCursor=footprintRing("#d68460");
  const mask=document.createElement("canvas");
  mask.width=atlas.width;mask.height=atlas.height;
  const alphaContext=mask.getContext("2d",{willReadFrequently:true})!;
  alphaContext.drawImage(atlas,0,0);
  const alpha=new Uint8Array(mask.width*mask.height);
  {
    const pixels=alphaContext.getImageData(0,0,mask.width,mask.height).data;
    for(let i=0;i<alpha.length;i++)alpha[i]=pixels[i*4+3];
  }
  mask.width=mask.height=0;
  let layout=loadLayout(saveKey,()=>sample??newLayout(village!=="remanso"));
  const history:Layout[]=[];
  const fingers=new Map<number,Point>();
  const camera=example==="solo"?{x:813,y:433,zoom:1.14}:village==="travessia"||example==="travessia"?{x:925,y:462,zoom:1}:{x:650,y:454,zoom:1};
  const samples:{at:number;cpu:number;visible:number}[]=[];
  let tool:Tool="camera";
  let roof:Kind="casa";
  let detail:Kind|undefined;
  let selected:string|undefined,operation:"move"|"duplicate"|undefined;
  let drag:Drag|undefined,ghost:Piece|undefined,road:Road=[],area:Area|undefined;
  let valid=false,roadBlocked=false,pinch=false,dirty=false;
  let overlay:ReturnType<typeof previewSurface>|undefined;
  let backdrop=landscapeSurface(layout,paving);
  const benchmarkPieces=[...basePieces].sort((a,b)=>a.y-b.y);
  let ordered=[...layout.pieces].sort((a,b)=>a.y-b.y);
  let raf=0,frameCount=0,width=0,height=0,mapRect=canvas.getBoundingClientRect();
  let inBenchmark=false, benchmarkLoading=false;
  let benchmarkGround:HTMLImageElement|undefined;
  let load:VillageLoad|null=null;

  function schedule(){if(!raf)raf=requestAnimationFrame(draw);}
  function resize(){
    mapRect=canvas.getBoundingClientRect();
    width=mapRect.width;height=mapRect.height;
    const resolution=Math.min(devicePixelRatio||1,1.25,Math.sqrt(1800000/(width*height)));
    const w=Math.round(width*resolution),h=Math.round(height*resolution);
    if(canvas.width!==w)canvas.width=w;
    if(canvas.height!==h)canvas.height=h;
    schedule();
  }
  function toWorld(p:Point){return {x:(p.x-width/2)/camera.zoom+camera.x,y:(p.y-height/2)/(camera.zoom*floorScale)+camera.y};}
  function constrain(){
    camera.x=clamp(camera.x,90,scene.width-90);camera.y=clamp(camera.y,75,scene.height-75);
  }
  function zoomAt(before:Point,after:Point,ratio:number){
    const focal=toWorld(before);
    camera.zoom=clamp(camera.zoom*ratio,.56,2.6);
    camera.x=focal.x-(after.x-width/2)/camera.zoom;
    camera.y=focal.y-(after.y-height/2)/(camera.zoom*floorScale);
    constrain();
  }
  function bounds(p:Piece){
    const kind=p.kind;
    const [sx,sy,sw,sh,base]=regions[kind];
    const w=base*p.scale,h=w*sh/sw;
    const anchor=p.kind==="ponte"?(library==="vale"?.68:.62):buildings.has(p.kind)?.91:.86;
    return {sx,sy,sw,sh,x:p.x-w/2,y:p.y-h*anchor,w,h};
  }
  function pieceAt(at:Point){
    for(let i=ordered.length-1;i>=0;i--){
      const piece=ordered[i];
      const b=bounds(piece);
      const u=(at.x-b.x)/b.w,v=((at.y-piece.y)*floorScale+piece.y-b.y)/b.h;
      if(u<0||u>=1||v<0||v>=1)continue;
      const x=b.sx+Math.min(b.sw-1,Math.floor((piece.facing%2?1-u:u)*b.sw));
      const y=b.sy+Math.floor(v*b.sh);
      if(alpha[y*atlas.width+x]>46)return piece;
    }
    return undefined;
  }
  function draw(at:number){
    raf=0;
    const started=performance.now();
    const scale=canvas.width/width*camera.zoom;
    const origin={x:canvas.width/2-camera.x*scale,y:canvas.height/2-camera.y*scale*floorScale};
    const quads:Quad[]=[];
    function push(image:Quad["image"],x:number,y:number,w:number,h:number,region?:Quad["region"],opacity?:number,mirrored?:boolean,anchorY=y){
      x=x*scale+origin.x;
      y=((y-anchorY)+anchorY*floorScale)*scale+origin.y;
      w*=scale;h*=scale;
      if(x+w>=0&&x<=canvas.width&&y+h>=0&&y<=canvas.height)quads.push({image,x,y,w,h,region,opacity,mirrored});
    }
    function groundQuad(image:Quad["image"],x:number,y:number,w:number,h:number,region?:Quad["region"],opacity?:number){
      push(image,x,y,w,h*floorScale,region,opacity);
    }
    const background=inBenchmark&&benchmarkGround?benchmarkGround:ground;
    const visibleRegions=inBenchmark&&load?.size?load.visible(camera,width,height):[];
    if(visibleRegions.length){
      for(const region of visibleRegions)groundQuad(background,region.x,region.y,loadConfig.regionWidth,loadConfig.regionHeight);
    }else groundQuad(background,0,0,scene.width,scene.height);
    if(!inBenchmark)groundQuad(backdrop,0,0,scene.width,scene.height);
    if(dirty){
      if(overlay)renderer.release?.(overlay.image);
      overlay=road.length>1||area ? previewSurface({road:road.length>1?road:undefined,area},paving):undefined;
      dirty=false;
    }
    if(overlay&&!inBenchmark)groundQuad(overlay.image,overlay.x,overlay.y,overlay.image.width,overlay.image.height,undefined,valid?.78:.45);
    const pieces=inBenchmark?(visibleRegions.length
      ? visibleRegions.flatMap(region=>region.pieces).sort((a,b)=>a.y-b.y)
      : benchmarkPieces):ghost?[...ordered.filter(p=>p.id!==ghost!.id),ghost].sort((a,b)=>a.y-b.y):ordered;
    const [sx,sy,sw,sh]=regions.shadow;
    for(const p of pieces){
      if(!inBenchmark&&p!==ghost&&(buildings.has(p.kind)||["ponte","escada","muro","fonte","canteiro"].includes(p.kind)))continue;
      const w=regions[p.kind][4]*p.scale;
      groundQuad(atlas,p.x-w*.34,p.y-w*.15,w*.92,w*.39,[sx,sy,sw,sh],p===ghost?.48:.92);
    }
    const focus=!inBenchmark&&(ghost??pieces.find(p=>p.id===selected));
    if(focus)groundQuad(ghost&&!valid?blockedCursor:cursor,focus.x-40,focus.y-12,80,34);
    for(const p of pieces){
      const b=bounds(p);
      push(atlas,b.x,b.y,b.w,b.h,[b.sx,b.sy,b.sw,b.sh],p===ghost?(valid?.8:.46):1,Boolean(p.facing%2),p.y);
    }
    renderer.draw(quads);
    frameCount++;
    if(inBenchmark)samples.push({at,cpu:performance.now()-started,visible:quads.length});
  }
  function refresh(context=instructions[tool]){
    const piece=layout.pieces.find(p=>p.id===selected);
    control("houses").hidden=tool!=="casa"||Boolean(ghost);
    control("details").hidden=tool!=="details"||Boolean(ghost);
    control("selected").hidden=!piece||Boolean(operation)||Boolean(ghost);
    control<HTMLButtonElement>("turn").hidden=!piece||!turnable(piece.kind);
    hint.textContent=piece&&!operation&&!ghost?labels[piece.kind]:context;
    undo.disabled=!history.length;
    for(const button of tools)button.setAttribute("aria-pressed",String(button.dataset.tool===tool));
    schedule();
  }
  function renderLayout(){
    ordered=[...layout.pieces].sort((a,b)=>a.y-b.y);
    renderer.release?.(backdrop);
    backdrop=landscapeSurface(layout,paving);
    try{localStorage.setItem(saveKey,JSON.stringify(layout));}catch{}
    refresh();
  }
  function commit(next:Layout){
    history.push(layout);
    if(history.length>60)history.shift();
    layout=next;renderLayout();
  }
  function validPiece(p:Piece){
    const footprint=buildings.has(p.kind)?45:27;
    if(p.kind==="ponte")return Boolean(bridgeSite(p))&&!layout.pieces.some(other=>other.kind==="ponte"&&other.id!==p.id&&distance(other,p)<105);
    if(!land(p))return false;
    if(buildings.has(p.kind)&&(!land({x:p.x+24*p.scale,y:p.y})||!land({x:p.x-24*p.scale,y:p.y})))return false;
    return !layout.pieces.some(other=>{
      if(other.id===p.id)return false;
      const width=footprint*(buildings.has(other.kind)?1:.83);
      return Math.abs(other.x-p.x)/width+Math.abs(other.y-p.y)/(width*.55)<1;
    });
  }
  function local(event:PointerEvent|WheelEvent){return {x:event.clientX-mapRect.left,y:event.clientY-mapRect.top};}
  function resetDraft(){
    if(overlay)renderer.release?.(overlay.image);
    ghost=undefined;overlay=undefined;area=undefined;road=[];roadBlocked=false;dirty=false;
  }
  function draftAt(position:Point){
    const at=toWorld(position);
    if(tool==="road"){
      const first=!road.length;
      const next=first?joinRoad(at,layout.roads,layout.pieces):at;
      const before=road.at(-1)??next;
      if(distance(before,next)<6&&!first)return;
      if(!paintCanCross(before,next,layout.pieces)){valid=false;roadBlocked=true;return;}
      if(road.length<320){road.push(next);dirty=true;valid=true;roadBlocked=false;}
      return;
    }
    if((tool==="patio"||tool==="garden")&&drag){
      const start=toWorld(drag.start);
      const end={x:clamp(at.x,start.x-340,start.x+340),y:clamp(at.y,start.y-210,start.y+210)};
      area={kind:tool,a:start,b:end};
      const center=between(start,end);
      valid=Math.abs(start.x-end.x)>20&&Math.abs(start.y-end.y)>13&&land(center);
      for(let i=0;i<16&&valid;i++){
        const angle=i/16*Math.PI*2;
        valid=land({x:center.x+Math.cos(angle)*Math.abs(start.x-end.x)*.53,
          y:center.y+Math.sin(angle)*Math.abs(start.y-end.y)*.53});
      }
      dirty=true;return;
    }
    const source=drag?.piece;
    if((tool==="camera"||(tool==="details"&&!detail))&&!source)return;
    const kind=source?.kind??(tool==="casa"?roof:tool==="details"?detail!:tool as Kind);
    const raw=drag?.offset?{x:at.x-drag.offset.x,y:at.y-drag.offset.y}:at;
    const crossing=kind==="ponte"?bridgeSite(raw):undefined;
    const location=crossing??(buildings.has(kind)?snapBuilding(raw):raw);
    ghost={...location,kind,id:source?.id??"draft",scale:source?.scale??(kind==="oak"?.86:1),facing:source?.facing??0};
    valid=(kind!=="ponte"||Boolean(crossing))&&validPiece(ghost);
  }
  canvas.addEventListener("pointerdown",event=>{
    if(event.button!==0)return;
    mapRect=canvas.getBoundingClientRect();
    const p=local(event);
    fingers.set(event.pointerId,p);
    canvas.setPointerCapture(event.pointerId);
    if(fingers.size>1){pinch=true;drag=undefined;resetDraft();refresh();return;}
    const at=toWorld(p);
    const from=operation?layout.pieces.find(item=>item.id===selected):tool==="camera"?pieceAt(at):undefined;
    const piece=from&&operation==="duplicate"?{...from,id:"draft"}:from;
    drag={pointer:event.pointerId,start:p,piece,offset:piece&&!operation?{x:at.x-piece.x,y:at.y-piece.y}:undefined,travelled:false};
    if(operation||tool!=="camera")draftAt(p);
    refresh();
  });
  canvas.addEventListener("pointermove",event=>{
    const previous=fingers.get(event.pointerId);
    if(!previous)return;
    const p=local(event);
    fingers.set(event.pointerId,p);
    const other=[...fingers].find(([id])=>id!==event.pointerId)?.[1];
    if(other)zoomAt(between(previous,other),between(p,other),distance(p,other)/Math.max(1,distance(previous,other)));
    else if(pinch){camera.x+=(previous.x-p.x)/camera.zoom;camera.y+=(previous.y-p.y)/(camera.zoom*floorScale);constrain();}
    else if(drag?.pointer===event.pointerId){
      drag.travelled ||= distance(p,drag.start)>5;
      if(tool==="camera"&&!drag.piece){if(drag.travelled){camera.x+=(previous.x-p.x)/camera.zoom;camera.y+=(previous.y-p.y)/(camera.zoom*floorScale);constrain();}}
      else if(drag.travelled||operation){
        if(tool==="camera"&&drag.piece&&!ghost)control("selected").hidden=true;
        draftAt(p);
      }
    }
    schedule();
  });
  function release(event:PointerEvent,finish:boolean){
    if(!fingers.delete(event.pointerId)||fingers.size)return;
    const active=drag;
    drag=undefined;
    if(!finish||pinch||!active){pinch=false;resetDraft();refresh();return;}
    let next:Layout|undefined,message=instructions[tool];
    if(ghost&&valid){
      const piece={...ghost,id:ghost.id==="draft"?crypto.randomUUID():ghost.id};
      next={...layout,pieces:ghost.id==="draft"?[...layout.pieces,piece]:layout.pieces.map(p=>p.id===piece.id?piece:p)};
      if(tool==="camera")selected=piece.id;
      operation=undefined;
    }else if(ghost){message="Encaixe a peça em terra livre";}
    else if(road.length>1&&valid&&!roadBlocked){
      const end=joinRoad(road.at(-1)!,layout.roads,layout.pieces);
      const prior=road.at(-2)!;
      const result=paintCanCross(prior,end,layout.pieces)?[...road.slice(0,-1),end]:road;
      next={...layout,roads:[...layout.roads,result]};
    }else if(roadBlocked){message="O caminho precisa ficar em terra";}
    else if(area&&valid)next={...layout,areas:[...layout.areas,area]};
    else if(tool==="camera"&&!active.travelled&&!operation)selected=active.piece?.id;
    resetDraft();
    if(next)commit(next);else refresh(message);
  }
  canvas.addEventListener("pointerup",event=>release(event,true));
  canvas.addEventListener("pointercancel",event=>release(event,false));
  canvas.addEventListener("lostpointercapture",event=>release(event,false));
  canvas.addEventListener("wheel",event=>{
    event.preventDefault();mapRect=canvas.getBoundingClientRect();
    const point=local(event);zoomAt(point,point,Math.exp(-event.deltaY*.002));schedule();
  },{passive:false});
  for(const button of tools)button.addEventListener("click",()=>{
    tool=button.dataset.tool as Tool;selected=undefined;operation=undefined;resetDraft();refresh();
  });
  for(const button of roofButtons)button.addEventListener("click",()=>{
    roof=button.dataset.roof as Kind;
    for(const option of roofButtons)option.setAttribute("aria-pressed",String(option===button));
  });
  for(const button of detailButtons)button.addEventListener("click",()=>{
    detail=button.dataset.detail as Kind;
    for(const option of detailButtons)option.setAttribute("aria-pressed",String(option===button));
    hint.textContent=detail==="ponte"?"Aproxime a ponte do rio para encaixar":labels[detail];
  });
  control("contemplate").addEventListener("click",event=>{
    const enabled=document.body.toggleAttribute("data-contemplating");
    tool="camera";operation=undefined;selected=undefined;resetDraft();refresh();
    const button=event.currentTarget as HTMLButtonElement;
    button.setAttribute("aria-pressed",String(enabled));
    button.textContent=enabled?"Mostrar ferramentas":"Contemplar";
    control<HTMLDetailsElement>("options").open=false;
  });
  for(const [button,action,text] of [["move","move","Toque ou arraste até a nova posição"],["duplicate","duplicate","Toque ou arraste para colocar a cópia"]] as const){
    control(button).addEventListener("click",()=>{operation=action;refresh(text);});
  }
  control("turn").addEventListener("click",()=>{
    commit({...layout,pieces:layout.pieces.map(p=>p.id===selected?{...p,facing:(p.facing+1)%2}:p)});
  });
  control("remove").addEventListener("click",()=>{
    const pieces=layout.pieces.filter(p=>p.id!==selected);
    selected=undefined;commit({...layout,pieces});
  });
  undo.addEventListener("click",()=>{
    const state=history.pop();
    if(!state)return;
    layout=state;selected=undefined;operation=undefined;resetDraft();renderLayout();
  });
  document.addEventListener("keydown",event=>{
    if(event.key==="Escape"){selected=undefined;operation=undefined;tool="camera";resetDraft();refresh();}
  });
  for(const [id,ratio] of [["in",1.16],["out",1/1.16]] as const)control(id).addEventListener("click",()=>{
    const center={x:width/2,y:height/2};zoomAt(center,center,ratio);schedule();
  });
  canvas.addEventListener("webglcontextlost",event=>{
    event.preventDefault();hint.textContent="O contexto WebGL foi interrompido. Recarregue a vila.";
  });
  resize();new ResizeObserver(resize).observe(canvas);refresh();
  Object.assign(window,{__vilaLab:{
    inspect:()=>({engine:renderer.name,gpu:renderer.gpu,library,angle,floorScale,objects:layout.pieces.length,paths:layout.roads.length,
      areas:layout.areas.length,layout,selected,frameCount,camera:{...camera},raster:[canvas.width,canvas.height]}),
    benchmark:async(size=0,warm=false)=>{
      if(inBenchmark||benchmarkLoading)throw Error("Medição em andamento");
      if(!benchmarkGround){
        benchmarkLoading=true;
        try{benchmarkGround=await image(new URL("./vale.webp",import.meta.url).href);}
        finally{benchmarkLoading=false;}
      }
      if(size!==0&&!loadConfig.loads.includes(size))throw Error("Carga inválida");
      if(!warm||load?.size!==size)load=new VillageLoad(size);
      inBenchmark=true;samples.length=0;
      const saved={...camera};
      const start=load.stats();
      const heap=()=>((performance as Performance & {memory?:{usedJSHeapSize:number}}).memory?.usedJSHeapSize??null);
      const heapBefore=heap();
      try{
        for(let frame=0;frame<loadConfig.frames;frame++){
          Object.assign(camera,load.camera(frame));
          schedule();await new Promise(requestAnimationFrame);
        }
        const end=load.stats();
        return {engine:renderer.name,gpu:renderer.gpu,size,warm,raster:[canvas.width,canvas.height],
          regionBuilds:end.builds-start.builds,regionHits:end.hits-start.hits,peakRegions:end.peakRegions,
          heapBefore,heapAfter:heap(),artBytes:(atlas.width*atlas.height+benchmarkGround.width*benchmarkGround.height)*4,
          samples:[...samples]};
      }finally{inBenchmark=false;Object.assign(camera,saved);schedule();}
    },
  }});
}
void main().catch(error=>{hint.textContent=(error as Error).message;});
