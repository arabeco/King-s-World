import { Capacitor } from "@capacitor/core";
import { freezeSurface, type RenderSurface } from "./renderTextures";
import { useEnvironmentArt, isLandscapeProof } from "./territoryStudy";
import { project } from "./valley";
import { type BoundaryModule } from "./boundaryModel";
export { boundaryModules, boundaryOpacity } from "./boundaryModel";

function shape(ctx: CanvasRenderingContext2D, color: string, ...points: [number, number][]) {
  ctx.beginPath();
  for (let i = 0; i < points.length; i++) {
    const [x, y] = points[i];
    if (!i) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function prism(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, height: number,
  colors: readonly [string, string, string], cap = 0) {
  const a = radius, b = radius / 2;
  shape(ctx, colors[1], [x-a,y], [x,y+b], [x,y+b-height], [x-a,y-height]);
  shape(ctx, colors[2], [x,y+b], [x+a,y], [x+a,y-height], [x,y+b-height]);
  shape(ctx, colors[0], [x-a,y-height], [x,y-b-height-cap], [x+a,y-height], [x,y+b-height]);
}

const stone = isLandscapeProof?["#dfcfaa","#b4a17f","#807458"] as const:["#c7ba9a","#9b8a6e","#6e6454"] as const;
const wood = ["#ae8f59", "#86653d", "#5f492f"] as const;
const darkWood = ["#96774f", "#775735", "#543d2a"] as const;
type ModuleStamp = {image:RenderSurface;left:number;top:number;spanX:number;spanY:number};
const stamps = new Map<string,ModuleStamp>();
const native = Capacitor.isNativePlatform();
const stampBudget=(native?7:14)*1024**2;
let bytes=0;
export const boundaryMemory = ()=>bytes;

function tower(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, height: number, roof: boolean) {
  const face = roof ? stone : darkWood;
  prism(ctx,x,y,radius+2,6,face);
  prism(ctx,x,y-3,radius,height,face);
  const plinth = y+radius*.5-4;
  ctx.strokeStyle = roof ? "#594e3d99" : "#392c20a0";
  ctx.lineWidth = .8;
  ctx.beginPath();
  for (let course = 2; course < height-3; course += roof ? 5 : 4) {
    ctx.moveTo(x-radius,plinth-radius/2-course);
    ctx.lineTo(x,plinth-course);
    ctx.lineTo(x+radius,plinth-radius/2-course);
    if (roof) {
      const k = (course % 2 ? .30 : .60) * radius;
      ctx.moveTo(x-k,plinth-k/2-course);
      ctx.lineTo(x-k,plinth-k/2-course-4);
      ctx.moveTo(x+radius-k,plinth-(radius-k)/2-course);
      ctx.lineTo(x+radius-k,plinth-(radius-k)/2-course-4);
    }
  }
  ctx.stroke();
  prism(ctx,x,y-height-1,radius+2,4,face);
  if(roof&&useEnvironmentArt){
    prism(ctx,x,y-10,radius+3,3,stone);
    prism(ctx,x,y-height*.72,radius+2.5,3,stone);
  }
  const slit = plinth-height*.65;
  shape(ctx,"#302719",[x-3,slit],[x+1,slit+2],[x+1,slit+9],[x-3,slit+7]);
  if (roof) {
    const top = y-height-6;
    shape(ctx,isLandscapeProof?"#4c807b":"#58626a",[x-radius-2,top],[x,top-21],[x,top+radius*.5]);
    shape(ctx,isLandscapeProof?"#294f51":"#343f49",[x,top+radius*.5],[x,top-21],[x+radius+2,top]);
    shape(ctx,"#7c7b70",[x-.9,top-24],[x+1.3,top-24],[x+1.3,top-18],[x-.9,top-18]);
    ctx.strokeStyle = "#b1a88f38";
    for (let row = 1; row <= 3; row++) {
      const t = row/4;
      ctx.beginPath();
      ctx.moveTo(x-(radius+2)*t,top-21+21*t);
      ctx.lineTo(x,top-21+(21+radius*.5)*t);
      ctx.lineTo(x+(radius+2)*t,top-21+21*t);
      ctx.stroke();
    }
  }
}

function gatehouse(ctx: CanvasRenderingContext2D, dx: number, dy: number, rock: boolean, ceremonial: boolean) {
  const colors = rock ? stone : wood;
  const spring = rock ? 14 : 13;
  const height = ceremonial ? (isLandscapeProof?55:48) : rock ? 43 : 30;
  const arch = ceremonial ? 33 : rock ? 30 : 22;
  const near = Math.hypot(dx,dy);
  const sideX = (near ? -dy/near : 0)*(rock ? 6 : 4);
  const sideY = (near ? dx/near : 1)*(rock ? 4 : 3);
  const point = (t: number, z: number, offset = 0): [number,number] =>
    [dx*t+sideX*offset,dy*t-z+sideY*offset];
  const a = .08, b = .92;
  shape(ctx,"#29291d65",point(-.2,-2,-1),point(1.2,-2,-1),point(1.2,-3,2.5),point(-.2,-3,2.5));
  shape(ctx,colors[2],point(a,0,-1),point(a,0),point(a,height),point(a,height,-1));
  shape(ctx,colors[0],point(a,height),point(b,height),point(b,height,-1),point(a,height,-1));
  ctx.fillStyle = rock ? "#9c8d75" : "#775839";
  ctx.beginPath();
  ctx.moveTo(...point(a,spring));
  ctx.lineTo(...point(a,height));
  ctx.lineTo(...point(b,height));
  ctx.lineTo(...point(b,spring));
  ctx.quadraticCurveTo(...point(.78,arch+1),...point(.5,arch));
  ctx.quadraticCurveTo(...point(.22,arch+1),...point(a,spring));
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rock ? "#d1b991" : "#ac8751";
  ctx.lineWidth = rock ? 3 : 2;
  ctx.beginPath();
  ctx.moveTo(...point(a,spring));
  ctx.quadraticCurveTo(...point(.22,arch+1),...point(.5,arch));
  ctx.quadraticCurveTo(...point(.78,arch+1),...point(b,spring));
  ctx.stroke();
  for (const t of [a,b]) tower(ctx,dx*t,dy*t,ceremonial ? (isLandscapeProof?13:10) : rock ? 9 : 5,ceremonial ? (isLandscapeProof?56:50) : rock ? 42 : 29,rock);
  if (rock) {
    const [x,y] = point(.5,height-7);
    shape(ctx,ceremonial ? "#345b60" : "#78372e",[x-3,y],[x+3,y],[x+3,y+12],[x,y+14],[x-3,y+12]);
    shape(ctx,"#dbb77c",[x-.8,y+3],[x+.8,y+3],[x+.8,y+10],[x-.8,y+10]);
    if (ceremonial) {
      ctx.strokeStyle="#d6ba7b";
      ctx.lineWidth=1.3;
      ctx.beginPath();ctx.moveTo(...point(.20,height-3));ctx.lineTo(...point(.80,height-3));ctx.stroke();
    }
  }
}

function buildModule(ctx: CanvasRenderingContext2D, module: BoundaryModule) {
  const rock = module.style === "wall";
  const stakes = module.style === "palisade";
  const height = rock ? (isLandscapeProof?44:37) : stakes ? 24 : 9;
  if (module.kind === "corner") {
    if (rock || stakes) tower(ctx,0,0,rock ? (isLandscapeProof?15:13) : 5,rock ? (isLandscapeProof?54:48) : 30,rock);
    else prism(ctx,0,0,3,12,wood);
    return;
  }
  let { dx, dy } = module;
  if (dx < 0) {
    ctx.translate(dx,dy);
    dx=-dx; dy=-dy;
  }
  const length = Math.hypot(dx,dy);
  if (module.kind === "gate") {
    if (rock || stakes) gatehouse(ctx,dx,dy,rock,Boolean(module.ceremonial&&rock));
    else for (const t of [.08,.92]) prism(ctx,dx*t,dy*t,3.3,14,wood);
    return;
  }
  ctx.strokeStyle = "#231c1555";
  ctx.lineWidth = rock ? 14 : stakes ? 7 : 4;
  ctx.beginPath(); ctx.moveTo(5,3); ctx.lineTo(dx+5,dy+3); ctx.stroke();

  if (rock) {
    const ux=length ? -dy/length : 0, uy=length ? dx/length : 1;
    const tx=ux*(isLandscapeProof?9:7), ty=uy*(isLandscapeProof?7:6);
    const front = dy >= 0 ? "#a39174" : "#7d7464";
    shape(ctx,"#5e5445", [tx,ty], [dx+tx,dy+ty], [dx+tx,dy+ty-5], [tx,ty-5]);
    shape(ctx,front,[tx,ty-4],[dx+tx,dy+ty-4],[dx+tx,dy+ty-height],[tx,ty-height]);
    const courses=isLandscapeProof?8:6, rows=Math.max(2,Math.round(length/6));
    for (let row=0; row<courses; row++) {
      const lower = 5+row*4.45, upper=lower+3.8;
      for (let j=-1; j<rows; j++) {
        const offset = row%2 ? .5 : 0;
        const a=Math.max(0,(j+offset)/rows), b=Math.min(1,(j+offset+.87)/rows);
        if (b<=a) continue;
        const tones = isLandscapeProof?(dy>=0?["#d3bf9a","#b19a75","#c2ac85"]:["#ad9d7f","#887c65","#9e9177"]):dy>=0?["#b4a186","#99866a","#ad9a7e"]:["#8f8270","#73695b","#817767"];
        shape(ctx,tones[((j+rows)*7+row*5)%3],
          [a*dx+tx,a*dy+ty-lower],[b*dx+tx,b*dy+ty-lower],
          [b*dx+tx,b*dy+ty-upper],[a*dx+tx,a*dy+ty-upper]);
      }
    }
    shape(ctx,isLandscapeProof?"#dfcda9":"#c3b395",[-tx,-ty-height],[dx-tx,dy-ty-height],[dx+tx,dy+ty-height],[tx,ty-height]);
    const teeth = Math.max(2,Math.round(length/8));
    for (let k=0;k<teeth;k++) {
      const t = (k+.5)/teeth;
      prism(ctx,dx*t+tx*.68,dy*t+ty*.68-height,3.6,5.5,stone);
      prism(ctx,dx*t-tx*.75,dy*t-ty*.75-height,2.2,3.5,stone);
    }
  } else if (stakes) {
    const posts=Math.max(4,Math.ceil(length/3.2));
    for (let i = 0; i < posts; i++) {
      const t = (i+.42)/posts;
      prism(ctx, dx*t, dy*t, 2.6, height + (i%3)*1.4, i%2 ? wood : darkWood, 2.8);
    }
    for (const z of [7,15]) {
      shape(ctx,darkWood[1],[0,-z],[dx,dy-z],[dx,dy-z-2.5],[0,-z-2.5]);
    }
  } else {
    for (const rail of [4,8]) {
      shape(ctx,rail===8 ? wood[0] : wood[1],[0,-rail],[dx,dy-rail],[dx,dy-rail+2],[0,-rail+2]);
    }
    for (const t of [0,.5]) prism(ctx,dx*t,dy*t,2.1,12,wood);
  }
}

export function drawBoundaryVector(ctx:CanvasRenderingContext2D,module:BoundaryModule) {
  const origin=project(module.x,module.y);
  ctx.save();
  ctx.translate(origin.x,origin.y);
  buildModule(ctx,module);
  ctx.restore();
}

export function boundaryStamp(module: BoundaryModule,pixelsPerUnit: number) {
  const scale=pixelsPerUnit<.65?.625 : pixelsPerUnit<1.2?1 : native?1.25:1.5;
  const id=[scale,module.style,module.kind,module.ceremonial,module.dx.toFixed(1),module.dy.toFixed(1)].join(":");
  const origin=project(module.x,module.y);
  let stamp=stamps.get(id);
  if(stamp) stamps.delete(id);
  else {
    const isRock=module.style==="wall";
    const span=module.kind==="span";
    const pad=span ? 15 : isRock ? 19 : 14;
    const highest=span ? (isRock?(isLandscapeProof?55:44):module.style==="palisade"?30:17) : isRock?(isLandscapeProof?98:83):44;
    const left=Math.floor(Math.min(0,module.dx))-pad;
    const top=Math.floor(Math.min(0,module.dy))-highest;
    const spanX=Math.ceil(Math.max(0,module.dx))+pad+8-left;
    const spanY=Math.ceil(Math.max(0,module.dy))+12-top;
    const canvas=document.createElement("canvas");
    canvas.width=Math.ceil(spanX*scale);
    canvas.height=Math.ceil(spanY*scale);
    bytes+=canvas.width*canvas.height*4;
    const ctx=canvas.getContext("2d")!;
    ctx.scale(canvas.width/spanX,canvas.height/spanY);
    ctx.translate(-left,-top);
    buildModule(ctx,module);
    stamp={image:freezeSurface(canvas),left,top,spanX,spanY};
  }
  stamps.set(id,stamp);
  while(bytes>stampBudget&&stamps.size>1) {
    const key=stamps.keys().next().value!;
    const {image}=stamps.get(key)!;
    bytes-=image.width*image.height*4;
    stamps.delete(key);
    image.dispose();
  }
  return {stamp:stamp.image.source,x:origin.x+stamp.left,y:origin.y+stamp.top,width:stamp.spanX,height:stamp.spanY};
}
