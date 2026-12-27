import { useEnvironmentArt, isFinishProof } from "./territoryStudy";
import { footprint, project, type Cell, type Piece } from "./valley";

const bridgeRise=(stone:boolean)=>stone?(useEnvironmentArt?32:18):12;
const railHeight=(stone:boolean)=>stone&&useEnvironmentArt?8:7;

const stoneFinishes = {
  rustic:{face:"#7e7661",deck:"#b9aa83",nearRail:"#9c8e72",farRail:"#caba9a"},
  prosperous:{face:"#927f5e",deck:"#d4bb8f",nearRail:"#ab9671",farRail:"#dcc7a0"},
  noble:{face:"#968974",deck:"#cfbf9b",nearRail:"#b1a38a",farRail:"#e3d3ad"},
  royal:{face:"#95866f",deck:"#ddd0ae",nearRail:"#c1ae88",farRail:"#eadeb8"},
  imperial:{face:"#a99a81",deck:"#ebe0c3",nearRail:"#d0bea0",farRail:"#f2e2bc"},
} as const;

type BridgePoint = [number,number];
type BridgeProjection = (along:number,side:number,height:number)=>BridgePoint;

function bridgeOutline(span:number,lift:number,projectPoint:BridgeProjection){
  return [projectPoint(0,-.5,0),projectPoint(.62,-.5,lift),projectPoint(span-.62,-.5,lift),projectPoint(span,-.5,0),
    projectPoint(span,.5,0),projectPoint(span-.62,.5,lift),projectPoint(.62,.5,lift),projectPoint(0,.5,0)];
}

export function bridgeOutlineContains(surface:BridgePoint[],point:Cell){
  let inside=false;
  for(let i=0,j=surface.length-1;i<surface.length;j=i++){
    const [ax,ay]=surface[i],[bx,by]=surface[j];
    if((ay>point.y)!==(by>point.y)&&point.x<(bx-ax)*(point.y-ay)/(by-ay)+ax)inside=!inside;
  }
  return inside;
}

export function modularBridgeContains(piece:Piece,point:Cell){
  const stone=piece.kind==="stone-bridge";
  const area=footprint(piece), vertical=area.y>area.x, span=vertical?area.y:area.x;
  const at:BridgeProjection=(along,side,up)=>{
    const where=project(piece.x+(vertical?.5+side:along),piece.y+(vertical?along:.5+side));
    return [where.x,where.y-up];
  };
  return bridgeOutlineContains(bridgeOutline(span,bridgeRise(stone)+railHeight(stone),at),point);
}

// The painted campaign already knows the footprint in the active geography.
export function drawPaintedBridge(ctx:CanvasRenderingContext2D, origin:Cell, area:Cell, zoom:number, stone:boolean, luxury:NonNullable<Piece["luxury"]>){
  const vertical=area.y>area.x, span=vertical?area.y:area.x;
  const at:BridgeProjection=(along,side,up)=>{
    const point=project(vertical?.5+side:along,vertical?along:.5+side);
    return [point.x,point.y-up];
  };
  ctx.save();
  ctx.translate(origin.x,origin.y);
  ctx.scale(zoom,zoom);
  drawBridgeDeck(ctx,span,stone,luxury,at,zoom);
  ctx.restore();
  return bridgeOutline(span,bridgeRise(stone)+railHeight(stone),(along,side,up)=>{
    const [x,y]=at(along,side,up);
    return [origin.x+x*zoom,origin.y+y*zoom];
  });
}

export function drawModularBridge(ctx:CanvasRenderingContext2D,piece:Piece) {
  const vertical=piece.adaptive&&piece.facing===1;
  const area=footprint(piece),span=vertical?area.y:area.x;
  const masonry=piece.kind==="stone-bridge";
  drawBridgeDeck(ctx,span,masonry,piece.luxury??"rustic",(x,side,up)=>{
    const at=project(piece.x+(vertical?.5+side:x),piece.y+(vertical?x:.5+side));
    return [at.x,at.y-up];
  });
}

