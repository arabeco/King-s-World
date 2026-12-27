import assert from "node:assert/strict";
import {chromium} from "playwright";
import {readFile,mkdir} from "node:fs/promises";
const origin=process.argv[2]??"http://127.0.0.1:6262",dir="reports/kw-ux-conselho-militar";
await mkdir(dir,{recursive:true});
const key="kw:vale-campanha-25d:v1:vale-ampliado";
const fixture=JSON.parse(await readFile("reports/kw-fluxo-cozy/em-viagem.json","utf8"));
fixture.campaign.adventure.order=undefined;
fixture.campaign.adventure.crews=[];
fixture.campaign.turnBased=true;
fixture.campaign.stock={food:180,materials:180,gold:180};
const browser=await chromium.launch({channel:"chromium"});
try{
 const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,reducedMotion:"reduce"});
 page.setDefaultTimeout(14000);
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 await page.route("**/*",r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
 await page.goto(origin+"/reinado.html");
 await page.evaluate(({key,fixture})=>localStorage.setItem(key,JSON.stringify(fixture)),{key,fixture});
 await page.clock.setFixedTime(new Date(fixture.campaign.settledAt));
 await page.locator("#solo").click();
 const home=page.getByRole("dialog",{name:"Reinado",exact:true});
 await home.waitFor();
 await home.getByRole("button",{name:"Governo",exact:true}).click();
 await home.getByRole("heading",{name:"Mesa da Coroa"}).waitFor();
 await page.screenshot({path:dir+"/governo-844.png"});
 await home.getByRole("button",{name:"Crônica",exact:true}).click();
 const council=page.getByRole("region",{name:"Conselho do império"});
 await council.getByRole("heading",{name:"Crônica",exact:true}).waitFor();
 for(const [width,height] of [[1356,610],[844,390],[568,320],[390,844]]){
  await page.setViewportSize({width,height});
  await page.screenshot({path:dir+"/cronica-"+width+".png"});
  const title=council.locator(".reign-scene-title h2");
  assert.ok(await title.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
 }
 await page.getByRole("navigation",{name:"Áreas do reino"}).getByRole("button",{name:"Governo",exact:true}).click();
 await council.waitFor({state:"detached"});
 await home.getByRole("heading",{name:"Mesa da Coroa"}).waitFor();
 await home.getByRole("button",{name:"Militar",exact:true}).click();
 await home.getByRole("button",{name:"Missões",exact:true}).click();
 await home.locator(".army-expeditions summary").click();
 await home.getByRole("button",{name:"Conhecer a trilha",exact:true}).click();
 const panel=page.getByRole("region",{name:"Expedições do Quartel"});
 await panel.getByRole("button",{name:"Escolher equipe",exact:true}).waitFor();
 const shot=async step=>{
  for(const [width,height] of [[1356,610],[844,390],[568,320],[390,844]]){
   await page.setViewportSize({width,height});
   await page.screenshot({path:dir+"/"+step+"-"+width+".png"});
   assert.ok(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  }
 };
 await shot("destino");
 await panel.getByRole("button",{name:"Escolher equipe",exact:true}).click();
 await shot("equipe");
 await panel.getByRole("button",{name:"Preparar batedores",exact:true}).click();
 await panel.getByRole("button",{name:"Revisar partida",exact:true}).click();
 await shot("partida");
 await panel.getByRole("button",{name:"Partir",exact:true}).click();
 await panel.getByText(/5 min para chegar/).waitFor();
 assert.equal((await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key)).campaign.adventure.order.mission,"trail");
 await page.getByRole("navigation",{name:"Áreas do reino"}).getByRole("button",{name:"Governo",exact:true}).click();
 await panel.waitFor({state:"detached"});
 await home.getByRole("heading",{name:"Mesa da Coroa"}).waitFor();
 assert.deepEqual(errors,[]);
 console.log("PASS destino/equipe/partida, recrutamento, expedição salva, Governo fecha painéis antigos, títulos e quatro dimensões");
}finally{await browser.close()}
