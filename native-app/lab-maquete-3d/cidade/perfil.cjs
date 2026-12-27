const { chromium } = require('playwright');
const { writeFile } = require('node:fs/promises');

(async () => {
 const browser = await chromium.launch({channel:'chromium',args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
 const errors=[];
 const stats={};
 const baseUrl=process.env.REMANSO_CITY_URL || 'http://127.0.0.1:5194/';
 const reportPrefix=process.env.REMANSO_CITY_REPORT || 'remanso-cidade';
 const reportPath='reports/'+reportPrefix+'-perfil.json';
 try{
  const p = await browser.newPage({viewport:{width:1280,height:800}});
  p.on('pageerror', error=>errors.push(error.message));
  p.on('console', message=>{if(message.type()==='error') errors.push(message.text());});
  p.on('response', r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
  const ready = async()=>p.waitForFunction(()=>Boolean(window.remansoCityMetrics)&&JSON.parse(window.remansoCityMetrics).pending===0, null, {timeout:60000});
  const snapshot = async()=>p.evaluate(()=>JSON.parse(window.remansoCityMetrics));
  const click = async(x,y,zoom)=>{ await p.mouse.click(x,y); await p.waitForFunction((z)=>JSON.parse(window.remansoCityMetrics).zoom===z, zoom); await ready(); };
  const shot = async name=>p.screenshot({path:'reports/'+reportPrefix+'-'+name+'.png'});

  await p.addInitScript(()=>{
   window.cityOpeningGaps=[];
   let last=0;
   function track(now){
    if(last && now-last>55) window.cityOpeningGaps.push({from:Math.round(last),to:Math.round(now)});
    last=now;
    if(performance.getEntriesByName('remanso_complete').length===0)requestAnimationFrame(track);
   }
   requestAnimationFrame(track);
  });
  const start=Date.now();
  await p.goto(new URL('medir.html',baseUrl).href,{waitUntil:'networkidle'});
  await p.waitForFunction(()=>performance.getEntriesByName('remanso_visible').length>0, null, {timeout:60000});
  stats.firstPlayable=await snapshot();
  await p.waitForFunction(()=>performance.getEntriesByName('remanso_complete').length>0, null, {timeout:60000});
  await ready();
  stats.coldReadyMs=Date.now()-start;
  stats.startup=await p.evaluate(()=>Object.fromEntries(performance.getEntriesByType('mark')
    .filter(entry=>entry.name.startsWith('remanso_')).map(entry=>[entry.name,Math.round(entry.startTime)])));
  stats.openingGaps=await p.evaluate(()=>window.cityOpeningGaps.slice().sort((a,b)=>(b.to-b.from)-(a.to-a.from)).slice(0,6));
  stats.resources=await p.evaluate(()=>performance.getEntriesByType('resource')
    .filter(entry=>/index\.(wasm|pck)$/.test(entry.name))
    .map(entry=>({file:entry.name.split('/').pop(), startMs:Math.round(entry.startTime), endMs:Math.round(entry.responseEnd), bytes:entry.encodedBodySize})));
  stats.neighborhood=await snapshot();
  await click(1050,41,46);
  await p.waitForTimeout(1000);
  stats.overview=await snapshot();
  stats.adapter=await p.evaluate(()=>{
   const gl=document.createElement('canvas').getContext('webgl2');
   const ext=gl?.getExtension('WEBGL_debug_renderer_info');
   return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : null;
  });
  await click(1120,41,17);
  stats.plaza=await snapshot();
  await click(1208,41,9.4);
  stats.close=await snapshot();

  await click(1050,41,46);
  await p.mouse.click(504,748);
  const drag=async(dx)=>{
   await p.mouse.move(643,439);
   await p.mouse.down();
   for(let i=1;i<=46;i++){
    await p.mouse.move(643+dx*i/46,439+Math.sin(i*0.12)*62);
    await p.waitForTimeout(16);
   }
   await p.mouse.up();
  };
  const trial=async (initialDx)=>{
   await p.evaluate(()=>{
    window.cityFrames=[];
    window.cityFrameActive=true;
    let previous=0;
    function frame(now){
     if(!window.cityFrameActive)return;
     if(previous) window.cityFrames.push(now-previous);
     previous=now;
     requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
   });
   await drag(initialDx);
   const times = await p.evaluate(()=>{ window.cityFrameActive=false; return window.cityFrames; });
   await ready();
   times.sort((a,b)=>a-b);
   const mean=times.reduce((sum,t)=>sum+t,0)/times.length;
   return {browserFrames:times.length, meanFps:Number((1000/mean).toFixed(1)), p95Ms:Number(times[Math.floor(times.length*0.95)].toFixed(1)), game:await snapshot()};
  };
  stats.panOut=await trial(-276);
  stats.panBack=await trial(276);
  stats.final=await snapshot();
  await p.goto(baseUrl,{waitUntil:'networkidle'});
  await p.waitForFunction(()=>performance.getEntriesByName('remanso_visible').length>0, null, {timeout:60000});
  await p.waitForFunction(()=>performance.getEntriesByName('remanso_complete').length>0, null, {timeout:60000});
  await shot('ponte-velha');
  await p.mouse.click(1050,41);
  await p.waitForTimeout(1600);
  await shot('vale');
  await p.mouse.click(1120,41);
  await p.waitForTimeout(900);
  await shot('largo');
  await p.mouse.click(1208,41);
  await p.waitForTimeout(900);
  await shot('fachadas');
  await p.mouse.click(1120,41);
  await p.waitForTimeout(500);
  await p.mouse.click(906,422);
  await p.keyboard.press('e');
  await p.waitForTimeout(500);
  await shot('edicao');
  stats.browserErrors=errors;
  await writeFile(reportPath,JSON.stringify(stats,null,2));
  console.log(JSON.stringify(stats));
  if(errors.length)process.exitCode=1;

 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
