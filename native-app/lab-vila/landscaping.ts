import { between, bridgeEnds, buildings, floorInverse, floorPoint, distance, door, joinRoad, paintCanCross, scene, type Area, type Layout, type Point, type Road } from "./layout";

type ColorWidth=[number,string];

function roadPath(path:Path2D,road:Road){
  path.moveTo(road[0].x,road[0].y);
  for(let i=1;i<road.length-1;i++){
    const b=between(road[i],road[i+1]);
    path.quadraticCurveTo(road[i].x,road[i].y,b.x,b.y);
  }
  path.lineTo(road.at(-1)!.x,road.at(-1)!.y);
}

function masonryPad(path:Path2D,center:Point,u:number,v:number){
  const bevel=Math.min(u,v)*.22;
  const corners=[
    [-u+bevel,-v],[u-bevel,-v],[u,-v+bevel],[u,v-bevel],
    [u-bevel,v],[-u+bevel,v],[-u,v-bevel],[-u,-v+bevel],
  ];
  corners.forEach(([x,y],i)=>{
    const point=floorPoint({x,y});
    if(i)path.lineTo(center.x+point.x,center.y+point.y);
    else path.moveTo(center.x+point.x,center.y+point.y);
  });
  path.closePath();
}

function contact(ctx:CanvasRenderingContext2D,point:Point,width:number,depth:number){
  ctx.save();
  ctx.translate(point.x+2,point.y+2);
  ctx.scale(width,depth);
  const shade=ctx.createRadialGradient(0,0,.12,0,0,1);
  shade.addColorStop(0,"#251e17aa");
  shade.addColorStop(.54,"#36281971");
  shade.addColorStop(1,"#32271e00");
  ctx.fillStyle=shade;
  ctx.fillRect(-1,-1,2,2);
  ctx.restore();
}

function areaPath(ctx:CanvasRenderingContext2D,{a,b}:Area,pad=0){
  const x=(a.x+b.x)/2,y=(a.y+b.y)/2;
  const rx=Math.abs(a.x-b.x)/2+pad,ry=Math.abs(a.y-b.y)/2+pad*.63;
  for(let i=0;i<=48;i++){
    const t=i/48*Math.PI*2;
    const wave=1+.055*Math.sin(t*3+.7)+.026*Math.cos(t*7);
    const px=x+Math.cos(t)*rx*wave,py=y+Math.sin(t)*ry*wave;
    if(i)ctx.lineTo(px,py);else ctx.moveTo(px,py);
  }
  ctx.closePath();
}

function garden(ctx:CanvasRenderingContext2D,area:Area){
  const {a,b}=area;
  ctx.save();ctx.beginPath();areaPath(ctx,area,4);
  ctx.fillStyle="#50452f88";ctx.fill();
  ctx.beginPath();areaPath(ctx,area);ctx.clip();
  const left=Math.min(a.x,b.x), top=Math.min(a.y,b.y);
  const right=Math.max(a.x,b.x), bottom=Math.max(a.y,b.y);
  const shade=ctx.createLinearGradient(left,top,right,bottom);
  shade.addColorStop(0,"#796243");shade.addColorStop(1,"#534d36");
  ctx.fillStyle=shade;ctx.fillRect(left-8,top-8,right-left+16,bottom-top+16);
  ctx.lineCap="round";
  let seed=Math.floor(a.x*19+a.y*31);
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return (seed>>>0)/4294967296;};
  for(let i=0;i<(right-left)*(bottom-top)*.14;i++){
    const x=left+(right-left)*random(),y=top+(bottom-top)*random();
    ctx.fillStyle=i%3===0?"#ddbc755a":"#2a332259";
    ctx.fillRect(x,y,1+random()*2,1+random());
  }
  const greens=["#677b49","#849351","#516c3e","#9a9a57","#607747"];
  for(let y=top+2;y<bottom+3;y+=6.5)for(let x=left;x<right+3;x+=6.5){
    const px=x+random()*6,py=y+random()*5;
    ctx.strokeStyle="#3b5030aa";ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(px,py+2);ctx.lineTo(px+1,py-3);ctx.stroke();
    for(let leaf=0;leaf<3;leaf++){
      ctx.fillStyle=greens[Math.floor(random()*greens.length)];
      ctx.beginPath();ctx.ellipse(px+leaf*2-2,py-random()*4,1.2+random()*2,1.4,(leaf-1)*.8,0,Math.PI*2);ctx.fill();
    }
    if(random()<.36){
      ctx.fillStyle=["#dfb16a","#d7938d","#e9dcb6","#aa94b3"][Math.floor(random()*4)];
      ctx.beginPath();ctx.arc(px+1,py-3,1+random(),0,Math.PI*2);ctx.fill();
    }
  }
  ctx.restore();
}

