import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { writeFile } from "node:fs/promises";

const run = promisify(execFile);
const percentile=(values,p)=>values.toSorted((a,b)=>a-b)[Math.ceil(values.length*p)-1];
const ms=value=>Number(value?.toFixed(1)??0);

async function memory(cdp,browserCdp){
  await cdp.send("HeapProfiler.collectGarbage");
  const {usedSize,totalSize}=await cdp.send("Runtime.getHeapUsage");
  const {processInfo}=await browserCdp.send("SystemInfo.getProcessInfo");
  const ids=processInfo.map(({id})=>id).filter(id=>Number.isInteger(id)&&id>0);
  const {stdout}=await run("powershell.exe",["-NoProfile","-Command",
    "Get-Process -Id "+ids.join(",")+" -ErrorAction SilentlyContinue | Select-Object Id,PrivateMemorySize64,WorkingSet64 | ConvertTo-Json -Compress"]);
  const rows=[JSON.parse(stdout)].flat();
  const byType={};
  for(const {id,type} of processInfo){
    const row=rows.find(row=>row.Id===id);
    if(!row)continue;
    const total=byType[type]??={processes:0,privateBytes:0,workingSetBytes:0};
    total.processes++;
    total.privateBytes+=row.PrivateMemorySize64;
    total.workingSetBytes+=row.WorkingSet64;
  }
  return {heap:{usedSize,totalSize},byType};
}

async function trace(browserCdp,travel){
  const finished=new Promise(resolve=>browserCdp.once("Tracing.tracingComplete",resolve));
  await browserCdp.send("Tracing.start",{categories:"devtools.timeline,cc,viz,gpu,benchmark,disabled-by-default-devtools.timeline.frame,disabled-by-default-cc.debug,disabled-by-default-viz.debug",transferMode:"ReturnAsStream"});
  const sample=await travel();
  await browserCdp.send("Tracing.end");
  const {stream}=await finished;
  let data="";
  while(true){
    const response=await browserCdp.send("IO.read",{handle:stream});
    data+=response.base64Encoded?Buffer.from(response.data,"base64").toString("utf8"):response.data;
    if(response.eof)break;
  }
  await browserCdp.send("IO.close",{handle:stream});
  const events=JSON.parse(data).traceEvents;
  const names=["BeginFrame","DrawFrame","SubmitCompositorFrame","FramePresented",
    "SwapBuffers","RasterTask","ThreadControllerImpl::RunTask"];
  const observed={};
  for(const event of events){
    if(event.ph!=="E"&&/(present|swap|compositorframe|framesequence|pipeline)/i.test(event.name))
      observed[event.name]=(observed[event.name]??0)+1;
  }
  return {sample,observed,totals:Object.fromEntries(names.map(name=>{
    const matches=events.filter(event=>event.name===name&&event.ph!=="E");
    return [name,{events:matches.length,p95DurationMs:ms(percentile(matches.filter(event=>event.dur)
      .map(event=>event.dur/1000),.95))}];
  }))};
}

