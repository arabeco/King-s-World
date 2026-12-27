import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";

const origin=process.argv[2]??"http://127.0.0.1:6202";
const stage=process.argv[3]??"final";
const originalGround=process.argv.includes("--solo-original");
const campaignUrl=origin+"/campanha-25d.html?diagnostico=1"+(originalGround?"&soleira=original":"")+
  (process.argv.includes("--sem-talhoes")?"&talhoes=originais":"")+
  (process.argv.includes("--sem-frentes")?"&frentes=originais":"")+
  (process.argv.includes("--sem-bairros")?"&bairros=originais":"")+
  (process.argv.includes("--sem-chegadas")?"&chegadas=originais":"");
const folder="reports/kw-25d-candidata";
await mkdir(folder,{recursive:true});
const layout=JSON.parse(await readFile("reports/kw-25d-consolidacao-final/reinado-imperial.json","utf8"));
const browser=await chromium.launch({channel:"chromium"});
async function setView(page,view){
  const before=await page.evaluate(view=>{
    const audit=window.__valeRenderAudit;
    const last=audit.frames.at(-1)?.at??0;
    audit.camera(view);
    return last;
  },view);
  await page.waitForFunction(before=>{
    const last=window.__valeRenderAudit?.frames.at(-1)?.at;
    return last>before&&performance.now()-last>500;
  },before);
}
try{
  const results=[];
  for(const scenario of ["nobre","reinado"]){
    const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:"reduce"});
    const key="kw:vale-campanha-25d:v1:"+(scenario==="reinado"?"novo":"nobre");
    if(scenario==="reinado"){
      await page.clock.setFixedTime(new Date(layout.campaign.settledAt));
      await page.addInitScript(({key,layout})=>localStorage.setItem(key,JSON.stringify(layout)),{key,layout});
    }
    await page.goto(campaignUrl+(scenario==="nobre"?"&playtest=nobre":""));
    const ready=()=>page.waitForFunction(()=>window.__valeRenderAudit?.frames.length&&!document.querySelector(".valley-opening"));
    await ready();
    const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
    const scene=await page.evaluate(async ({saved,extraCities,cityZoom,arrivals})=>{
      const {campaignPlaces}=await import("/prototype/foundation.ts");
      const {project,footprint,isBridgeKind,withValleyGeography}=await import("/prototype/valley.ts");
      const {roadAnchors,roadError}=await import("/prototype/territorialRoads.ts");
      return withValleyGeography(saved.valleySeed,()=>{
        const cities=campaignPlaces(saved.campaign.foundations);
        const anchors=roadAnchors(saved.pieces,cities);
        const bridge=saved.pieces.findLast(piece=>isBridgeKind(piece.kind));
        const size=footprint(bridge);
        return {locations:[{label:"fundacao",...project(cities[1].center.x,cities[1].center.y),zoom:cityZoom},
          {label:"bairro",...project(cities[2].center.x,cities[2].center.y),zoom:cityZoom},
          ...(extraCities?cities.slice(3).map((city,i)=>({label:"cidade-"+(i+3),...project(city.center.x,city.center.y),zoom:cityZoom})):[]),
          ...(arrivals?saved.roads.slice(0,2).flatMap((road,i)=>{
            const gate=[road.points[0],road.points.at(-1)].find(point=>point?.gate&&point.gate!=="capital");
            return gate?[{label:"chegada-"+i,...project(gate.x,gate.y),zoom:.71}]:[];
          }):[]),
          {label:"ponte",...project(bridge.x+size.x/2,bridge.y+size.y/2),zoom:1.12}],
          routesValid:saved.roads.every(road=>!roadError(road,saved.pieces,anchors,cities))};
      });
    },{saved,extraCities:process.argv.includes("--cidades-extras"),cityZoom:process.argv.includes("--zoom-cidade")?.52:.89,
      arrivals:process.argv.includes("--chegadas")});
    assert.ok(scene.routesValid);
    await page.getByRole("button",{name:"Contemplar",exact:true}).click();
    for(const {label,...view} of scene.locations){
      await setView(page,view);
      await page.screenshot({path:join(folder,stage+"-"+scenario+"-"+label+".png")});
    }
    const after=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
    assert.deepEqual(after.pieces,saved.pieces);
    assert.deepEqual(after.roads,saved.roads);
    // Remove works in this disposable browser only, leaving terrain from the same seed.
    await page.evaluate(({key,saved})=>localStorage.setItem(key,JSON.stringify({...saved,
      pieces:saved.pieces.filter(piece=>piece.natural),roads:[],urbanStreets:[]})),{key,saved});
    if(scenario==="reinado"){
      await page.goto("about:blank");
      await page.close();
      const bare=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:"reduce"});
      const sample={...saved,pieces:saved.pieces.filter(piece=>piece.natural),roads:[],urbanStreets:[]};
      await bare.clock.setFixedTime(new Date(sample.campaign.settledAt));
      await bare.addInitScript(({key,sample})=>localStorage.setItem(key,JSON.stringify(sample)),{key,sample});
      await bare.goto(campaignUrl);
      await bare.waitForFunction(()=>window.__valeRenderAudit?.frames.length&&!document.querySelector(".valley-opening"));
      await bare.getByRole("button",{name:"Contemplar",exact:true}).click();
      await setView(bare,scene.locations[0]);
      await bare.screenshot({path:join(folder,stage+"-"+scenario+"-terreno.png")});
      await bare.close();
    }else{
      await page.reload();
      await ready();
      await page.getByRole("button",{name:"Contemplar",exact:true}).click();
      await setView(page,scene.locations[0]);
      await page.screenshot({path:join(folder,stage+"-"+scenario+"-terreno.png")});
      await page.close();
    }
    results.push({scenario,seed:saved.valleySeed,pieces:saved.pieces.length,routes:saved.roads.length});
  }
  await writeFile(join(folder,"paisagem-"+stage+".json"),JSON.stringify(results,null,2));
  console.log(JSON.stringify(results));
}finally{await browser.close();}

