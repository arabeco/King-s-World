import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { chromium } from "playwright";

const origin = process.argv[2] ?? "http://127.0.0.1:5181";
const destination = process.argv[3];
const headless = !process.argv.includes("--headed");
const opaque=!process.argv.includes("--alpha");
const vectorWalls=process.argv.includes("--vector-walls");
const liveShowcase=process.argv.includes("--vale-vivo");
const browser = await chromium.launch({channel:"chromium",headless,
  args:process.argv.includes("--software")?["--disable-gpu"]:[]});
const cdp = await browser.newBrowserCDPSession();
const {gpu} = await cdp.send("SystemInfo.getInfo");
const status = gpu.featureStatus;
const gpuInfo = {devices:gpu.devices,renderer:gpu.auxAttributes?.glRenderer,
  canvas:status["2d_canvas"],compositing:status.gpu_compositing,raster:status.rasterization,
  webgl:status.webgl,headless};
const cases = [
  ["empty",1],["terrain",1],["meadow",1],["river-uncached",1],["river",1],["river-1024",1],["nature",1],["roads",1],["walls",1],
  ["buildings",1],["buildings-without-shadows",1],["full-canvas",1],["full-direct",1],
  ["full-canvas",1.25],["full-canvas",2],["full-ui",1],["full-ui",2],
];
const filter=process.argv.find(arg=>arg.startsWith("--only="))?.slice(7).split(",");
const scenarios=filter ? cases.filter(([layer])=>filter.includes(layer)) : process.argv.includes("--quick")
  ? cases.filter(([layer,dpr])=>dpr===1&&["empty","river","full-canvas","full-ui"].includes(layer))
  : cases;
const rows=[];
console.log(JSON.stringify({gpu:gpuInfo}));