export async function runDenseSoak({browser,page,itinerary,root,key,fixture,seconds,out,isolate=false}){
  const tab=await page.context().newCDPSession(page);
  const session=await browser.newBrowserCDPSession();
  const saved=await page.evaluate(key=>localStorage.getItem(key),key);
  async function travel(duration){
    const result=await page.evaluate(async ({itinerary,duration})=>{
      const {project}=await import("/prototype/valley.ts");
      const audit=window.__valeRenderAudit;
      const callbacks=[];
      const start=await new Promise(requestAnimationFrame);
      await new Promise(resolve=>{
        function animate(now){
          const elapsed=Math.min(duration,now-start);
          const progress=elapsed/duration*(itinerary.length-1);
          const index=Math.min(itinerary.length-2,Math.floor(progress));
          const t=progress-index;
          const from=itinerary[index],to=itinerary[index+1];
          const zoom=index%2===0?.54:.45+Math.sin(t*Math.PI)*.35;
          audit.camera({...project(from.x+(to.x-from.x)*t,from.y+(to.y-from.y)*t),zoom});
          callbacks.push(now);
          if(elapsed===duration)resolve();
          else requestAnimationFrame(animate);
        }
        requestAnimationFrame(animate);
      });
      const waiting=performance.now();
      while(performance.now()-audit.frames.at(-1)?.at<450&&performance.now()-waiting<4500){
        await new Promise(resolve=>setTimeout(resolve,120));
      }
      const settleMs=Math.round(performance.now()-waiting);
      const drawn=audit.frames.filter(frame=>frame.at>=start&&frame.at<=callbacks.at(-1));
      const gaps=callbacks.slice(1).map((at,index)=>at-callbacks[index]);
      const last=audit.frames.at(-1);
      await new Promise(resolve=>setTimeout(resolve,200));
      return {gaps,settleMs,restPaints:audit.frames.filter(frame=>frame.at>last.at).length,
        drawn:drawn.map(frame=>frame.duration),drawnGaps:drawn.slice(1).map((frame,index)=>frame.at-drawn[index].at),
        rest:audit.frames.at(-1)===last,visibility:document.visibilityState,regions:audit.stats()?.regions,
        backing:[last.width,last.height],callbacks:callbacks.length,
        layers:Object.fromEntries(["ground","verges","pavement"].map(name=>[name,
          drawn.flatMap(frame=>frame.layers?.[name]??[])]))};
    },{itinerary,duration});
    if(!isolate)assert.ok(result.rest);
    assert.ok(result.regions.detail<=24);
    assert.ok(result.drawn.length>=20);
    const {gaps,drawn,drawnGaps,layers,...rest}=result;
    const layerP95=Object.fromEntries(Object.entries(layers).map(([name,values])=>[name,ms(percentile(values,.95))]));
    return {...rest,frames:drawn.length,layerP95,p95BrowserCallback:ms(percentile(gaps,.95)),
      p95DrawnCallback:ms(percentile(drawnGaps,.95)),p95Draw:ms(percentile(drawn,.95)),callbacksOver50:gaps.filter(n=>n>50).length};
  }

  if(isolate){
    await page.addInitScript(()=>{
      const mode=new URLSearchParams(location.search).get("canvas");
      if(!mode)return;
      const original=HTMLCanvasElement.prototype.getContext;
      const proxies=new WeakMap();
      const drawing=new Set(["fill","stroke","fillRect","strokeRect","drawImage","clearRect","fillText","strokeText"]);
      HTMLCanvasElement.prototype.getContext=function(type,options){
        if(type!=="2d"||!this.hasAttribute("data-map25d"))return original.apply(this,arguments);
        const ctx=original.call(this,type,mode==="software"?{...options,willReadFrequently:true}:options);
        if(!mode.startsWith("sem-")||!ctx)return ctx;
        if(!proxies.has(ctx))proxies.set(ctx,new Proxy(ctx,{get(target,key){
          if((mode==="sem-desenho"&&drawing.has(key))||(mode==="sem-sprites"&&key==="drawImage")||
            (mode==="sem-formas"&&drawing.has(key)&&key!=="drawImage"))return ()=>{};
          const value=Reflect.get(target,key,target);
          return typeof value==="function"?value.bind(target):value;
        },set(target,key,value){return Reflect.set(target,key,value,target);}}));
        return proxies.get(ctx);
      };
    });
    const {gpu}=await session.send("SystemInfo.getInfo");
    const comparisons=[];
    console.log(JSON.stringify({features:gpu.featureStatus,devices:gpu.devices}));
    const modes=isolate==="movimento"?["completa","leve","leve","completa"]:
      isolate==="pixel"?["anterior","reduzido","reduzido","anterior"]:
      isolate==="camadas"?["padrao","sem-sprites","sem-formas","padrao"]:
      ["padrao","software","sem-desenho","software","padrao"];
    for(const mode of modes){
      const extra={movimento:mode==="completa"?"&pintura=completa":"",pixel:mode==="anterior"?"&raster=anterior":""};
      const condition=extra[isolate]??"&canvas="+mode;
      await page.goto(root+"/campanha-25d.html?vale=ampliado&diagnostico=1"+condition);
      await page.locator(".valley-opening").waitFor({state:"hidden"});
      await page.getByRole("button",{name:"Contemplar",exact:true}).click();
      await travel(2800);
      const idle=await page.evaluate(async()=>{
        const times=[];
        for(let i=0;i<45;i++)times.push(await new Promise(requestAnimationFrame));
        return times.slice(1).map((time,index)=>time-times[index]);
      });
      const result={mode,idleP95:ms(percentile(idle,.95)),...await travel(4200)};
      comparisons.push(result);
      console.log(JSON.stringify(result));
    }
    const after=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
    for(const field of ["valleySeed","pieces","roads","urbanStreets"])assert.deepEqual(after[field],JSON.parse(saved)[field]);
    const evidence={fixture,browser:browser.version(),gpu,comparisons};
    await writeFile(out,JSON.stringify(evidence,null,2));
    return;
  }

  const comparisons=[];
  for(const original of [true,false,false,true]){
    await page.goto(root+"/campanha-25d.html?vale=ampliado&diagnostico=1"+(original?"&raster=original":""));
    await page.locator(".valley-opening").waitFor({state:"hidden"});
    await page.getByRole("button",{name:"Contemplar",exact:true}).click();
    // Use a full prior pass to avoid treating cold decoding as steady rendering.
    await travel(3500);
    comparisons.push({original,...await trace(session,()=>travel(6000))});
  }
  await page.goto(root+"/campanha-25d.html?vale=ampliado&diagnostico=1");
  await page.locator(".valley-opening").waitFor({state:"hidden"});
  await page.getByRole("button",{name:"Contemplar",exact:true}).click();
  await travel(6500);
  const began=performance.now();
  const checkpoints=[{elapsed:0,...await memory(tab,session)}];
  const passes=[];
  while(performance.now()-began<seconds*1000){
    passes.push(await travel(6200));
    if(passes.length%3===0)
      checkpoints.push({elapsed:Math.round((performance.now()-began)/1000),...await memory(tab,session)});
  }
  checkpoints.push({elapsed:Math.round((performance.now()-began)/1000),...await memory(tab,session)});
  const before=JSON.parse(saved);
  const after=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  for(const field of ["valleySeed","pieces","roads","urbanStreets"])assert.deepEqual(after[field],before[field]);
  const evidence={fixture,browser:browser.version(),comparisons,checkpoints,passes};
  await writeFile(out,JSON.stringify(evidence,null,2));
  console.log(JSON.stringify({comparisons,checkpoints,passes:passes.length}));
}
