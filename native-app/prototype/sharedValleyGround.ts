import { lakeEdge } from "./sharedValleyWater";
import { drawSharedBridge } from "./modularBridge";
import { project, type Cell } from "./valley";
import { WORLD_HEIGHT, WORLD_WIDTH, type SharedGeography } from "./sharedValleyGeography";
import type { SharedValley } from "./sharedValleyWorld";
import { cityAtlas, type SharedLink } from "./sharedValleyReign";
import {paintAtlasCity,type AtlasCity} from "./sharedCityAtlas";

function path(points: Cell[], close = false) {
  const result = new Path2D();
  for(const [i,{x,y}] of points.entries()) {
    const at=project(x,y);
    if(i) result.lineTo(at.x,at.y);
    else result.moveTo(at.x,at.y);
  }
  if(close) result.closePath();
  return result;
}

const sample = (n: number, point: (i:number)=>Cell) => Array.from({length:n},(_,i)=>point(i));

function ellipse(center: Cell, rx: number, ry: number, variation = 0) {
  return path(sample(36,i=>{
    const angle=i/36*Math.PI*2;
    const edge=1+variation*Math.sin(angle*3)*Math.cos(angle*5);
    return {x:center.x+Math.cos(angle)*rx*edge,y:center.y+Math.sin(angle)*ry*edge};
  }),true);
}

