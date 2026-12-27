import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";

const origin=process.argv[2]??"http://127.0.0.1:6202";
const folder=process.argv[3]??"reports/kw-25d-consolidacao-final";
const starting=JSON.parse(await readFile(join(folder,"primeira-obra.json"),"utf8"));
const imperial=JSON.parse(await readFile(join(folder,"reinado-imperial.json"),"utf8"));
const firstHouse=starting.pieces.at(-1);
const key="kw:vale-campanha-25d:v1:vale-ampliado";
assert.equal(firstHouse.kind,"house");
const browser=await chromium.launch({channel:"chromium"});
try{
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:"reduce"});
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  await page.clock.setFixedTime(new Date(imperial.campaign.settledAt));
  await page.addInitScript(({key,imperial})=>{
    localStorage.setItem(key,JSON.stringify(imperial));
    performance.setResourceTimingBufferSize(2000);
  },{key,imperial});
  await page.goto(origin+"/reinado.html");
  const resume=page.getByRole("link",{name:/Continuar meu reinado/});
  await resume.evaluate(link=>{
    const target=new URL(link.href);
    target.searchParams.set("perfil","1");
    target.searchParams.set("diagnostico","1");
    link.href=target.href;
  });
  const start=performance.now();
  await resume.click();
  await page.waitForFunction(()=>window.__valeRenderAudit?.frames.length>0&&!document.querySelector(".valley-opening"));
  const openingMs=Math.round(performance.now()-start);
  const restored=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  assert.equal(restored.campaign.rank,"imperial");
  assert.deepEqual(restored.valleySeed,starting.valleySeed);
  assert.deepEqual(restored.campaign.foundations,imperial.campaign.foundations);
  assert.ok(restored.pieces.some(piece=>piece.kind===firstHouse.kind&&piece.x===firstHouse.x&&
    piece.y===firstHouse.y&&piece.facing===firstHouse.facing));
  assert.equal(restored.pieces.length,imperial.pieces.length);
  const cities=await page.evaluate(async saved=>{
    const {campaignPlaces}=await import("/prototype/foundation.ts");
    const {territoryArea}=await import("/prototype/cities.ts");
    const {roadAnchors,roadError}=await import("/prototype/territorialRoads.ts");
    const {withValleyGeography}=await import("/prototype/valley.ts");
    return withValleyGeography(saved.valleySeed,()=>{
      const places=campaignPlaces(saved.campaign.foundations);
      const anchors=roadAnchors(saved.pieces,places);
      if(saved.roads.some(road=>roadError(road,saved.pieces,anchors,places)))throw new Error("Ligação inválida na reabertura.");
      return places.map(city=>({name:city.name,area:territoryArea(city),center:city.center,governor:saved.council[city.id]?.governor}));
    });
  },restored);
  assert.equal(cities.length,5);
  assert.ok(cities.every(city=>city.area===440&&city.governor));
  await page.getByRole("button",{name:"Visão geral do Vale",exact:true}).click();
  await page.waitForFunction(()=>performance.now()-window.__valeRenderAudit.frames.at(-1)?.at>450);
  await page.getByRole("button",{name:"Contemplar",exact:true}).click();
  await page.screenshot({path:join(folder,"reinado-imperial-vale.png")});

  const cdp=await page.context().newCDPSession(page);
  await cdp.send("Performance.enable");
  const passes=[];
  for(let lap=0;lap<7;lap++){
    const pass=await page.evaluate(async ({cities,lap})=>{
      const {project}=await import("/prototype/valley.ts");
      const audit=window.__valeRenderAudit;
      const first=audit.frames.length;
      const zoom=[.27,.54,.83][lap%3];
      const itinerary=(lap%2?cities.toReversed():cities).map(city=>city.center);
      const intervals=[];
      for(let i=1;i<itinerary.length;i++){
        const a=itinerary[i-1],b=itinerary[i];
        for(let step=0;step<16;step++){
          const t=step/15;
          audit.camera({...project(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t),zoom});
          intervals.push(await new Promise(requestAnimationFrame));
        }
      }
      const p95=values=>values.toSorted((a,b)=>a-b)[Math.ceil(values.length*.95)-1];
      const frames=audit.frames.slice(first);
      return {zoom,frames:frames.length,drawP95:p95(frames.map(frame=>frame.duration)),
        intervalP95:p95(intervals.slice(1).map((at,i)=>at-intervals[i])),stats:audit.stats()};
    },{cities,lap});
    assert.ok(pass.frames>=48&&pass.stats.regions.detail<=24);
    const {metrics}=await cdp.send("Performance.getMetrics");
    passes.push({...pass,jsHeapUsed:metrics.find(metric=>metric.name==="JSHeapUsedSize")?.value});
  }
  await page.waitForFunction(()=>performance.now()-window.__valeRenderAudit.frames.at(-1)?.at>650);
  const frameCount=await page.evaluate(()=>window.__valeRenderAudit.frames.length);
  await page.waitForTimeout(1000);
  const restFrames=await page.evaluate(before=>window.__valeRenderAudit.frames.length-before,frameCount);
  assert.equal(restFrames,0);
  await page.keyboard.press("Escape");
  const destination=await page.evaluate(async()=>{
    const {journeys}=await import("/prototype/expeditions.ts");
    const {focus}=await import("/prototype/valley.ts");
    return focus(journeys.bridge.destination,.72);
  });
  await page.evaluate(camera=>window.__valeRenderAudit.camera(camera),destination);
  await page.getByRole("button",{name:"Ruínas da velha ponte",exact:true}).click();
  const expedition=page.getByRole("region",{name:"Expedições do Quartel"});
  await expedition.getByRole("button",{name:"Abrir Livro do Reinado",exact:true}).click();
  await page.getByRole("button",{name:"Voltar à expedição",exact:true}).click();
  await expedition.getByRole("button",{name:"Abrir Livro do Reinado",exact:true}).waitFor();
  await page.screenshot({path:join(folder,"reinado-imperial-expedicao.png")});
  assert.deepEqual(errors,[]);
  const verification={seed:restored.valleySeed,rank:restored.campaign.rank,pieces:restored.pieces.length,
    roads:restored.roads.length,firstHousePreserved:true,cities,openingMs,passes,restFrames};
  await writeFile(join(folder,"reinado-imperial-verificacao.json"),JSON.stringify(verification,null,2));
  console.log(JSON.stringify({rank:verification.rank,pieces:verification.pieces,roads:verification.roads,firstHousePreserved:true,cities:cities.length,passes:passes.length,restFrames}));
}finally{
  await browser.close();
}

