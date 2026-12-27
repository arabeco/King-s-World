import assert from "node:assert/strict";
import {writeFile} from "node:fs/promises";
import {chromium} from "playwright";

const root=process.argv[2]??"http://127.0.0.1:6197";
const key="kw:vale-campanha-25d:v1:vale-ampliado";
const travelZoom=Number(process.argv.find(value=>value.startsWith("--zoom="))?.slice(7)??.54);
assert.ok(Number.isFinite(travelZoom)&&travelZoom>0);
const requestedBuildings=process.argv.find(value=>value.startsWith("--edificios="));
const perCity=requestedBuildings?Number(requestedBuildings.split("=")[1])/5:undefined;
assert.ok(perCity===undefined||Number.isInteger(perCity)&&perCity>0);
const soak=Number(process.argv.find(value=>value.startsWith("--soak="))?.slice(7)??0);
const isolate=process.argv.includes("--pintura-movimento")?"movimento":
  process.argv.includes("--limite-raster")?"pixel":
  process.argv.includes("--camadas-canvas")?"camadas":process.argv.includes("--cadencia");
const channel=process.argv.find(value=>value.startsWith("--navegador="))?.slice(12)??"chromium";
assert.ok(["chromium","msedge","chrome"].includes(channel));
const browser=await chromium.launch({channel,headless:!process.argv.includes("--visivel")});
try{
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:"reduce"});
  await page.addInitScript(()=>{
    performance.setResourceTimingBufferSize(4096);
    const decode=HTMLImageElement.prototype.decode;
    window.valeImageTimings=[];
    HTMLImageElement.prototype.decode=async function(){
      const start=performance.now();
      try{return await decode.call(this);}
      finally{if(/\/prototype\/art\/|\/comparacao-vila\/sprites\//.test(this.src))window.valeImageTimings.push({start,end:performance.now(),pixels:this.naturalWidth*this.naturalHeight});}
    };
  });
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  const ready=async()=>{
    await page.locator(".valley-opening").waitFor({state:"hidden"});
    await page.waitForFunction(()=>window.__valeRenderAudit?.frames.length>0);
  };
  const profileStages=process.argv.includes("--etapas");
  await page.goto(root+"/campanha-25d.html?vale=ampliado&perfil=1"+(profileStages?"&diagnostico=1":""));
  await ready();
  const fixture=await page.evaluate(async ({key,perCity})=>{
    const {campaignPlaces,campaignOpening,planFoundation}=await import("/prototype/foundation.ts");
    const {withValleyGeography,placementError}=await import("/prototype/valley.ts");
    const {contains,territoryArea}=await import("/prototype/cities.ts");
    const state=JSON.parse(localStorage.getItem(key));
    const seed={version:3,seed:"vale-dos-freixos"};
    return withValleyGeography(seed,()=>{
      let {pieces,roads}=campaignOpening(seed);
      const records=[[72,18,"Ponte dos Freixos"],[16,58,"Campos do Oeste"],[76,84,"Figueira"],[109,104,"Vila dos Lagos"]]
        .map(([x,y,name])=>({x,y,name,territory:"full"}));
      let places=campaignPlaces([]);
      for(const site of records){
        const built=planFoundation(site,places,pieces,roads);
        if(built.error)throw Error(built.error);
        pieces=built.pieces;roads.push(built.road);places.push(built.city);
      }
      const houses=["house","townhouse","noblehouse","house","townhouse","forge","granary","crop","garden"];
      const districts=places.map((city,i)=>{
        let placed=0;
        for(let y=city.bounds.min.y;y<=city.bounds.max.y;y++)for(let x=city.bounds.min.x;x<=city.bounds.max.x;x++){
          if(!contains(city.bounds,{x,y})||Math.hypot(x-city.wall.x,y-city.wall.y)>10.4)continue;
          const street=(x-city.center.x)%4===0||(y-city.center.y)%5===0;
          if(!street&&perCity!==undefined&&placed>=perCity)continue;
          const kind=street?"stone":houses[Math.abs(x*17+y*13+i*7)%houses.length];
          const piece={x,y,kind,facing:Math.abs(x+y)%2,luxury:["prosperous","noble","rustic","royal","noble"][i]};
          if(placementError(piece,pieces))continue;
          pieces.push(piece);
          if(!street)placed++;
        }
        return {center:city.center,placed,lots:territoryArea(city)};
      });
      localStorage.setItem(key,JSON.stringify({...state,pieces,roads,valleySeed:seed,campaign:{...state.campaign,foundations:records}}));
      return {districts,pieces:pieces.length};
    });
  },{key,perCity});
  assert.ok(fixture.districts.every(city=>city.lots===440&&(perCity===undefined?city.placed>=90:city.placed===perCity)));
  const reloadStart=performance.now();
  await page.reload();
  await ready();
  const reloadMs=Math.round(performance.now()-reloadStart);
  const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  assert.equal(saved.pieces.length,fixture.pieces);
  assert.equal(saved.roads.length,4);
  await page.getByRole("button",{name:"Contemplar",exact:true}).click();
  const itinerary=fixture.districts.map(city=>city.center);
  if(soak>0||isolate){
    const {runDenseSoak}=await import("./lib/vale-dense-soak.mjs");
    const labels={movimento:"denso-pintura-movimento",pixel:"denso-limite-raster",camadas:"denso-canvas-camadas"};
    const label=labels[isolate]??(isolate?"denso-cadencia":"denso-sessao");
    const out=process.argv.find(arg=>arg.startsWith("--relatorio="))?.slice("--relatorio=".length)??
      "reports/kw-25d-candidata/"+label+(channel==="chromium"?"":"-"+channel)+".json";
    await runDenseSoak({browser,page,itinerary,root,key,fixture,seconds:soak,out,isolate});
    assert.deepEqual(errors,[]);
  }else if(process.argv.includes("--comparar-preparo")){
    const runs=[];
    let target;
    for(const warm of [true,false,false,true]){
      await page.goto(root+"/campanha-25d.html?vale=ampliado&diagnostico=1"+(warm?"":"&preparo=desligado"));
      await ready();
      await page.getByRole("button",{name:"Contemplar",exact:true}).click();
      const start=itinerary[3];
      await page.evaluate(async start=>{
        const {project}=await import("/prototype/valley.ts");
        window.__valeRenderAudit.camera({...project(start.x,start.y),zoom:.9});
      },start);
      await page.waitForTimeout(950);
      const before=await page.evaluate(()=>window.__valeRenderAudit.stats().regions);
      if(warm){
        assert.ok(before.preparedRegion,"A pausa precisa preparar uma região elegível.");
        target??=before.preparedRegion;
        assert.deepEqual(before.preparedRegion,target);
      }else assert.equal(before.prepared,0);
      const result=await page.evaluate(async ({start,target})=>{
        const {project}=await import("/prototype/valley.ts");
        const {valleyRegionSize:size}=await import("/prototype/valleyGeography.ts");
        const audit=window.__valeRenderAudit;
        const end={x:target.x*size+size*.5,y:target.y*size+size*.5};
        const frames=[],intervals=[];
        let firstHit=null;
        const hits=audit.stats().regions.preparedHits;
        for(let index=1;index<=24;index++){
          const t=index/24,at=audit.frames.length,begin=performance.now();
          audit.camera({...project(start.x+(end.x-start.x)*t,start.y+(end.y-start.y)*t),zoom:.9});
          await new Promise(requestAnimationFrame);
          intervals.push(performance.now()-begin);
          frames.push(...audit.frames.slice(at));
          if(firstHit===null&&audit.stats().regions.preparedHits>hits)firstHit=index;
        }
        return {frames,intervals,firstHit,end};
      },{start,target});
      assert.ok(result.frames.length>=20);
      if(warm)assert.ok(result.firstHit,"A travessia precisa consumir a região preparada.");
      runs.push({warm,before,...result});
    }
    const p95=values=>+values.toSorted((a,b)=>a-b)[Math.ceil(values.length*.95)-1].toFixed(2);
    const compare=warm=>{
      const selected=runs.filter(run=>run.warm===warm);
      const frames=selected.flatMap(run=>run.frames);
      return {frames:frames.length,drawP95:p95(frames.map(frame=>frame.duration)),
        sceneP95:p95(frames.map(frame=>frame.layers.scene)),intervalP95:p95(selected.flatMap(run=>run.intervals)),
        byRun:selected.map(run=>({drawP95:p95(run.frames.map(frame=>frame.duration)),firstHit:run.firstHit}))};
    };
    const summary={enabled:compare(true),disabled:compare(false)};
    assert.deepEqual(errors,[]);
    await writeFile("reports/kw-25d-preparo-regional-ab.json",JSON.stringify({fixture,target,summary,runs},null,2));
    console.log(JSON.stringify(summary));
  }else{
  const compareBounds=process.argv.includes("--comparar-recorte");
  const compareCourts=process.argv.includes("--comparar-patios");
  const compareVerges=process.argv.includes("--comparar-cache-bordas");
  const compareGround=compareCourts||compareVerges;
  if(compareBounds||compareGround||process.argv.includes("--comparar")){
    const module=/\/prototype\/campaignPainted\.ts(?:\?.*)?$/;
    if(!compareBounds&&!compareGround)await page.route(module,async route=>{
      const response=await route.fetch();
      const body=await response.text();
      const off=body.replace(/if \(seed\?\.version === 3\) items\.push\(\.\.\.cityFringes\([^;]+;/,"");
      assert.notEqual(off,body);
      await route.fulfill({response,body:off});
    });
    let off=false;
    const base=compareVerges?"cache-bordas":compareCourts?"patios-antecipados":compareBounds?"sem-recorte":"sem-bordas";
    const shots=[];
    page.on("console",message=>{
      if(message.text().startsWith("[travessia]"))console.error(message.text());
    });
    for(const variant of ["atual",base,base,"atual"]){
      if(compareBounds||compareGround){
        const url=new URL(page.url());
        const parameter=compareVerges?"bordas":compareCourts?"patios":"mascaras";
        if(compareGround)url.searchParams.set("diagnostico","1");
        if(variant===base)url.searchParams.set(parameter,compareVerges?"cache":compareCourts?"antecipados":"antecipadas");
        else url.searchParams.delete(parameter);
        await page.goto(url.href);
        await ready();
        await page.getByRole("button",{name:"Contemplar",exact:true}).click();
      }else if(variant==="atual"&&!off){
        // Use the first loaded scene before activating the route override.
        if(shots.length)throw new Error("Ordem de execução inesperada");
      }else{
        if(variant==="atual")await page.unroute(module);
        off=true;
        await page.reload();
        await ready();
        await page.getByRole("button",{name:"Contemplar",exact:true}).click();
      }
      const run=await page.evaluate(async ({itinerary,shortRun})=>{
        const {project}=await import("/prototype/valley.ts");
        const audit=window.__valeRenderAudit;
        const opening=audit.frames[0].at;
        const firstDraw=audit.frames[0].duration;
        const firstCourtCache=audit.frames[0].layers?.courtCache;
        const idle=()=>new Promise(done=>setTimeout(done,350));
        const move=async ()=>{
          const decodedBefore=window.valeImageTimings.length,loadStart=audit.regionalSprites.length;
          const times=[],intervals=[],layers=[];
          for(let i=1;i<itinerary.length;i++){
            const a=itinerary[i-1],b=itinerary[i];
            for(let j=0;j<12;j++){
              const t=j/11, start=audit.frames.length, begin=performance.now();
              audit.camera({...project(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t),zoom:.54});
              await new Promise(requestAnimationFrame);
              if(audit.frames.length>start){
                const frame=audit.frames.at(-1);
                times.push(frame.duration);
                if(frame.layers)layers.push(frame.layers);
              }
              intervals.push(performance.now()-begin);
            }
          }
          const decoded=window.valeImageTimings.slice(decodedBefore);
          const stages=audit.regionalSprites.slice(loadStart);
          return {times,intervals,layers,decodes:decoded.length,pixels:decoded.reduce((sum,sprite)=>sum+sprite.pixels,0),
            preparation:+stages.reduce((sum,sprite)=>sum+sprite.readbackMs+sprite.maskMs,0).toFixed(2)};
        };
        await idle();
        console.info("[travessia] início da primeira passagem");
        const first=await move();
        console.info("[travessia] primeira passagem concluída");
        await idle();
        const repeats=[];
        for(let i=0;i<(shortRun?1:3);i++){repeats.push(await move());await idle();}
        console.info("[travessia] repetições concluídas");
        return {first,repeats,opening,firstDraw,firstCourtCache};
      },{itinerary,shortRun:compareBounds||compareGround});
      assert.ok(run.first.times.length>=40);
      assert.ok(run.repeats.every(pass=>pass.times.length>=40));
      shots.push({variant,...run});
    }
    const percentile=data=>+data.toSorted((a,b)=>a-b).at(Math.ceil(data.length*.95)-1).toFixed(2);
    const summary=Object.fromEntries(["atual",base].map(variant=>{
      const selected=shots.filter(shot=>shot.variant===variant),repeats=selected.flatMap(shot=>shot.repeats);
      if(compareGround){
        const layers=["terrainBase","water","verges","courtCache","courtPaint","territorialRoads","pavement","ground","objects"];
        const profile=passes=>Object.fromEntries(layers.map(layer=>[layer,percentile(passes.flatMap(pass=>
          pass.layers.map(frame=>frame[layer]).filter(value=>typeof value==="number")))]));
        return [variant,{opening:selected.map(shot=>({firstFrameAt:shot.opening,draw:shot.firstDraw,courts:shot.firstCourtCache})),
          coldP95:percentile(selected.flatMap(shot=>shot.first.times)),coldLayers:profile(selected.map(shot=>shot.first)),
          warmP95:percentile(repeats.flatMap(pass=>pass.times)),warmLayers:profile(repeats),
          coldIntervalsP95:percentile(selected.flatMap(shot=>shot.first.intervals)),
          warmIntervalsP95:percentile(repeats.flatMap(pass=>pass.intervals)),warmFrames:repeats.flatMap(pass=>pass.times).length}];
      }
      return [variant,{cold:selected.map(shot=>({p95:percentile(shot.first.times),decodes:shot.first.decodes,pixels:shot.first.pixels,preparationMs:shot.first.preparation})),
        warmP95:percentile(repeats.flatMap(pass=>pass.times)),warmIntervalsP95:percentile(repeats.flatMap(pass=>pass.intervals)),
        warmFrames:repeats.reduce((sum,pass)=>sum+pass.times.length,0)}];
    }));
    if(compareBounds){
      assert.ok(summary.atual.cold.every(pass=>pass.decodes===24&&pass.preparationMs===0));
      assert.ok(summary[base].cold.every(pass=>pass.decodes===24&&pass.preparationMs>0));
    }
    assert.deepEqual(errors,[]);
    await writeFile(compareVerges?"reports/kw-25d-cache-bordas-ab.json":compareCourts?"reports/kw-25d-patios-ab.json":compareBounds?"reports/kw-25d-recorte-ab.json":"reports/kw-25d-denso-ab.json",JSON.stringify({fixture,summary,shots},null,2));
    console.log(JSON.stringify({summary}));
  }else{

  const result=await page.evaluate(async ({itinerary,travelZoom})=>{
    const audit=window.__valeRenderAudit,{project}=await import("/prototype/valley.ts");
    const pass=async()=>{
      const first=audit.frames.length;
      const start=performance.now();
      const callbacks=[];
      for(let i=1;i<itinerary.length;i++){
        const start=itinerary[i-1],end=itinerary[i];
        for(let j=0;j<12;j++){
          const t=j/11;
          audit.camera({...project(start.x+(end.x-start.x)*t,start.y+(end.y-start.y)*t),zoom:travelZoom});
          callbacks.push(await new Promise(requestAnimationFrame));
        }
      }
      const measured=audit.frames.slice(first);
      const frames=measured.map(frame=>frame.duration);
      const spriteStages=audit.regionalSprites.filter(sprite=>sprite.started>=start);
      const total=key=>+spriteStages.reduce((sum,row)=>sum+row[key],0).toFixed(2);
      const p95=values=>values.length?+values.toSorted((a,b)=>a-b)[Math.ceil(values.length*.95)-1].toFixed(2):null;
      const requests=spriteStages.flatMap(sprite=>{
        const entry=performance.getEntriesByName(new URL(sprite.url,location.href).href,"resource").findLast(resource=>
          resource.startTime>=sprite.started-2&&resource.responseEnd<=sprite.ready+1);
        return entry?[{entry,afterResponse:Math.max(0,sprite.started+sprite.decodeMs-entry.responseEnd)}]:[];
      });
      const resources=requests.map(request=>request.entry);
      const layerP95=Object.fromEntries(["scene","request","ground","terrainBase","water","verges","courtCache","courtPaint","roads","pavement","objects"].map(layer=>
        [layer,p95(measured.map(frame=>frame.layers?.[layer]).filter(value=>typeof value==="number"))]));
      return {count:frames.length,p95:p95(frames),callbackGapP95:p95(callbacks.slice(1).map((at,index)=>at-callbacks[index])),
        layerP95,resources:{matched:resources.length,withTransfer:resources.filter(entry=>entry.transferSize>0).length,
          resourceP95:p95(resources.map(entry=>entry.duration)),afterResponseP95:p95(requests.map(request=>request.afterResponse)),
          transferredBytes:resources.reduce((sum,entry)=>sum+entry.transferSize,0)},
        spriteDecodes:window.valeImageTimings.filter(row=>row.start>=start).length,
        spritesReady:spriteStages.length,decodeMs:total("decodeMs"),readbackMs:total("readbackMs"),
        maskMs:total("maskMs"),decodedPixels:total("pixels")};
    };
    const first=await pass(),repeat=await pass();
    const {regions,spriteMasks}=audit.stats();
    return {first,repeat,regions,spriteMasks};
  },{itinerary,travelZoom});
  assert.ok(result.first.count>=40&&result.repeat.count>=40&&result.regions.detail<=24);
  assert.ok(result.spriteMasks.count>0&&result.spriteMasks.hitMaskBytes<=
    Math.ceil(result.spriteMasks.previousMaskBytes/8)+result.spriteMasks.count);
  await page.waitForFunction(()=>performance.now()-window.__valeRenderAudit.frames.at(-1)?.at>500);
  const frameCount=await page.evaluate(()=>window.__valeRenderAudit.frames.length);
  await page.waitForTimeout(600);
  assert.equal(await page.evaluate(()=>window.__valeRenderAudit.frames.length),frameCount);
  const settledRegions=await page.evaluate(()=>window.__valeRenderAudit.stats().regions);
  const suffix=travelZoom===.54?"":"-zoom-"+travelZoom;
  const report=profileStages?(process.argv[4]??"reports/kw-25d-entrada-regional-etapas.json"):undefined;
  const imagePrefix=report?.replace(/\.json$/,"");
  await page.screenshot({path:imagePrefix?imagePrefix+"-cidade.png":"reports/kw-25d-cidade-densa-lagos"+suffix+".png"});
  await page.keyboard.press("Escape");
  await page.getByRole("button",{name:"Visão geral do Vale",exact:true}).click();
  await page.waitForFunction(()=>performance.now()-window.__valeRenderAudit.frames.at(-1)?.at>500);
  await page.screenshot({path:imagePrefix?imagePrefix+"-vale.png":"reports/kw-25d-vale-denso"+suffix+".png"});
  assert.deepEqual(errors,[]);
  const measurement={fixture,travelZoom,reloadMs,...result,settledRegions,restFrames:0};
  if(report)await writeFile(report,JSON.stringify(measurement,null,2));
  console.log(JSON.stringify(measurement));
  }
  }
}finally{
  await browser.close();
}
