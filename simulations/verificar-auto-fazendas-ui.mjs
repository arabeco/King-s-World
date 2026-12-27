import assert from "node:assert/strict";
import {chromium} from "playwright";
import {readFile,mkdir,writeFile} from "node:fs/promises";
const origin=process.argv[2]??"http://127.0.0.1:6262",dir="reports/kw-ux-conselho-militar";
await mkdir(dir,{recursive:true});
const key="kw:vale-campanha-25d:v1:vale-ampliado";
const fixture=JSON.parse(await readFile("reports/kw-fluxo-cozy/em-viagem.json","utf8"));
fixture.campaign.rank="noble";fixture.campaign.turnBased=true;
fixture.campaign.stock={food:300,materials:300,gold:300};
fixture.campaign.adventure.order=undefined;
const browser=await chromium.launch({channel:"chromium"});
try{
 const page=await browser.newPage({viewport:{width:1356,height:610},reducedMotion:"reduce"});
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.route("**/*",r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await page.goto(origin+"/reinado.html");
 await page.evaluate(({key,fixture})=>localStorage.setItem(key,JSON.stringify(fixture)),{key,fixture});
 await page.clock.setFixedTime(new Date(fixture.campaign.settledAt));
 await page.locator("#solo").click();
 await page.getByRole("button",{name:"Explorar meu reino",exact:true}).click();
 await page.getByRole("button",{name:"Construir",exact:true}).click();
 const tray=page.getByRole("region",{name:"Catálogo",exact:true});
 await tray.getByLabel("Finalidade da construção").selectOption({label:"Vida diária"});
 await tray.getByRole("button",{name:"Casa urbana",exact:true}).click();
 const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
 const before=await read(),existing=before.pieces.filter(p=>p.kind==="townhouse").length;
 for(let i=0;i<8;i++){
  await page.waitForTimeout(500);
  await tray.getByRole("button",{name:"Construir automaticamente",exact:true}).click();
  await page.waitForFunction(({key,count})=>JSON.parse(localStorage.getItem(key)).pieces.filter(p=>p.kind==="townhouse").length===count,
   {key,count:existing+i+1});
 }
 const after=await read();
 const gap=await page.evaluate(async save=>{
  const {footprint}=await import("/prototype/valley.ts");
  const farms=save.pieces.filter(p=>p.kind==="crop"||p.kind==="orchard");
  const homes=save.pieces.filter(p=>p.kind==="townhouse");
  return homes.every(h=>farms.every(f=>{
   const a=footprint(h),b=footprint(f);
   return h.x+a.x+.749<=f.x||h.x-.749>=f.x+b.x||h.y+a.y+.749<=f.y||h.y-.749>=f.y+b.y;
  }));
 },after);
 assert.equal(gap,true);
 assert.equal(after.pieces.filter(p=>p.kind==="crop").length,before.pieces.filter(p=>p.kind==="crop").length);
 await tray.getByRole("button",{name:"Fechar catálogo",exact:true}).click();
 const target=await page.evaluate(async save=>{
  const {project}=await import("/prototype/valley.ts");
  const home=save.pieces.filter(p=>p.kind==="townhouse").at(-4),p=project(home.x+.5,home.y+.5);
  window.__valeRenderAudit?.camera?.({x:p.x,y:p.y-40,zoom:1});
  return home;
 },after);
 await page.screenshot({path:dir+"/casas-fazendas.png"});
 await writeFile(dir+"/casas-fazendas.json",JSON.stringify(after));
 assert.deepEqual(errors,[]);
 console.log("PASS oito casas urbanas automáticas pela interface, margem das fazendas e fazendas preservadas");
}finally{await browser.close()}
