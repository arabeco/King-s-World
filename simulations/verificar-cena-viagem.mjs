import assert from "node:assert/strict";
import {chromium} from "playwright";
import {mkdir,readFile} from "node:fs/promises";
const origin=process.argv[2]??"http://127.0.0.1:6262";
const dir="reports/kw-fluxo-cozy";
await mkdir(dir,{recursive:true});
const checkpoint=JSON.parse(await readFile(dir+"/em-viagem.json","utf8"));
const key="kw:vale-campanha-25d:v1:vale-ampliado";
const browser=await chromium.launch({channel:"chromium"});
try{
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,reducedMotion:"reduce"});
  page.setDefaultTimeout(15000);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/*",route=>new URL(route.request().url()).origin===new URL(origin).origin?route.continue():route.abort());
  const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  const load=async(save,at)=>{
    await page.goto(origin+"/reinado.html");
    await page.clock.setFixedTime(at);
    await page.evaluate(({key,save})=>localStorage.setItem(key,JSON.stringify(save)),{key,save});
    await page.locator("#solo").tap();
    await page.getByRole("dialog",{name:"Reinado",exact:true}).waitFor();
  };
  const home=page.getByRole("dialog",{name:"Reinado",exact:true});
  const go=name=>home.getByRole("button",{name,exact:true}).tap();
  const back=()=>page.evaluate(async()=>{const {backOneLayer}=await import("/prototype/nativeBack.ts");return backOneLayer()});
  await load(checkpoint,new Date(checkpoint.campaign.settledAt));
  await go("Sociedade");await go("Pessoas");
  const directory=page.getByRole("dialog",{name:"Cidades do reino"});
  await directory.locator(".resident>button").first().tap();
  await page.locator(".resident-sheet").waitFor();
  assert.equal(await back(),true);
  await page.locator(".resident-sheet").waitFor({state:"detached"});
  await directory.waitFor();
  await back();
  await directory.waitFor({state:"detached"});
  await home.waitFor();
  await go("Militar");
  await home.getByRole("button",{name:"Acompanhar expedição",exact:true}).tap();
  const panel=page.getByRole("region",{name:"Expedições do Quartel"});
  await panel.getByText(/5 min para chegar/).waitFor();
  for(const selector of [".reign-expeditions",".reign-expedition-layout",".reign-expedition-brief",".reign-expedition-landscape",".reign-expedition-orders"]){
    console.log(selector,await page.locator(selector).evaluate(el=>{const r=el.getBoundingClientRect(),s=getComputedStyle(el);return {w:r.width,h:r.height,display:s.display,rows:s.gridTemplateRows,flex:s.flex,height:s.height}}));
  }
  await page.screenshot({path:dir+"/trilha-em-viagem.png"});
}finally{await browser.close()}