export function drawSharedBridge(ctx:CanvasRenderingContext2D,from:Cell,to:Cell,masonry:boolean,luxury:NonNullable<Piece["luxury"]>="rustic"){
  const dx=to.x-from.x,dy=to.y-from.y,span=Math.hypot(dx,dy);
  if(span<1.3)return;
  drawBridgeDeck(ctx,span,masonry,luxury,(x,side,up)=>{
    const at=project(from.x+(dx*x-dy*side)/span,from.y+(dy*x+dx*side)/span);
    return [at.x,at.y-up];
  });
}

function drawBridgeDeck(ctx:CanvasRenderingContext2D,span:number,masonry:boolean,luxury:NonNullable<Piece["luxury"]>,
  p:BridgeProjection, paintedZoom?:number){
  const painted=paintedZoom!==undefined;
  const close=paintedZoom===undefined||paintedZoom>=.57;
  const high=bridgeRise(masonry), parapet=railHeight(masonry);
  const monumental=useEnvironmentArt&&masonry;
  const finish=painted&&masonry?stoneFinishes[luxury]:undefined;
  const detailed=isFinishProof||painted;
  const dressed=monumental&&(luxury==="noble"||luxury==="royal"||luxury==="imperial");
  const gilt=dressed&&(luxury==="royal"||luxury==="imperial");
  const bays=Math.max(1,Math.round((span-1)/1.6));
  const archWidth=(span-.56)/bays;
  const rise=(x:number)=>high*Math.min(1,x/.62,(span-x)/.62);
  const path=(points:[number,number][])=>{
    const outline=new Path2D();
    points.forEach(([x,y],index)=>index?outline.lineTo(x,y):outline.moveTo(x,y));
    outline.closePath();
    return outline;
  };
  const stops=[0,.62,span-.62,span];
  const near=monumental?.49:.44,far=-near;
  if(detailed){
    ctx.fillStyle="#244c4b42";
    ctx.fill(path([p(.1,-.35,-2),p(span,-.35,-2),p(span,.71,-5),p(.1,.71,-5)]));
    for(const end of [0,span]){
      const inner=end===0?.67:span-.67;
      const tail=end===0?-.20:span+.20;
      const platform=path([p(tail,-.37,0),p(inner,-.49,rise(inner)),p(inner,.49,rise(inner)),p(tail,.37,0)]);
      ctx.fillStyle=masonry?"#9b8767":"#826244";ctx.fill(platform);
      ctx.strokeStyle="#d8c49b";ctx.lineWidth=1.4;ctx.stroke(platform);
    }
  }
  const face=path([...stops.map(x=>p(x,near,rise(x))),p(span,near,-4),p(0,near,-4)]);
  const archEdges=painted?new Path2D():undefined;
  for(let bay=0;bay<bays;bay++){
    const a=.28+archWidth*bay+.09,b=a+archWidth-.18,m=(a+b)/2;
    const arch=new Path2D();
    arch.moveTo(...p(a,near,-4));
    arch.lineTo(...p(a,near,1));
    arch.quadraticCurveTo(...p(a,near,high-3),...p(m,near,high-3));
    arch.quadraticCurveTo(...p(b,near,high-3),...p(b,near,1));
    arch.lineTo(...p(b,near,-4));
    archEdges?.addPath(arch);
    arch.closePath();
    face.addPath(arch);
  }
  ctx.fillStyle=finish?.face??(monumental?(dressed?"#9c8c6f":"#8d7962"):masonry?"#8e795b":"#684a31");ctx.fill(face,"evenodd");
  ctx.strokeStyle=masonry?"#d1ba8c":"#ac8551";ctx.lineWidth=1.2;ctx.stroke(archEdges??face);
  if(detailed&&masonry&&close){
    ctx.save();ctx.clip(face,"evenodd");
    ctx.strokeStyle="#4e433454";ctx.lineWidth=.8;
    for(let h=0;h<high;h+=4){
      ctx.beginPath();ctx.moveTo(...p(0,near,h));ctx.lineTo(...p(span,near,h));ctx.stroke();
      for(let x=(h%8===0?.18:.33);x<span;x+=.35){
        ctx.beginPath();ctx.moveTo(...p(x,near,h));ctx.lineTo(...p(x,near,h+4));ctx.stroke();
      }
    }
    ctx.restore();
    for(let i=1;i<bays;i++){
      const x=.28+archWidth*i;
      ctx.fillStyle="#b7a17c";
      ctx.fill(path([p(x-.11,near,1),p(x+.11,near,1),p(x+.11,near,high),p(x-.11,near,high)]));
    }
  }
  if(painted&&!masonry){
    const split=span/(bays+1);
    for(let index=1;index<=bays;index++){
      const x=index*split, top=rise(x);
      const post=path([p(x-.09,near,top),p(x+.09,near,top),p(x+.09,near,-4),p(x-.09,near,-4)]);
      ctx.fillStyle="#654530";
      ctx.fill(post);
      ctx.strokeStyle="#bb925b";
      ctx.lineWidth=.85;
      ctx.stroke(post);
    }
  }
  const timber=luxury==="rustic"?"#99774f":luxury==="prosperous"?"#ae8656":luxury==="noble"?"#967055":luxury==="royal"?"#826049":"#af865e";
  ctx.fillStyle=finish?.deck??(masonry?"#d3bf92":painted?timber:"#ac8757");
  ctx.fill(path([...stops.map(x=>p(x,far,rise(x))),...stops.slice().reverse().map(x=>p(x,near,rise(x)))]));
  ctx.strokeStyle=masonry?"#9279527a":"#65482f99";ctx.lineWidth=1;
  for(let x=.3;close&&x<span-.035;x+=.26){
    ctx.beginPath();ctx.moveTo(...p(x,far,rise(x)));ctx.lineTo(...p(x,near,rise(x)));ctx.stroke();
    if(painted&&!masonry){
      ctx.strokeStyle="#efcd9c5c";
      ctx.beginPath();ctx.moveTo(...p(x+.035,far,rise(x+.035)));ctx.lineTo(...p(x+.035,near,rise(x+.035)));ctx.stroke();
      ctx.strokeStyle="#65482f99";
    }
  }
  for(const side of [far,near]){
    if(monumental){
      const wall=path([...stops.map(x=>p(x,side,rise(x)+parapet)),
        ...stops.slice().reverse().map(x=>p(x,side,rise(x)))]);
      ctx.fillStyle=side===near?(finish?.nearRail??(dressed?"#b5a583":"#a49578")):(finish?.farRail??"#e4cf9f");ctx.fill(wall);
      ctx.strokeStyle=dressed?"#f7e9bf":"#e5d1a6";ctx.lineWidth=2.5;
      ctx.beginPath();stops.forEach((x,i)=>i?ctx.lineTo(...p(x,side,rise(x)+parapet)):ctx.moveTo(...p(x,side,rise(x)+parapet)));ctx.stroke();
      for(let x=.28;close&&x<span;x+=.72){
        const at=rise(x)+parapet;
        ctx.fillStyle=gilt?"#bba05e":"#c5b08b";
        ctx.fill(path([p(x-.07,side,at-4),p(x+.08,side,at-4),p(x+.08,side,at+3),p(x-.07,side,at+3)]));
      }
      continue;
    }
    ctx.strokeStyle=masonry?"#e6cca0":"#805836";ctx.lineWidth=2.1;
    ctx.beginPath();stops.forEach((x,i)=>{
      const point=p(x,side,rise(x)+7);
      if(i)ctx.lineTo(...point);else ctx.moveTo(...point);
    });
    ctx.stroke();
    ctx.beginPath();
    for(let x=.12;close&&x<span;x+=.37){
      ctx.moveTo(...p(x,side,rise(x)));ctx.lineTo(...p(x,side,rise(x)+7));
    }
    ctx.stroke();
  }
}
