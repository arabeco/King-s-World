import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { chromium } from "playwright";

const url=process.argv[2]??"http://127.0.0.1:5181";
const output=process.argv[3];
const countOption=process.argv.find(arg=>arg.startsWith("--count="));
const scenarios=countOption ? [Number(countOption.split("=")[1])] : [50,100,300,500];
const zoomMode=process.argv.find(arg=>arg.startsWith("--zoom="))?.split("=")[1] ?? "both";
assert.ok(["both","none","terrain","objects"].includes(zoomMode));
const browser=await chromium.launch({channel:"chromium"});
const browserSession=await browser.newBrowserCDPSession();
const mib=bytes=>bytes===null ? null : Math.round(bytes/1024**2*10)/10;
const round=n=>Math.round(n*10)/10;
const results=[];

function workingSet(processes) {
  if(process.platform!=="win32"||!processes.length) return null;
  const result=execFileSync("powershell.exe",["-NoProfile","-Command",
    "(Get-Process -Id "+processes.join(",")+" -ErrorAction SilentlyContinue | Measure-Object -Property WorkingSet64 -Sum).Sum"],
    {encoding:"utf8",timeout:4000});
  return Number(result.trim())||null;
}

try {
  for (const count of scenarios) {
    const context=await browser.newContext({viewport:{width:1440,height:850},deviceScaleFactor:1});
    const page=await context.newPage();
    await page.route("**/prototype/Imperio.tsx",route=>route.abort());
    await page.goto(url+"/imperio.html?escala=35");
    const session=await context.newCDPSession(page);
    const before=await browserSession.send("SystemInfo.getProcessInfo");
    const renderer=before.processInfo.filter(p=>p.type==="renderer").map(p=>p.id);
    const sample=await page.evaluate(async ({count,zoomMode})=>{
      const [{loadArt,drawValley,viewArt,rendererStats},{cities},{project,canTurn,isBridgeKind,isRoad,cellsOf,key},
        {territoryStudyLayout},{roadAnchors},{simulateVisit,newCampaign}]=await Promise.all(
          ["landscape","cities","valley","showcase","territorialRoads","campaign"].map(name=>import("/prototype/"+name+".ts")));
      const start=performance.now();
      const raw=await loadArt();
      const art=viewArt(raw,true);
      const seed=territoryStudyLayout();
      const pieces=seed.pieces.filter(p=>isRoad(p.kind)||isBridgeKind(p.kind)||p.kind==="citadel");
      const taken=new Set(pieces.flatMap(cellsOf).map(key));
      const plots=cities.map(city=>{
        const cells=[];
        for(let x=city.bounds.min.x;x<=city.bounds.max.x;x++) for(let y=city.bounds.min.y;y<=city.bounds.max.y;y++) {
          if(!taken.has(key({x,y}))) cells.push({x,y});
        }
        return cells.sort((a,b)=>((a.x*97+a.y*59)%193)-((b.x*97+b.y*59)%193));
      });
      for(let i=1;i<count;i++) {
        const candidates=plots[i%3].length?plots[i%3]:plots.find(list=>list.length);
        if(!candidates) throw Error("Lotes insuficientes para o cenário.");
        const cell=candidates.pop();
        const kind=i%7===0?"noblehouse":i%4===0?"townhouse":"house";
        const luxury=["rustic","prosperous","noble","royal","imperial"][i%5];
        pieces.push({...cell,kind,facing:i%2,stage:"developed",...(kind==="house"?{luxury}:{})});
      }
      if(pieces.filter(p=>canTurn(p.kind)).length!==count) throw Error("Contagem de peças inesperada.");
      const road={routes:seed.roads,anchors:roadAnchors(pieces,cities),active:false,draft:null,selected:null,point:null,invalid:false};
      const canvas=document.createElement("canvas");
      canvas.width=1440;canvas.height=850;
      document.body.replaceChildren(canvas);
      canvas.style.display="block";
      const ctx=canvas.getContext("2d",{alpha:false});
      const fixed={...project(18,15),y:540,zoom:.74};
      const phases={terrain:[],roads:[],objects:[]};
      const draw=(camera,zooming=false)=>drawValley(ctx,1440,850,camera,art,pieces,null,null,false,false,
        camera.zoom>.98?0:1,null,road,null,cities,zooming ? {
          zoomTerrain:zoomMode==="terrain" || zoomMode==="both",
          zoomObjects:zoomMode==="objects" || zoomMode==="both",
          measure:(phase,duration)=>phases[phase].push(duration),
        } : undefined);
      const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
      let quiet=0, revision=-1;
      while(quiet<3) {
        await frame();draw(fixed);
        const current=rendererStats(art).textures;
        quiet=!current.inFlight&&current.revision===revision ? quiet+1 : 0;
        revision=current.revision;
        if(performance.now()-start>30000) throw Error("Carga dos sprites não estabilizou.");
      }
      const loadMs=performance.now()-start;
      const sim=simulateVisit(newCampaign(1000),{pieces,places:cities,roads:seed.roads,council:{}});
      if(sim.simulatedHours!==8||!sim.residents["vale-verde"]) throw Error("Simulação fora da câmera falhou.");
      const path=[fixed,{...project(29,23),zoom:.41},{...project(48,19),zoom:1.26},
        {...project(19,44),zoom:.82},{...project(28,29),zoom:.47},fixed];
      const times=[],cpu=[];
      const segments=path.slice(1).map(()=>({frames:0,slow:0,groundDirect:0,groundBuilds:0,objectBuilds:0}));
      let previousStats=rendererStats(art);
      let timestamp=await frame(), first=timestamp;
      let minVisible=count, maxVisible=0;
      while(timestamp-first<4800) {
        const previous=timestamp;
        timestamp=await frame();
        const progress=Math.min(path.length-1-.00001,(timestamp-first)/4800*(path.length-1));
        const i=Math.floor(progress), t=progress-i;
        const smooth=t*t*(3-2*t);
        const a=path[i],b=path[i+1];
        const tick=performance.now();
        draw({x:a.x+(b.x-a.x)*smooth,y:a.y+(b.y-a.y)*smooth,zoom:a.zoom+(b.zoom-a.zoom)*smooth},true);
        cpu.push(performance.now()-tick);
        times.push(timestamp-previous);
        const currentStats=rendererStats(art);
        const segment=segments[i];
        segment.frames++;
        if(timestamp-previous>40) segment.slow++;
        segment.groundDirect+=currentStats.groundDirect-previousStats.groundDirect;
        segment.groundBuilds+=currentStats.groundBuilds-previousStats.groundBuilds;
        segment.objectBuilds+=currentStats.tileBuilds-previousStats.tileBuilds;
        previousStats=currentStats;
        const visible=currentStats.sprites.visible;
        minVisible=Math.min(minVisible,visible);maxVisible=Math.max(maxVisible,visible);
      }
      const percentile=(arr,q)=>[...arr].sort((a,b)=>a-b)[Math.min(arr.length-1,Math.ceil(arr.length*q)-1)];
      const stats=rendererStats(art);
      const warm=[];
      let prior=await frame();
      const warmStart=prior;
      while(prior-warmStart<1800) {
        const now=await frame(), phase=(now-warmStart)/1800*Math.PI*2;
        draw({...fixed,x:fixed.x+Math.sin(phase)*110,y:fixed.y+Math.cos(phase)*45});
        warm.push(now-prior);
        prior=now;
      }
      return {count,zoomMode,phaseP95:Object.fromEntries(Object.entries(phases).map(([name,list])=>[name,percentile(list,.95)])),
        textureDecodes:stats.textures.revision-revision,warmFps:1000*warm.length/warm.reduce((a,b)=>a+b,0),warmP95:percentile(warm,.95),loadMs,fps:1000*times.length/times.reduce((a,b)=>a+b,0),p95:percentile(times,.95),
        cpuP95:percentile(cpu,.95),long:times.filter(t=>t>33.4).length/times.length*100,
        segments,minVisible,maxVisible,textures:stats.textures.decoded,tbytes:stats.textures.bytes,
        tpeak:stats.textures.peak,ground:stats.groundBytes,walls:stats.walls,layers:stats.layers,masks:stats.masks};
    },{count,zoomMode});
    const heap=await session.send("Runtime.getHeapUsage");
    const row={...sample,fps:round(sample.fps),loadMs:Math.round(sample.loadMs),p95:round(sample.p95),cpuP95:round(sample.cpuP95),
      long:round(sample.long),warmFps:round(sample.warmFps),warmP95:round(sample.warmP95),layerMiB:mib(sample.layers),residentMiB:mib(workingSet(renderer)),jsMiB:mib(heap.usedSize),
      textureMiB:mib(sample.tbytes),texturePeakMiB:mib(sample.tpeak),groundMiB:mib(sample.ground),wallMiB:mib(sample.walls)};
    assert.ok(row.minVisible<count);
    results.push(row);
    console.log(JSON.stringify(row));
    await context.close();
  }
} finally {
  await browser.close();
}
if(output) writeFileSync(output,JSON.stringify(results,null,2)+"\n");