export function sharedGround(world: SharedGeography,demo?:SharedValley) {
  const outline=path([{x:0,y:0},{x:WORLD_WIDTH,y:0},{x:WORLD_WIDTH,y:WORLD_HEIGHT},{x:0,y:WORLD_HEIGHT}],true);
  const river = (margin: number) => {
    const geometry=new Path2D();
    for(const stream of world.streams){
      const count=Math.ceil((stream.end-stream.start)/1.8)+1;
      const bank=(i:number,side:number)=>{
        const x=stream.start+(stream.end-stream.start)*i/(count-1);
        return {x,y:stream.axis(x)+side*Math.max(.12,stream.half(x)+margin)};
      };
      geometry.addPath(path([...sample(count,i=>bank(i,-1)),...sample(count,i=>bank(count-1-i,1))],true));
    }
    for(const lake of world.lakes)geometry.addPath(path(sample(84,i=>{
      const a=i/84*2*Math.PI, edge=lakeEdge(lake,a);
      return {x:lake.x+Math.cos(a)*(lake.rx+margin)*edge,y:lake.y+Math.sin(a)*(lake.ry+margin)*edge};
    }),true));
    return geometry;
  };
  const banks = [river(1.15),river(.1),river(-1.2),river(-2.35)];
  const green = ["#b4b878","#a7ae6b","#91a365","#738e52","#587b4b","#426b46"];
  const groves=green.map(()=>new Path2D());
  const canopy=Array.from({length:3},()=>new Path2D());
  for(let y=-4;y<WORLD_HEIGHT+5;y+=9) for(let x=-4;x<WORLD_WIDTH+5;x+=9) {
    const density=world.growth(x,y);
    const jitter=world.unit(x,y,6);
    const color=Math.max(0,Math.min(green.length-1,Math.floor(density*green.length)));
    groves[color].addPath(ellipse({x:x+jitter*7,y:y+world.unit(x,y,7)*7},9+jitter*6,5+jitter*6,.32));
  }

  for(let y=3;y<WORLD_HEIGHT;y+=4)for(let x=3;x<WORLD_WIDTH;x+=4){
    const a=x+world.unit(x,y,35)*3,b=y+world.unit(x,y,36)*3;
    const growth=world.growth(a,b);
    if(growth<.48||world.wet(a,b,2.7)||world.unit(x,y,37)>(growth-.4)*1.55)continue;
    const size=.7+world.unit(x,y,38)*1.1;
    canopy[Math.min(2,Math.floor(world.unit(x,y,39)*3))].addPath(ellipse({x:a,y:b},size*1.65,size,.16));
  }

  const roads = Array.from({length:10},()=>new Path2D());
  const city = (realm: number, index: number) => (demo?.realms??[])[realm].places[index].wall;
  const connect = (a: Cell,b: Cell,bend:number) => path(sample(25,i=>{
    const t=i/24;
    const y=a.y+(b.y-a.y)*t+Math.sin(t*Math.PI)*bend;
    return {x:a.x+(b.x-a.x)*t,y};
  }));
  for(const [i,{places}] of (demo?.realms??[]).entries()) {
    for(const place of places.slice(1)) roads[i].addPath(connect(places[0].wall,place.wall,2));
  }
  const connections=(demo?.realms??[]).map((_,i)=>i%5===4?new Path2D():connect(city(i,2),city(i+1,1),1.5));
  const crossings=Array.from({length:demo?5:0},(_,i)=>{
    const x=world.seats[i].x;
    const axis=world.river(x);
    let near=axis,far=axis;
    while(world.wet(x,near,1.2))near-=.5;
    while(world.wet(x,far,1.2))far+=.5;
    const approaches=connect(city(i,3),{x,y:near},0);
    approaches.addPath(connect({x,y:far},city(i+5,1),0));
    return {approaches,bridge:path([{x,y:near},{x,y:far}])};
  });
  const summaries=(demo?.districts??[]).map(({city,buildings,realm})=>({city,atlas:cityAtlas(city,buildings),realm,opacity:1}));
  const offset=project(0,WORLD_HEIGHT);
  const extent=project(WORLD_WIDTH,0);
  extent.x-=offset.x;
  extent.y+=offset.y;
  const terrain=document.createElement("canvas");
  const density=.095;
  terrain.width=Math.ceil(extent.x*density);
  terrain.height=Math.ceil(extent.y*density);
  const terrainCtx=terrain.getContext("2d")!;
  terrainCtx.setTransform(density,0,0,density,-offset.x*density,0);
  terrainCtx.fillStyle="#919c5c";
  terrainCtx.fillRect(offset.x,0,extent.x,extent.y);
  terrainCtx.globalAlpha=.6;
  groves.forEach((grove,i)=>{terrainCtx.fillStyle=green[i];terrainCtx.fill(grove);});
  canopy.forEach((shape,i)=>{terrainCtx.fillStyle=["#365d42","#52794d","#6c8f54"][i];terrainCtx.fill(shape);});
  terrainCtx.globalAlpha=1;
  banks.forEach((bank,i)=>{terrainCtx.fillStyle=["#b1ab75","#64a6a0","#3b8996","#296b80"][i];terrainCtx.fill(bank);});
  if(world.version>=2){
    terrainCtx.save();
    terrainCtx.transform(36,18,-36,18,0,0);
    terrainCtx.globalCompositeOperation="destination-out";
    const falloff=9;
    for(const [x,y,dx,dy,w,h] of [
      [0,0,falloff,0,falloff,WORLD_HEIGHT],[WORLD_WIDTH,0,-falloff,0,-falloff,WORLD_HEIGHT],
      [0,0,0,falloff,WORLD_WIDTH,falloff],[0,WORLD_HEIGHT,0,-falloff,WORLD_WIDTH,-falloff],
    ]){
      const mist=terrainCtx.createLinearGradient(x,y,x+dx,y+dy);
      mist.addColorStop(0,"#000c");mist.addColorStop(1,"#0000");
      terrainCtx.fillStyle=mist;terrainCtx.fillRect(x,y,w,h);
    }
    terrainCtx.restore();
  }
  const linkPaths=new WeakMap<SharedLink,{road:Path2D;bridges:{path:Path2D;from:Cell;to:Cell}[]}>();
  return (ctx:CanvasRenderingContext2D,area:{left:number;top:number;right:number;bottom:number},active:number,atlas:boolean,scale:number,pilot?:{cities:AtlasCity[];links:SharedLink[];texture?:CanvasPattern|null})=>{
    ctx.fillStyle="#273e31";
    ctx.fillRect(area.left,area.top,area.right-area.left,area.bottom-area.top);
    ctx.save();
    ctx.clip(outline);
    ctx.drawImage(terrain,offset.x,0,extent.x,extent.y);
    if(pilot?.texture&&scale>.18){
      ctx.save();
      ctx.globalAlpha=Math.min(.22,(scale-.18)*.65);
      ctx.globalCompositeOperation="soft-light";
      ctx.fillStyle=pilot.texture;
      ctx.fillRect(area.left,area.top,area.right-area.left,area.bottom-area.top);
      ctx.restore();
    }
    ctx.lineJoin="round";ctx.lineCap="round";
    const dirt = (road:Path2D) => {
      ctx.strokeStyle="#776a45";ctx.lineWidth=36;ctx.stroke(road);
      ctx.strokeStyle="#c5ac78";ctx.lineWidth=26;ctx.stroke(road);
    };
    for(let i=0;i<active;i++) {
      dirt(roads[i]);
      if(i+1<active && i%5!==4)dirt(connections[i]);
      if(i<5 && i+5<active) {
        dirt(crossings[i].approaches);
        ctx.strokeStyle="#4d5748";ctx.lineWidth=65;ctx.stroke(crossings[i].bridge);
        ctx.strokeStyle="#b9aa89";ctx.lineWidth=47;ctx.stroke(crossings[i].bridge);
      }
    }
    if(atlas)for(const city of summaries)if(city.realm<active)paintAtlasCity(ctx,city,scale);
    if(pilot) {
      for(const link of pilot.links) {
        let drawn=linkPaths.get(link);
        if(!drawn){drawn={road:path(link.points),bridges:link.bridges.filter(span=>span.length>1).map(span=>({path:path(span),from:span[0],to:span.at(-1)!}))};linkPaths.set(link,drawn);}
        const color=link.material==="imperial"?"#ebd5a4":link.material==="stone"?"#b9ac99":link.material==="gravel"?"#c1aa89":"#c5ac78";
        ctx.strokeStyle="#776a45";ctx.lineWidth=36;ctx.stroke(drawn.road);
        ctx.strokeStyle=color;ctx.lineWidth=26;ctx.stroke(drawn.road);
        for(const span of drawn.bridges) {
          const p=project(span.from.x,span.from.y),q=project(span.to.x,span.to.y);
          if(Math.max(p.x,q.x)<area.left-80||Math.min(p.x,q.x)>area.right+80||
             Math.max(p.y,q.y)<area.top-120||Math.min(p.y,q.y)>area.bottom+120)continue;
          if(scale>.34){
            drawSharedBridge(ctx,span.from,span.to,link.material==="stone"||link.material==="imperial",
              link.material==="imperial"?"imperial":"rustic");
            continue;
          }
          ctx.strokeStyle="#4d5748";ctx.lineWidth=66;ctx.stroke(span.path);
          ctx.strokeStyle="#c8b690";ctx.lineWidth=48;ctx.stroke(span.path);
        }
      }
      for(const city of pilot.cities)paintAtlasCity(ctx,city,scale);
    }
    ctx.restore();
  };
}
