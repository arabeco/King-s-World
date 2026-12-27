import assert from "node:assert/strict";
import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
await mkdir("reports/kw-turnos",{recursive:true});
const browser=await chromium.launch({channel:"chromium"});
try{
 const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,reducedMotion:"reduce"});
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.route("**/*",r=>new URL(r.request().url()).hostname==="127.0.0.1"?r.continue():r.abort());
 await page.goto((process.argv[2]??"http://127.0.0.1:6262")+"/reinado.html");
 await page.locator("#solo").click();
 const home=page.getByRole("dialog",{name:"Reinado",exact:true});await home.waitFor();
 const clock=home.getByLabel("Relógio do reino");
 await clock.getByText("00:00",{exact:true}).waitFor();
 const advance=clock.getByRole("button",{name:"Avançar 8 horas"});
 await advance.click();await clock.getByText("08:00",{exact:true}).waitFor();
 await advance.click();await clock.getByText("16:00",{exact:true}).waitFor();
 await advance.click();await clock.getByText("Dia 2",{exact:true}).waitFor();
 for(const [width,height] of [[844,390],[568,320],[390,844]]){
  await page.setViewportSize({width,height});
  const box=await advance.boundingBox();assert.ok(box&&box.x>=0&&box.x+box.width<=width+1&&box.y>=0);
  await page.screenshot({path:"reports/kw-turnos/offline-"+width+".png"});
 }
 const before=await page.evaluate(()=>JSON.parse(localStorage.getItem("kw:vale-campanha-25d:v1:vale-ampliado")).campaign);
 await page.clock.setFixedTime(new Date(Date.now()+72*3600000));
 await page.reload();await home.waitFor();
 const after=await page.evaluate(()=>JSON.parse(localStorage.getItem("kw:vale-campanha-25d:v1:vale-ampliado")).campaign);
 assert.equal(after.simulatedHours,24);
 assert.deepEqual(after.stock,before.stock);
 await home.getByLabel("Relógio do reino").getByText("Dia 2",{exact:true}).waitFor();
 assert.deepEqual(errors,[]);
 console.log("PASS sem conta, 3 turnos, relógio, persistência e cabeçalho em três tamanhos");
}finally{await browser.close()}