try {
  for(const [layer,dpr] of scenarios) {
    const context=await browser.newContext({viewport:{width:1440,height:850},deviceScaleFactor:dpr,reducedMotion:"reduce"});
    const page=await context.newPage();
    const errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    if(layer!=="full-ui") await page.route("**/prototype/Imperio.tsx",route=>route.abort());
    await page.goto(origin+"/imperio.html?perfil=1&"+(liveShowcase?"mostra=vale-vivo":"escala=25"));
    if(layer==="full-ui") await page.waitForFunction(()=>window.__valeRenderAudit?.frames.length>0);
    const row=await page.evaluate(async({layer,dpr,opaque,vectorWalls,liveShowcase})=>{
      const [{loadArt,drawValley,viewArt,rendererStats},{cities},{territoryStudyLayout},{project,isRoad,isBridgeKind,canTurn},{roadAnchors}]=await Promise.all(
        ["landscape","cities","showcase","valley","territorialRoads"].map(s=>import("/prototype/"+s+".ts")));
      const seed=territoryStudyLayout(liveShowcase);
      const width=1440,height=850;
      const at=project(15,16);
      const warm={x:at.x,y:425,zoom:.73};
      const raf=()=>new Promise(requestAnimationFrame);
      const full=layer.startsWith("full");
      const network=seed.pieces.filter(p=>isRoad(p.kind)||isBridgeKind(p.kind));
      const vegetation=seed.pieces.filter(p=>["tree","cypress","shrub","rock","outcrop","conifers","flowers","water-garden"].includes(p.kind));
      const buildings=seed.pieces.filter(p=>canTurn(p.kind)||["stall","garden","fountain","marble-fountain","formal-garden","bronze-statue"].includes(p.kind));
      const pieces=full?seed.pieces:layer==="nature"?vegetation:
        layer==="roads"||layer==="walls"?network:layer.startsWith("buildings")?buildings:[];
      const showWalls=full||layer==="walls";
      const routes=full||layer==="roads"||layer==="walls"?seed.roads:[];
      const road={routes,anchors:roadAnchors(pieces,cities),active:false,draft:null,selected:null,point:null,invalid:false};
      const ui=layer==="full-ui"?window.__valeRenderAudit:undefined;
      let draw,canvas,art;
      if(ui) {
        draw=camera=>ui.camera(camera);
        canvas=document.querySelector("canvas");
      } else {
        canvas=document.createElement("canvas");
        canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
        canvas.style.width=width+"px";canvas.style.height=height+"px";
        document.body.replaceChildren(canvas);
        const ctx=canvas.getContext("2d",{alpha:!opaque});
        ctx.setTransform(dpr,0,0,dpr,0,0);
        art=viewArt(await loadArt(),true);
        draw=camera=>drawValley(ctx,width,height,camera,art,pieces,null,null,false,false,showWalls?1:0,null,road,null,cities,{
          ground:layer==="empty"?"empty":layer==="terrain"?"grass":layer==="meadow"?"meadow":undefined,
          groundCache:layer!=="river-uncached",groundTileSize:layer==="river-1024"?1024:undefined,
          tiles:layer!=="full-direct"&&!layer.startsWith("buildings"),shadows:layer!=="buildings-without-shadows",vectorWalls,
        });
      }
      const begin=performance.now();
      for(let i=0;i<40;i++) {
        await raf();
        const phase=i/39*Math.PI*2;
        draw({...warm,x:warm.x+Math.sin(phase)*110,y:warm.y+Math.cos(phase)*38});
        if(i>=15&&performance.now()-begin>2100) break;
      }
      if(ui) {ui.frames.length=0;ui.commits.length=0;}
      const cached=art?rendererStats(art):null;
      const stamps=[],draws=[];
      let now=await raf();
      const start=now;
      let movements=0;
      while(now-start<1800) {
        const last=now;
        now=await raf();
        stamps.push(now-last);
        const phase=(now-start)/1800*Math.PI*2;
        const mark=performance.now();
        draw({...warm,x:warm.x+Math.sin(phase)*110,y:warm.y+Math.cos(phase)*38});
        if(!ui) draws.push(performance.now()-mark);
        movements++;
      }
      if(ui) await raf();
      const p95=list=>[...list].sort((a,b)=>a-b)[Math.max(0,Math.ceil(list.length*.95)-1)]??0;
      const stats=art?rendererStats(art):null;
      const frames=ui?.frames??[];
      const active=ui?frames.map(frame=>frame.duration):draws;
      const measured={
        layer,dpr,internal:[canvas.width,canvas.height],moves:movements,
        backing:ui?[...new Set(frames.map(f=>f.width+"×"+f.height))]:null,
        fps:1000*stamps.length/stamps.reduce((sum,n)=>sum+n,0),frameP95:p95(stamps),
        drawP95:p95(active),drawCount:active.length,reactCommits:ui?.commits.length??0,
        reactP95:p95(ui?.commits.map(commit=>commit.duration)??[]),visible:stats?.sprites.visible??null,
        builds:stats&&cached?stats.tileBuilds-cached.tileBuilds:null,
        hits:stats&&cached?stats.tileHits-cached.tileHits:null,
        groundBuilds:stats&&cached?stats.groundBuilds-cached.groundBuilds:null,
        groundHits:stats&&cached?stats.groundHits-cached.groundHits:null,
        groundDirect:stats&&cached?stats.groundDirect-cached.groundDirect:null,
      };
      if(ui) {
        ui.frames.length=0;ui.commits.length=0;
        const end=performance.now()+850;
        let count=0;
        while(performance.now()<end) {
          await raf();
          canvas.dispatchEvent(new WheelEvent("wheel",{deltaY:count++%2 ? 12 : -12,
            clientX:720,clientY:425,cancelable:true,bubbles:true}));
        }
        await raf();
        measured.wheel={events:count,frames:ui.frames.length,reactCommits:ui.commits.length};
      }
      return measured;
    },{layer,dpr,opaque,vectorWalls,liveShowcase});
    assert.deepEqual(errors,[],layer);
    if(layer!=="full-ui") assert.deepEqual(row.internal,[Math.round(1440*dpr),Math.round(850*dpr)]);
    else assert.ok(row.internal[0]>=Math.round(1440*.85) && row.internal[0]<=Math.round(1440*dpr));
    for(const key of ["fps","frameP95","drawP95","reactP95"]) row[key]=Math.round(row[key]*10)/10;
    rows.push(row);
    console.log(JSON.stringify(row));
    await context.close();
  }
} finally { await browser.close(); }
if(destination) writeFileSync(destination,JSON.stringify({gpu:gpuInfo,rows},null,2)+"\n");
