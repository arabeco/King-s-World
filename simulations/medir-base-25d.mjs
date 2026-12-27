import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";

const root=process.argv[2]??"http://127.0.0.1:5174";
const viewport={width:1440,height:900};
const gallery=process.argv.includes("--galeria");
const folder=process.env.KW_CAPTURES_DIR ?? "reports/kw-25d-playtest-local";
if(gallery)await mkdir(folder,{recursive:true});
const browser=await chromium.launch({channel:"chromium"});
const results={browser:browser.version(),viewport,scenarios:[]};

try{
  for(const scenario of ["novo","nobre","imperial"]){
    const context=await browser.newContext({viewport});
    const page=await context.newPage();
    const errors=[],engine=[];
    page.on("pageerror",error=>errors.push(error.message));
    page.on("request",request=>{if(/\.pck|\.wasm|campanha-render\.html/.test(request.url()))engine.push(request.url());});
    const url=root+"/campanha-25d.html?playtest="+scenario+"&perfil=1";
    async function firstView(open){
      const start=performance.now();
      await open();
      await page.locator("canvas[data-map25d]").waitFor({timeout:30000});
      await page.locator(".valley-opening").waitFor({state:"hidden",timeout:30000});
      return Math.round(performance.now()-start);
    }
    const freshContextMs=await firstView(()=>page.goto(url));
    await page.waitForLoadState("networkidle");
    const reloadMs=await firstView(()=>page.reload());
    await page.waitForLoadState("networkidle");
    await page.waitForFunction(()=>performance.now()-window.__valeRenderAudit?.frames.at(-1)?.at>950);
    const initial=await page.evaluate(()=>window.__valeRenderAudit.frames.length);
    await page.waitForTimeout(650);
    const idleFrames=await page.evaluate(start=>window.__valeRenderAudit.frames.length-start,initial);
    await page.screenshot({path:"reports/kw-25d-base-"+scenario+".png"});
    if(gallery){
      await page.getByRole("button",{name:"Contemplar",exact:true}).click();
      const canvas=page.locator("canvas[data-map25d]");
      const settled=async()=>{
        await page.waitForLoadState("networkidle");
        await page.waitForFunction(()=>performance.now()-window.__valeRenderAudit?.frames.at(-1)?.at>500);
      };
      for(const [label,zoom] of [["bairro",1.12],["cidade",.67],["vale",.115]]){
        await page.evaluate(async ({label,zoom,scenario})=>{
          const {project,withValleyGeography,valleySize}=await import("/prototype/valley.ts");
          const {campaignPlaces}=await import("/prototype/foundation.ts");
          const saved=JSON.parse(localStorage.getItem("kw:vale-campanha-25d:v1:"+scenario));
          withValleyGeography(saved.valleySeed,()=>{
            const c=campaignPlaces(saved.campaign.foundations)[0].center;
            const size=valleySize(saved.valleySeed);
            const frame=label==="vale"?project(size*.5,size*.5):project(c.x+1,c.y+1);
            window.__valeRenderAudit.camera({...frame,y:frame.y-(label==="vale"?0:70),zoom});
          });
        },{label,zoom,scenario});
        await settled();
        await canvas.screenshot({path:`${folder}/${scenario}-${label}.png`});
      }
    }
    assert.deepEqual(errors,[]);
    assert.deepEqual(engine,[]);
    assert.equal(idleFrames,0);
    results.scenarios.push({scenario,freshContextMs,reloadMs,idleWindowMs:650,idleFrames,godotRequests:engine.length});
    await context.close();
  }
  await writeFile(gallery?folder+"/validacao.json":"reports/kw-25d-base.json",JSON.stringify(results,null,2)+"\n");
  console.log(JSON.stringify(results));
}finally{
  await browser.close();
}