export function paintLandscape(ctx:CanvasRenderingContext2D,layout:Layout,paving:HTMLImageElement,preview?:{road?:Road;area?:Area}){
  const roads=preview?.road&&preview.road.length>1?[...layout.roads,preview.road]:[...layout.roads];
  const areas=preview?.area?[...layout.areas,preview.area]:layout.areas;
  const pads=new Path2D();
  const elevated=new Path2D();
  for(const area of areas){
    if(area.kind==="garden")garden(ctx,area);
    else{
      const center=between(area.a,area.b);
      masonryPad(pads,center,Math.abs(area.a.x-area.b.x)*.26,Math.abs(area.a.y-area.b.y)*.51);
    }
  }
  for(const p of layout.pieces){
    if(p.kind==="ponte"){
      for(const end of bridgeEnds(p)){
        masonryPad(pads,end,15,13);
        const at=joinRoad(end,layout.roads,[],66);
        if(distance(end,at)>4&&paintCanCross(end,at,layout.pieces))roads.push([end,at]);
      }
    }
    if(p.kind==="escada"){
      const direction=p.facing%2?-1:1;
      masonryPad(pads,{x:p.x-12*direction,y:p.y+9},19,12);
      masonryPad(elevated,{x:p.x+15*direction,y:p.y-28},22,14);
    }
    if(p.kind==="canteiro")masonryPad(pads,{x:p.x,y:p.y+1},23,20);
    if(p.kind==="fonte")masonryPad(pads,p,25,25);
    if(p.kind==="muro")masonryPad(pads,{x:p.x,y:p.y+3},p.facing%2?11:33,p.facing%2?33:11);
    if(!buildings.has(p.kind))continue;
    const entrance=door(p);
    const at=joinRoad(entrance,layout.roads,[],80);
    if(distance(entrance,at)>5&&paintCanCross(entrance,at))roads.push([entrance,at]);
    masonryPad(pads,{x:p.x,y:p.y-3*p.scale},37*p.scale,31*p.scale);
    masonryPad(pads,entrance,13*p.scale,13*p.scale);
  }

  const groundRoad=new Path2D();
  for(const road of roads)if(road.length>1)roadPath(groundRoad,road.map(floorInverse));
  ctx.save();
  ctx.transform(1,.5,-1,.5,0,0);
  ctx.lineJoin=ctx.lineCap="round";
  const bands:ColorWidth[]=[[28,"#463c2f78"],[24,"#8b754f"],[20,"#b7a27b"]];
  for(const [width,color] of bands){ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke(groundRoad);}
  const roadStone=ctx.createPattern(paving,"repeat");
  roadStone?.setTransform(new DOMMatrix().scale(.51));
  ctx.lineWidth=17;
  ctx.strokeStyle=roadStone??"#af9673";ctx.stroke(groundRoad);
  ctx.restore();

  const stone=ctx.createPattern(paving,"repeat");
  stone?.setTransform(new DOMMatrix([.51,.255,-.51,.255,0,0]));
  function lay(path:Path2D,rise:number){
    ctx.save();
    ctx.translate(0,rise);
    ctx.fillStyle="#514230";ctx.fill(path);
    ctx.lineJoin="round";ctx.lineWidth=2;ctx.strokeStyle="#514230";ctx.stroke(path);
    ctx.restore();
    ctx.fillStyle=stone??"#a99271";ctx.fill(path);
    ctx.lineWidth=1.15;ctx.strokeStyle="#e4ce9d85";ctx.stroke(path);
  }
  lay(pads,2.5);
  lay(elevated,7);

  for(const p of layout.pieces){
    if(p.kind==="ponte"){
      for(const end of bridgeEnds(p))contact(ctx,end,25,10);
    }else if(buildings.has(p.kind)||p.kind==="fonte"||p.kind==="escada"||p.kind==="muro"||p.kind==="canteiro"){
      contact(ctx,p,scene.regions[p.kind][4]*p.scale*.49,13*p.scale);
    }
  }
}

export function landscapeSurface(layout:Layout,paving:HTMLImageElement){
  const canvas=document.createElement("canvas");
  canvas.width=scene.width;canvas.height=scene.height;
  paintLandscape(canvas.getContext("2d")!,layout,paving);
  return canvas;
}

export function previewSurface(preview:{road?:Road;area?:Area},paving:HTMLImageElement){
  const points=preview.road??[preview.area!.a,preview.area!.b];
  const x=Math.floor(Math.min(...points.map(p=>p.x)))-23;
  const y=Math.floor(Math.min(...points.map(p=>p.y)))-23;
  const image=document.createElement("canvas");
  image.width=Math.ceil(Math.max(...points.map(p=>p.x)))-x+23;
  image.height=Math.ceil(Math.max(...points.map(p=>p.y)))-y+23;
  const ctx=image.getContext("2d")!;
  ctx.translate(-x,-y);
  paintLandscape(ctx,{pieces:[],roads:[],areas:[]},paving,preview);
  return {image,x,y};
}
