import assert from "node:assert/strict";
import {chromium} from "playwright";

const root=process.argv[2]??"http://127.0.0.1:5174";
const url=root+"/campanha-25d.html?vale=ampliado&perfil=1";
const key="kw:vale-campanha-25d:v1:vale-ampliado";
const browser=await chromium.launch({channel:"chromium"});
try {
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:"reduce"});
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  const ready=async()=>{
    await page.locator(".valley-opening").waitFor({state:"hidden"});
    await page.getByRole("button",{name:"Contemplar",exact:true}).waitFor();
  };
  const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  await page.goto(url);
  await ready();
  assert.equal((await read()).valleySeed.version,3);
  assert.equal(await page.evaluate(()=>localStorage.getItem("kw:vale-campanha-25d:v1:novo")),null);
  const openingRegions=await page.evaluate(()=>window.__valeRenderAudit.stats().regions);
  assert.ok(openingRegions.detail>0&&openingRegions.detail<24);
  assert.equal(openingRegions.overview,0);
  await page.evaluate(async key=>{
    const {campaignOpening}=await import("/prototype/foundation.ts");
    const seed={version:3,seed:"vale-dos-freixos"};
    const saved=JSON.parse(localStorage.getItem(key));
    localStorage.setItem(key,JSON.stringify({...saved,...campaignOpening(seed),
      campaign:{...saved.campaign,stock:{food:200,materials:300,gold:28}}}));
  },key);
  await page.reload();
  await ready();
  const guide=page.getByRole("button",{name:"Dispensar primeiros passos"});
  if(await guide.isVisible())await guide.click();
  const sites=[{x:72,y:18,name:"Ponte dos Freixos"},{x:16,y:58,name:"Campos do Oeste"},
    {x:76,y:84,name:"Figueira"},{x:109,y:104,name:"Vila dos Lagos"}];
  for(const [i,site] of sites.entries()){
    await page.getByRole("button",{name:"Fundar cidade",exact:true}).click();
    const charter=page.getByRole("region",{name:"Fundar cidade",exact:true});
    await charter.waitFor();
    await page.evaluate(async site=>{
      const {project}=await import("/prototype/valley.ts");
      window.__valeRenderAudit.camera({...project(site.x+.5,site.y+.5),zoom:.55});
    },site);
    await page.mouse.click(720,450);
    const status=charter.getByRole("status");
    assert.equal(await status.getAttribute("data-site"),`${site.x},${site.y}`);
    assert.equal(await status.getAttribute("data-valid"),"true",await status.innerText());
    await charter.getByLabel("Nome da cidade").fill(site.name);
    await charter.getByRole("button",{name:"Confirmar fundação",exact:true}).click();
    await page.waitForFunction(({key,count})=>JSON.parse(localStorage.getItem(key)).campaign.foundations.length===count,{key,count:i+1});
  }
  const founded=await read();
  assert.deepEqual(founded.campaign.foundations,sites.map(site=>({...site,territory:"full"})));
  assert.equal(founded.roads.length,4);
  await page.reload();
  await ready();
  const reloaded=await read();
  assert.deepEqual(reloaded.campaign.foundations,founded.campaign.foundations);
  assert.deepEqual(reloaded.roads,founded.roads);
  assert.deepEqual(reloaded.valleySeed,founded.valleySeed);
  await page.getByRole("button",{name:"Conselho",exact:true}).click();
  const council=page.getByRole("region",{name:"Conselho do império"});
  await council.getByRole("button",{name:"Propostas",exact:true}).click();
  assert.equal(await council.getByRole("button",{name:"Planejar nova cidade",exact:true}).count(),0);
  await council.getByRole("button",{name:"Fechar conselho",exact:true}).click();
  const selector=page.locator(".reign-city-directory summary");
  const directory=page.getByRole("navigation",{name:"Cidades do império"});
  await selector.click();
  assert.equal(await directory.getByRole("button").count(),5);
  await page.screenshot({path:"reports/kw-25d-vale-ampliado-cidades.png"});
  await selector.press("Escape");
  await directory.waitFor({state:"hidden"});
  await page.getByRole("button",{name:"Visão geral do Vale",exact:true}).click();
  await page.waitForFunction(()=>performance.now()-window.__valeRenderAudit.frames.at(-1)?.at>420);
  await page.screenshot({path:"reports/kw-25d-vale-ampliado-cinco-cidades.png"});
  const count=await page.evaluate(()=>window.__valeRenderAudit.frames.length);
  await page.waitForTimeout(500);
  assert.equal(await page.evaluate(()=>window.__valeRenderAudit.frames.length),count);
  await selector.click();
  await directory.getByRole("button",{name:"Vila dos Lagos",exact:true}).click();
  await directory.waitFor({state:"hidden"});
  await page.waitForFunction(()=>performance.now()-window.__valeRenderAudit.frames.at(-1)?.at>420);
  await page.getByRole("button",{name:"Contemplar",exact:true}).click();
  await page.waitForFunction(()=>performance.now()-window.__valeRenderAudit.frames.at(-1)?.at>420);
  await page.screenshot({path:"reports/kw-25d-vale-ampliado-vila-dos-lagos.png"});
  await page.evaluate(async saved=>{
    const {activeLakes,project,withValleyGeography}=await import("/prototype/valley.ts");
    const lake=withValleyGeography(saved,()=>activeLakes()[0]);
    window.__valeRenderAudit.camera({...project(lake.x-3,lake.y+4),zoom:.46});
  },reloaded.valleySeed);
  await page.waitForFunction(()=>performance.now()-window.__valeRenderAudit.frames.at(-1)?.at>420);
  await page.screenshot({path:"reports/kw-25d-vale-ampliado-margem-do-lago.png"});
  const travel=await page.evaluate(async()=>{
    const {project}=await import("/prototype/valley.ts");
    const audit=window.__valeRenderAudit;
    async function cross(){
      const first=audit.frames.length;
      for(let i=0;i<20;i++){
        audit.camera({...project(110-i*4,100-i*4),zoom:.57});
        await new Promise(requestAnimationFrame);
      }
      const frames=audit.frames.slice(first).map(frame=>frame.duration).sort((a,b)=>a-b);
      return {frames:frames.length,p95:+frames[Math.ceil(frames.length*.95)-1].toFixed(2)};
    }
    const first=await cross(),repeat=await cross();
    return {first,repeat,regions:audit.stats().regions};
  });
  assert.ok(travel.regions.detail<=24&&travel.first.frames>=18&&travel.repeat.frames>=18);
  await page.keyboard.press("Escape");
  await page.getByRole("button",{name:"Construir",exact:true}).click();
  await page.getByRole("button",{name:/^Casa\b/}).first().click();
  const site={x:111.125,y:100.125};
  await page.evaluate(async site=>{
    const {project}=await import("/prototype/valley.ts");
    window.__valeRenderAudit.camera({...project(site.x+.5,site.y+.5),zoom:.8});
  },site);
  await page.mouse.move(720,450);
  await page.mouse.click(720,450);
  await page.waitForFunction(({key,site})=>{
    const piece=JSON.parse(localStorage.getItem(key)).pieces.at(-1);
    return piece.kind==="house"&&piece.x===site.x&&piece.y===site.y;
  },{key,site});
  await page.reload();
  await ready();
  const last=(await read()).pieces.at(-1);
  assert.deepEqual({x:last.x,y:last.y},site);
  const touch=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,
    deviceScaleFactor:1,reducedMotion:"reduce"});
  touch.on("pageerror",error=>errors.push(error.message));
  await touch.addInitScript(({key,state})=>localStorage.setItem(key,JSON.stringify(state)),{key,state:await read()});
  await touch.goto(url);
  await touch.locator(".valley-opening").waitFor({state:"hidden"});
  await touch.getByRole("button",{name:"Visão geral do Vale",exact:true}).tap();
  await touch.locator(".reign-mobile-city").tap();
  const touchDirectory=touch.getByLabel("Cidades",{exact:true});
  await touchDirectory.getByRole("button",{name:"Vila dos Lagos",exact:true}).tap();
  await touchDirectory.waitFor({state:"hidden"});
  await touch.locator(".reign-mobile-city").getByText("Vila dos Lagos",{exact:true}).waitFor();
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({seed:reloaded.valleySeed,foundations:sites,roads:4,openingRegions,restFrames:0,travel,remoteConstruction:site,touch:true}));
}finally {
  await browser.close();
}
