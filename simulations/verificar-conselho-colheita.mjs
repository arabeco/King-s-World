import assert from "node:assert/strict";
import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
const origin=process.argv[2]??"http://127.0.0.1:6260/jogar";
const dir="reports/kw-reinado-guia";
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:"chromium"});
const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,reducedMotion:"reduce"});
page.setDefaultTimeout(8000);
const errors=[];
page.on("pageerror",e=>errors.push(e.message));
await page.route("**/*",r=>new URL(r.request().url()).origin===new URL(origin).origin?r.continue():r.abort());
const key="kw:vale-campanha-25d:v1:vale-ampliado";
const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
const start=async()=>{
  await page.goto(origin+"/reinado.html");
  await page.locator("#solo").tap();
  await page.getByRole("dialog",{name:"Reinado",exact:true}).waitFor();
};
try{
  await start();
  await page.waitForLoadState("networkidle");
  const save=await read();
  save.campaign.stock={food:130,materials:70,gold:45};
  save.council={capital:{governor:"maelis",priority:"balanced"}};
  save.pieces.push({x:21,y:12,kind:"mill",facing:0,stage:"rustic",luxury:"rustic"});
  await page.goto(origin+"/reinado.html");
  await page.clock.setFixedTime(new Date(save.campaign.settledAt));
  await page.evaluate(({key,save})=>{
    localStorage.setItem(key,JSON.stringify(save));
    localStorage.setItem("kw:vale-intro:25d:vale-ampliado","1");
  },{key,save});
  await start();
  await page.getByRole("button",{name:"Avaliar proposta",exact:true}).tap();
  const choice=page.locator(".harvest-choice");
  await choice.waitFor();
  const approve=name=>page.getByRole("button",{name:"Aprovar "+name});
  await approve("farinha para a feira").waitFor();
  await choice.tap();
  await approve("grãos por madeira").waitFor();
  assert.deepEqual((await read()).campaign.stock,save.campaign.stock);
  for(const [width,height] of [[844,390],[390,844],[568,320]]){
    await page.setViewportSize({width,height});
    await page.waitForTimeout(250);
    await choice.scrollIntoViewIfNeeded();
    await page.screenshot({path:dir+"/colheita"+width+".png"});
    assert.ok(await choice.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  }
  await approve("grãos por madeira").tap();
  await choice.waitFor({state:"hidden"});
  const after=(await read()).campaign;
  assert.deepEqual(after.stock,{food:106,materials:86,gold:45});
  assert.equal(after.decisions.at(-1).kind,"timber");
  await start();
  assert.deepEqual((await read()).campaign.stock,after.stock);
  assert.equal(await page.getByRole("button",{name:"Avaliar proposta",exact:true}).count(),0);
  assert.deepEqual(errors,[]);
  console.log("PASS colheita, troca, confirmação, exclusão e recarga");
}catch(error){
  await page.screenshot({path:dir+"/colheita-erro.png"});
  console.log((await page.locator("body").innerText()).slice(-720),errors);
  throw error;
}finally{await browser.close();}
