import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";

const origin=process.argv[2]??"http://127.0.0.1:6202";
const stage=process.argv[3]??"atual";
const originalRaster=process.argv.includes("--raster-original");
const previousRaster=process.argv.includes("--raster-anterior");
const fullMotion=process.argv.includes("--pintura-completa");
const withoutComposition=process.argv.includes("--sem-composicao");
const output="reports/kw-25d-candidata";
await mkdir(output,{recursive:true});
const saved=JSON.parse(await readFile("reports/kw-25d-consolidacao-final/reinado-imperial.json","utf8"));
const browser=await chromium.launch({channel:"chromium",headless:!process.argv.includes("--visivel")});
try {
  const results=[];
  for(const width of [844,1440]){
    const height=width===844?390:900;
    const page=await browser.newPage({viewport:{width,height},reducedMotion:"reduce"});
    const errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    await page.clock.setFixedTime(new Date(saved.campaign.settledAt));
    await page.addInitScript(value=>localStorage.setItem("kw:vale-campanha-25d:v1:novo",JSON.stringify(value)),saved);
    const started=performance.now();
    const raster=originalRaster?"&raster=original":previousRaster?"&raster=anterior":"";
    await page.goto(origin+"/campanha-25d.html?diagnostico=1"+raster+(fullMotion?"&pintura=completa":""));
    await page.waitForFunction(()=>window.__valeRenderAudit?.frames.length>0&&!document.querySelector(".valley-opening"));
    const openingMs=Math.round(performance.now()-started);
    await page.getByRole("button",{name:"Contemplar",exact:true}).click();
    const attributes=await page.evaluate(withoutComposition=>{
      const canvas=document.querySelector("canvas[data-map25d]");
      if(withoutComposition)canvas.style.opacity="0";
      window.longFrames=[];
      if(PerformanceObserver.supportedEntryTypes.includes("long-animation-frame")){
        const observer=new PerformanceObserver(list=>{
          for(const frame of list.getEntries())window.longFrames.push({at:frame.startTime,duration:frame.duration,
            blocking:frame.blockingDuration,render:frame.renderStart?frame.startTime+frame.duration-frame.renderStart:0,
            scripts:frame.scripts.reduce((sum,script)=>sum+script.duration,0)});
        });
        observer.observe({type:"long-animation-frame"});
      }
      return canvas.getContext("2d").getContextAttributes();
    },withoutComposition);
    const baseline=await page.evaluate(async()=>{
      const times=[];
      for(let i=0;i<36;i++)times.push(await new Promise(requestAnimationFrame));
      return times.slice(1).map((at,i)=>at-times[i]);
    });
    const samples=[];
    for(const zoom of [.32,.54,.83]){
      await page.evaluate(async zoom=>{
        const {project}=await import("/prototype/valley.ts");
        window.__valeRenderAudit.camera({...project(42,45),zoom});
      },zoom);
      await page.waitForTimeout(650);
      await page.evaluate(()=>{
        window.gestureProbe={start:performance.now(),input:[],first:window.__valeRenderAudit.frames.length};
        const append=e=>window.gestureProbe.input.push({time:performance.now(),delay:Math.max(0,performance.now()-e.timeStamp)});
        const canvas=document.querySelector("canvas[data-map25d]");
        canvas.addEventListener("pointermove",append);
        window.gestureProbe.dispose=()=>canvas.removeEventListener("pointermove",append);
      });
      for(let i=0;i<4;i++){
        const start=i%2===0?.76:.23,end=1-start;
        await page.mouse.move(width*start,height*.62);
        await page.mouse.down();
        await page.mouse.move(width*end,height*.39,{steps:24});
        await page.mouse.up();
      }
      const sample=await page.evaluate(()=>{
        const probe=window.gestureProbe;
        probe.dispose();
        const frames=window.__valeRenderAudit.frames.slice(probe.first);
        return {frames,input:probe.input,regions:window.__valeRenderAudit.stats()?.regions};
      });
      const last=sample.input.at(-1)?.time??0;
      const active=sample.frames.filter(frame=>frame.at<=last+24);
      const deltas=active.slice(1).map((frame,i)=>frame.at-active[i].at);
      const rasterMotion=active.filter(frame=>frame.width<width).length;
      assert.ok(active.length>=24&&sample.input.length>=72);
      await page.waitForTimeout(700);
      const settledCanvas=await page.locator("canvas[data-map25d]").evaluate(canvas=>[canvas.width,canvas.height]);
      assert.deepEqual(settledCanvas,[width,height]);
      const longFrames=await page.evaluate(()=>window.longFrames.filter(frame=>frame.at>=window.gestureProbe.start));
      const rest=await page.evaluate(async()=>{
        const before=window.__valeRenderAudit.frames.length;
        await new Promise(resolve=>setTimeout(resolve,450));
        return window.__valeRenderAudit.frames.length-before;
      });
      assert.equal(rest,0);
      const metric=values=>Number(values.toSorted((a,b)=>a-b)[Math.ceil(values.length*.95)-1]?.toFixed(1));
      samples.push({zoom,frames:active.length,input:sample.input.length,p95Interval:metric(deltas),longFrames, 
        p95Draw:metric(active.map(frame=>frame.duration)),p95InputDelay:metric(sample.input.map(row=>row.delay)),
        canvas:[active.at(-1).width,active.at(-1).height],rasterMotion,settledCanvas,rest,regions:sample.regions});
      if(zoom===.54)await page.screenshot({path:join(output,stage+"-"+width+".png")});
    }
    assert.deepEqual(errors,[]);
    results.push({width,height,openingMs,attributes,withoutComposition,baselineP95:Number(baseline.toSorted((a,b)=>a-b)[Math.ceil(baseline.length*.95)-1].toFixed(1)),samples});
    await page.close();
  }
  await writeFile(join(output,"gestos-"+stage+".json"),JSON.stringify({browser:browser.version(),results},null,2));
  console.log(JSON.stringify(results.map(result=>({...result,samples:result.samples.map(({longFrames,...sample})=>({...sample,longFrames:longFrames.length}))}))));
}finally{
  await browser.close();
}

