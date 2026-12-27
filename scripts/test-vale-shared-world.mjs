import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { chromium } from "playwright";

const base=process.argv[2]??"http://127.0.0.1:5188";
const images=process.argv[3]??join(tmpdir(),"king-world-vale-compartilhado");
await mkdir(images,{recursive:true});
const browser=await chromium.launch({channel:"chromium"});
try {
  const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
  const faults=[];
  page.on("pageerror",error=>faults.push(error.message));
  page.on("console",message=>{if(message.type()==="error")faults.push(message.text()+" "+message.location().url);});
  const writes=[];
  page.on("request",request=>{if(request.method()!=="GET")writes.push(request.url());});
  await page.goto(base+"/mundo-compartilhado.html");
  await page.locator("#status").getByText(/50 cidades/).waitFor();
  await page.waitForFunction(()=>{
    const canvas=document.querySelector("canvas");
    const [r,g,b]=canvas.getContext("2d").getImageData(canvas.width/2,canvas.height/2,1,1).data;
    return r+g+b>60;
  });
  await page.screenshot({path:join(images,"vale-10-soberanos.png")});
  const verify=await page.evaluate(async()=>{
    const {makeSharedValley}=await import("/prototype/sharedValleyWorld.ts");
    const {contains,reservationGap,minimumCorridor}=await import("/prototype/cities.ts");
    const {cellsOf,key}=await import("/prototype/valley.ts");
    const {world}= (await import("/prototype/sharedValleyPreview.ts")).sharedValleyDiagnostics();
    let smallest=Infinity;
    for(const landscape of [world,...Array.from({length:24},(_,i)=>makeSharedValley("mundo-"+i))]){
      const all=landscape.districts;
      if(all.length!==50||landscape.realms.length!==10)throw new Error("Capacidade incorreta");
      for(let i=0;i<all.length;i++){
        const {city,buildings,roads}=all[i];
        if(all[i].capacity!==440)throw new Error("Cidade fora do padrão de 440 lotes");
        for(const b of all.slice(i+1)){
          const gap=reservationGap(city.wall,b.city.wall);
          smallest=Math.min(smallest,gap);
          if(gap<minimumCorridor)throw new Error("Reservas se tocam");
        }
        const occupied=new Set();
        for(const cell of [...buildings,...roads].flatMap(cellsOf)){
          if(occupied.has(key(cell))||!contains(city.bounds,cell) || landscape.wet(cell.x+.5,cell.y+.5))throw new Error("Lote inválido");
          occupied.add(key(cell));
        }
      }
    }
    const again=makeSharedValley(world.seed);
    if(JSON.stringify(again.districts)!==JSON.stringify(world.districts) || again.river(200)!==world.river(200))throw new Error("Instável por semente");
    if(world.river(200)===makeSharedValley("outro-vale").river(200))throw new Error("Semente ignorada");
    return {smallest,buildings:world.districts.reduce((n,d)=>n+d.buildings.length,0),capitals:world.districts[0].capacity,town:world.districts[1].capacity};
  });
  assert.ok(verify.buildings>=5000);
  const metric=()=>page.evaluate(async()=> (await import("/prototype/sharedValleyPreview.ts")).sharedValleyDiagnostics().frame());
  assert.equal((await metric()).regions,0);
  await page.selectOption("#count","1");
  await page.locator("#status").getByText(/5 cidades/).waitFor();
  assert.equal(await page.locator("#realm option").count(),2);
  await page.screenshot({path:join(images,"vale-1-soberano.png")});
  await page.selectOption("#count","10");
  await page.selectOption("#realm","4");
  await page.waitForFunction(async()=> (await import("/prototype/sharedValleyPreview.ts")).sharedValleyDiagnostics().frame().mode==="cidade");
  assert.ok((await metric()).buildingCandidates<verify.buildings/2);
  const before=await page.locator("canvas").evaluate(canvas=>canvas.toDataURL());
  await page.mouse.move(500,380);
  await page.mouse.down();
  await page.mouse.move(610,450,{steps:12});
  await page.mouse.up();
  await page.waitForTimeout(150);
  assert.notEqual(await page.locator("canvas").evaluate(canvas=>canvas.toDataURL()),before);
  await page.selectOption("#realm","0");
  await page.waitForTimeout(1600);
  await page.screenshot({path:join(images,"vale-capital-aurora.png")});
  const results=[];
  for(const occupants of [1,5,10]){
    await page.selectOption("#count",String(occupants));
    for(const [index,zoom] of [[0,0],[0,.17],[0,.52]]){
      const row=await page.evaluate(async({index,zoom})=>
        (await import("/prototype/sharedValleyPreview.ts")).sharedValleyDiagnostics().measure(index,zoom,75),
      {index,zoom});
      results.push({occupants,zoom,...row});
    }
  }
  const crossing=await page.evaluate(async()=>
    (await import("/prototype/sharedValleyPreview.ts")).sharedValleyDiagnostics().measure(0,.52,150,1));
  assert.ok(crossing.peakCandidates>0);
  assert.deepEqual(faults,[]);
  assert.deepEqual(writes,[]);
  console.log(JSON.stringify({verify,results,crossing,images},null,2));
} finally {
  await browser.close();
}
