import assert from "node:assert/strict";
import {writeFile} from "node:fs/promises";
import {chromium} from "playwright";

const origin = process.argv[2] ?? "http://127.0.0.1:5187";
const output = process.argv[3];
const browser = await chromium.launch({channel:"chromium"});
try {
  const page = await browser.newPage({viewport:{width:1440,height:850},deviceScaleFactor:1});
  await page.route("**/prototype/Imperio.tsx",route=>route.abort());
  await page.goto(origin+"/imperio.html?mostra=vale-vivo");
  const result = await page.evaluate(async () => {
    const [{valleyAmbient},{loadArt,viewArt,drawValley,spriteObscures,ambientScenery},
      {territoryStudyLayout},{cities},{project},{roadAnchors}] = await Promise.all(
      ["ambient","landscape","showcase","cities","valley","territorialRoads"].map(name=>import("/prototype/"+name+".ts")));
    const {pieces,roads} = territoryStudyLayout(true);
    const anchors = roadAnchors(pieces,cities);
    const art = viewArt(await loadArt(),true);
    const width=1440,height=850;
    const camera = {...project(12,16),zoom:.78};
    const map = document.createElement("canvas");
    map.width=width; map.height=height;
    const graphics=map.getContext("2d",{alpha:false});
    const overlay = document.createElement("canvas");
    overlay.style.cssText="position:absolute;inset:0;width:1440px;height:850px;pointer-events:none";
    document.body.replaceChildren(map,overlay);
    const road={routes:roads,anchors,active:false,draft:null,selected:null,point:null,invalid:false};
    const draw=()=>drawValley(graphics,width,height,camera,art,pieces,null,null,false,false,1,null,road,null,cities);
    for(let i=0;i<10;i++){
      draw();
      await new Promise(resolve=>setTimeout(resolve,85));
    }
    const scene=ambientScenery(pieces,art);
    const audit=[];
    const p95=list=>[...list].sort((a,b)=>a-b)[Math.max(0,Math.ceil(list.length*.95)-1)]??0;
    for(const layers of [[],["water"],["walkers"],["carts"],["wind"],["smoke"],["water","walkers","carts","wind","smoke"]]) {
      const samples=[];
      const stop=layers.length?valleyAmbient(overlay,pieces,roads,anchors,cities,()=>camera,()=>false,
        point=>spriteObscures(point,pieces,art),scene,{layers,sample:(ms,quality)=>samples.push({ms,quality})}):undefined;
      await new Promise(resolve=>setTimeout(resolve,300));
      samples.length=0;
      const frameTimes=[];
      let now=await new Promise(requestAnimationFrame), end=now+1450;
      while(now<end) {
        const last=now;
        now=await new Promise(requestAnimationFrame);
        frameTimes.push(now-last);
      }
      const backing=[overlay.width,overlay.height];
      stop?.();
      audit.push({layers,backing,ambientFrames:samples.length,p95AmbientMs:p95(samples.map(s=>s.ms)),
        qualities:[...new Set(samples.map(s=>s.quality))],p95DisplayMs:p95(frameTimes)});
    }
    return {audit,emitters:{flags:scene.flags.length,groves:scene.groves.length,chimneys:scene.chimneys.length}};
  });
  assert.ok(result.audit.slice(1).every(test=>test.ambientFrames>0));
  assert.ok(result.emitters.flags>0&&result.emitters.groves>0);
  console.log(JSON.stringify(result));
  if(output) await writeFile(output,JSON.stringify(result,null,2)+"\n");
} finally {
  await browser.close();
}

