import assert from "node:assert/strict";
import {mkdir} from "node:fs/promises";
import { chromium } from "playwright";

const root=process.argv[2]??"http://127.0.0.1:5174";
const compareGround=process.argv.includes("--bordas");
const groundDir="reports/kw-25d-praca-travessia";
if(compareGround)await mkdir(groundDir,{recursive:true});
const browser=await chromium.launch({channel:"chromium"});
const errors=[];
async function frameRiver(page){
  await page.locator(".valley-opening").waitFor({state:"hidden"});
  await page.waitForFunction(()=>typeof window.__valeRenderAudit?.camera==="function");
  await page.getByRole("button",{name:"Contemplar",exact:true}).click();
  await page.evaluate(async ()=>{
    const {project}=await import("/prototype/valley.ts");
    const p=project(23.5,16.5);
    window.__valeRenderAudit.camera({...p,y:p.y-76,zoom:.86});
  });
  await page.waitForLoadState("networkidle");
  await page.waitForFunction(()=>performance.now()-window.__valeRenderAudit.frames.at(-1)?.at>550);
}
try {
  for(const scenario of ["imperial","nobre"]){
    const saves=[];
    const images=[];
    const costs=[];
    const key="kw:vale-campanha-25d:v1:"+scenario;
    for(const before of [true,false]){
      const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:"reduce"});
      page.on("pageerror",error=>errors.push(error.message));
      if(before)await page.route(/\/comparacao-vila\/pintura\.ts(?:\?.*)?$/,async route=>{
        const response=await route.fetch();
        const body=await response.text();
        if(compareGround){
          const edges=/if\s*\(zoom\s*>=\s*0?\.36\)\s*drawGroundEdges\([^;]+;/;
          assert.ok(edges.test(body),"Chamada das bordas ausente.");
          await route.fulfill({response,body:body.replace(edges,"")});
          return;
        }
        const signature=/function paint\([^\n]*finishedGround\s*=\s*false[^\n]*\)\s*\{/;
        assert.ok(signature.test(body),"Não foi possível localizar a assinatura do renderizador para a comparação.");
        await route.fulfill({response,body:body.replace(signature,match=>match+"\n  finishedGround = false;")});
      });
      await page.goto(root+"/campanha-25d.html?playtest="+scenario+"&perfil=1");
      await frameRiver(page);
      const canvas=page.locator("canvas[data-map25d]");
      images.push(await canvas.screenshot({path:(compareGround?groundDir+"/":"reports/kw-25d-margens-")+scenario+"-"+(before?"antes":"depois")+".png"}));
      saves.push(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key));
      const frames=await page.evaluate(()=>window.__valeRenderAudit.frames.length);
      await page.waitForTimeout(350);
      assert.equal(await page.evaluate(()=>window.__valeRenderAudit.frames.length),frames);
      costs.push(await page.evaluate(async ()=>{
        const {project}=await import("/prototype/valley.ts");
        const pivot=project(23.5,16.5);
        const audit=window.__valeRenderAudit;
        const start=audit.frames.length;
        for(let index=0;index<14;index++){
          audit.camera({x:pivot.x+(index-7)*8,y:pivot.y-76,zoom:.86});
          await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
        }
        const times=audit.frames.slice(start).map(frame=>frame.duration).sort((a,b)=>a-b);
        return {frames:times.length,median:+times[Math.floor(times.length/2)]?.toFixed(2),
          max:+times.at(-1)?.toFixed(2)};
      }));
      if(!before){
        const bridge=await page.evaluate(async ({key,scenario})=>{
          const {footprint,isBridgeKind,project,withValleyGeography}=await import("/prototype/valley.ts");
          const state=JSON.parse(localStorage.getItem(key));
          return withValleyGeography(state.valleySeed,()=>{
            const crossings=state.pieces.filter(piece=>isBridgeKind(piece.kind));
            const chosen=(scenario==="nobre"?crossings.at(-1):crossings[0]);
            if(!chosen)return;
            const size=footprint(chosen);
            const p=project(chosen.x+size.x/2,chosen.y+size.y/2);
            window.__valeRenderAudit.camera({...p,y:p.y-48,zoom:1.28});
            return {x:chosen.x,y:chosen.y};
          });
        },{key,scenario});
        if(bridge){
          await page.waitForLoadState("networkidle");
          await page.waitForFunction(()=>performance.now()-window.__valeRenderAudit.frames.at(-1)?.at>350);
          await canvas.screenshot({path:(compareGround?groundDir+"/":"reports/kw-25d-ambiente-")+scenario+"-travessia.png"});
        }
      }
      if(!before&&scenario==="imperial"){
        await page.evaluate(key=>{
          const save=JSON.parse(localStorage.getItem(key));
          localStorage.setItem(key,JSON.stringify({...save,roads:[],pieces:save.pieces.filter(piece=>piece.natural)}));
        },key);
        await page.reload();
        await frameRiver(page);
        const landscape=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
        assert.deepEqual(landscape.valleySeed,saves[1].valleySeed);
        assert.ok(landscape.pieces.every(piece=>piece.natural));
        await canvas.screenshot({path:compareGround?groundDir+"/imperial-natureza.png":"reports/kw-25d-margens-imperial-natureza.png"});
      }
      await page.close();
    }
    assert.notDeepEqual(images[0],images[1]);
    const shape=({pieces,roads,valleySeed})=>({pieces,roads,valleySeed});
    assert.deepEqual(shape(saves[0]),shape(saves[1]));
    assert.ok(costs.every(value=>value.frames>=10&&Number.isFinite(value.median)));
    console.log(JSON.stringify({scenario,layoutEqual:true,differentFrame:true,idleRedraws:0,drawCostsMs:costs}));
  }
  const geographies=new Set();
  for(const index of [0,1]){
    const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:"reduce"});
    page.on("pageerror",error=>errors.push(error.message));
    const key="kw:vale-campanha-25d:v1:novo";
    await page.goto(root+"/campanha-25d.html?perfil=1");
    await page.locator(".valley-opening").waitFor({state:"hidden"});
    const signature=await page.evaluate(async ({key,index})=>{
      const {campaignOpening}=await import("/prototype/foundation.ts");
      const {withValleyGeography,riverBank,pond}=await import("/prototype/valley.ts");
      const valleySeed={version:2,seed:"vale-verificacao-"+index};
      const save=JSON.parse(localStorage.getItem(key));
      localStorage.setItem(key,JSON.stringify({...save,...campaignOpening(valleySeed),valleySeed,editUndo:undefined}));
      return withValleyGeography(valleySeed,()=>JSON.stringify({pond,banks:[3,16,27,42,55].map(y=>[riverBank(y,-1),riverBank(y,1)])}));
    },{key,index});
    geographies.add(signature);
    await page.reload();
    await frameRiver(page);
    const actual=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).valleySeed,key);
    assert.equal(actual.seed,"vale-verificacao-"+index);
    await page.locator("canvas[data-map25d]").screenshot({path:"reports/kw-25d-geografia-semente-"+index+".png"});
    await page.close();
  }
  assert.equal(geographies.size,2);
  console.log(JSON.stringify({seededGeographies:geographies.size,reload:true}));
  assert.deepEqual(errors,[]);
}finally {
  await browser.close();
}
