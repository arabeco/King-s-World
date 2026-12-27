import assert from "node:assert/strict";
import {chromium} from "playwright";
import {readFile,mkdir} from "node:fs/promises";
const origin=process.argv[2]??"http://127.0.0.1:6262",dir="reports/kw-pintura-chao",key="kw:vale-campanha-25d:v1:vale-ampliado";
await mkdir(dir,{recursive:true});
const fixture=JSON.parse(await readFile("reports/kw-25d-consolidacao-final/reinado-imperial.json","utf8"));
fixture.campaign.rank="noble";fixture.campaign.turnBased=true;
fixture.campaign.stock={food:200,materials:200,gold:200};
const browser=await chromium.launch({channel:"chromium"});
try{
 const page=await browser.newPage({viewport:{width:844,height:390},reducedMotion:"reduce"});
 const errors=[];page.on("pageerror",e=>errors.push(e.message));page.setDefaultTimeout(15000);
 await page.route("**/*",r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await page.goto(origin+"/reinado.html");
 const cells=await page.evaluate(async({key,fixture})=>{
  const {withValleyGeography}=await import("/prototype/valley.ts");
  const {territoryError}=await import("/prototype/cities.ts");
  const {campaignPlaces}=await import("/prototype/foundation.ts");
  return withValleyGeography(fixture.valleySeed,()=>{
   const places=campaignPlaces(fixture.campaign.foundations),city=places[0];
   for(let y=city.bounds.min.y;y<city.bounds.max.y;y++)for(let x=city.bounds.min.x;x<city.bounds.max.x-1;x++){
    const cells=[{x,y},{x:x+1,y}];
    if(cells.every(cell=>!territoryError({...cell,kind:"house",facing:0},fixture.pieces,places))){
     fixture.pieces.push(...cells.map(cell=>({...cell,kind:"tree",natural:true,facing:0})));
     localStorage.setItem(key,JSON.stringify(fixture));return cells;
    }
   }
  });
 },{key,fixture});
 assert.ok(cells?.length===2);
 await page.clock.setFixedTime(new Date(fixture.campaign.settledAt));
 const url=origin+"/campanha-25d.html?perfil=1&vale=ampliado";
 await page.goto(url);await page.locator(".valley-opening").waitFor({state:"hidden"});
 await page.keyboard.press("Escape");
 const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
 const button=name=>page.getByRole("button",{name,exact:true});
 await button("Construir").click();await button("Fechar catálogo").click();
 const tools=page.getByRole("navigation",{name:"Ferramentas de construção"});
 await tools.getByRole("button",{name:"Pavimento",exact:true}).click();
 const panel=page.getByRole("region",{name:"Pavimento decorativo"});
 await panel.getByLabel("Material").selectOption("grass");
 assert.equal(await panel.getByLabel("Material").locator('option[value="inlaid-stone"]').evaluate(el=>el.disabled),true);
 const targets=await page.evaluate(async cells=>{
  const {project}=await import("/prototype/valley.ts");
  const base=project(cells[0].x+.5,cells[0].y+.5);
  const camera={x:base.x-178,y:base.y,zoom:1};
  window.__valeRenderAudit.camera(camera);
  return cells.map(cell=>{const p=project(cell.x+.5,cell.y+.5);return {x:innerWidth/2+(p.x-camera.x),y:innerHeight/2+(p.y-camera.y)}});
 },cells);
 await page.waitForTimeout(400);
 const before=await read();
 await page.mouse.click(targets[0].x,targets[0].y);
 await page.mouse.click(targets[1].x,targets[1].y);
 await panel.getByText("2 lotes · 2 ouro",{exact:true}).waitFor();
 await page.screenshot({path:dir+"/grama-previa.png"});
 await panel.getByRole("button",{name:"Aplicar trecho",exact:true}).click();
 const painted=await read();
 assert.equal(before.campaign.stock.gold-painted.campaign.stock.gold,2);
 assert.equal(painted.pieces.filter(p=>p.kind==="grass").length,2);
 assert.ok(!painted.pieces.some(p=>p.natural&&cells.some(c=>c.x===p.x&&c.y===p.y)));
 await page.screenshot({path:dir+"/grama-pronta.png"});
 await tools.getByRole("button",{name:"Desfazer",exact:true}).click();
 const undone=await read();
 assert.deepEqual(undone.pieces,before.pieces);
 assert.deepEqual(undone.campaign.stock,before.campaign.stock);
 // Paint again, then reload to check that the new floor survives normal save parsing.
 await page.mouse.click(targets[0].x,targets[0].y);
 await page.mouse.click(targets[1].x,targets[1].y);
 await panel.getByRole("button",{name:"Aplicar trecho",exact:true}).click();
 await page.reload();await page.locator(".valley-opening").waitFor({state:"hidden"});
 assert.equal((await read()).pieces.filter(p=>p.kind==="grass").length,2);
 await button("Construir").click();await button("Fechar catálogo").click();
 await tools.getByRole("button",{name:"Pavimento",exact:true}).click();
 for(const [width,height] of [[844,390],[568,320],[390,844]]){
  await page.setViewportSize({width,height});
  const select=panel.getByLabel("Material");await select.scrollIntoViewIfNeeded();
  const box=await select.boundingBox();assert.ok(box&&box.x>=0&&box.x+box.width<=width+1);
  await page.screenshot({path:dir+"/pincel-"+width+".png"});
 }
 assert.deepEqual(errors,[]);
 console.log("PASS pintura por área, prévia e custo, árvores removidas, desfazer com reembolso, grama salva após reload e seletor em três telas");
}finally{await browser.close()}
