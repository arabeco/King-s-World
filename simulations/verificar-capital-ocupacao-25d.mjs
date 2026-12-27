import assert from "node:assert/strict";
import {chromium} from "playwright";

const root=process.argv[2]??"http://127.0.0.1:6197";
const composition=process.argv.includes("--eixos");
const variant=composition?"eixos-":"";
const folder="reports/kw-25d-capital-ocupacao"+(composition?"-eixos":"");
const browser=await chromium.launch({channel:"chromium"});
try{
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:"reduce"});
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  const button=name=>page.getByRole("button",{name,exact:true});
  const ready=()=>page.waitForFunction(()=>window.__valeRenderAudit?.camera&&!document.querySelector(".valley-opening"));
  const still=()=>page.waitForFunction(()=>performance.now()-window.__valeRenderAudit.frames.at(-1)?.at>450);
  await page.goto(root+"/reinado.html");
  assert.equal(await page.getByRole("navigation",{name:"Capital Imperial por ocupação"}).count(),0);
  await page.goto(root+"/playtest.html");
  const gallery=page.getByRole("navigation",{name:composition?"Capital Imperial por bairros":"Capital Imperial por ocupação"});
  const links=await gallery.getByRole("link").evaluateAll(nodes=>nodes.map(link=>link.href));
  assert.equal(links.length,3);
  const figures=[];
  for(const [i,percent] of [20,50,90].entries()){
    const key="kw:vale-campanha-25d:v1:capital-"+variant+percent;
    const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
    await page.goto(links[i]+"&perfil=1");
    await ready();
    await button("Construir").click();
    await button("Terreno").click();
    await button("Limites").click();
    const limits=page.getByRole("region",{name:"Limites territoriais"});
    assert.match((await limits.locator("dd").first().textContent()).trim(),new RegExp("^"+Math.round(percent*4.4)+" / 440 lotes"));
    await button("Fechar território").click();
    await button("Contemplar").click();
    const saved=await read();
    const closeTallPairs=pieces=>{
      const tall=pieces.filter(p=>["townhouse","noblehouse","library","palace","hall"].includes(p.kind));
      return tall.reduce((sum,p,i)=>sum+tall.slice(i+1).filter(q=>Math.hypot(p.x-q.x,p.y-q.y)<1.7).length,0);
    };
    const pairs=closeTallPairs(saved.pieces);
    if(composition&&percent>=50){
      const response=await page.request.get(root+"/prototype/playtest-capital/"+percent+".json");
      assert.ok(response.ok());
      assert.ok(pairs<closeTallPairs((await response.json()).pieces),"A composição precisa reduzir a proximidade entre volumes altos.");
    }
    const near=await page.evaluate(async state=>{
      const {project}=await import("/prototype/valley.ts");
      const {campaignPlaces}=await import("/prototype/foundation.ts");
      const {withValleyGeography}=await import("/prototype/valley.ts");
      const city=withValleyGeography(state.valleySeed,()=>campaignPlaces([])[0]);
      const camera={...project(city.center.x+.6,city.center.y-.2),zoom:.76};
      camera.y-=103;
      window.__valeRenderAudit.camera(camera);
      return city.center;
    },saved);
    await page.waitForLoadState("networkidle");
    await still();
    await page.locator("canvas[data-map25d]").screenshot({path:folder+"/capital-"+percent+".png"});
    if(percent===90){
      await page.evaluate(async center=>{
        const {project}=await import("/prototype/valley.ts");
        const camera={...project(center.x+3.1,center.y-.7),zoom:1.18};
        camera.y-=52;
        window.__valeRenderAudit.camera(camera);
      },near);
      await page.waitForLoadState("networkidle");
      await still();
      await page.locator("canvas[data-map25d]").screenshot({path:folder+"/capital-90-bairro.png"});
      await page.keyboard.press("Escape");
      for(const room of ["Corte","Conselho","Livro"]){
        await button(room).click();
        const roomPanel=page.locator("aside[data-room]:visible");
        await roomPanel.getByRole("heading").first().waitFor();
        await roomPanel.getByRole("button",{name:/^Fechar/}).first().click();
      }
    }
    await page.reload();
    await ready();
    assert.deepEqual((await read()).pieces,saved.pieces);
    assert.deepEqual((await read()).urbanStreets,saved.urbanStreets);
    figures.push({percent,lots:Math.round(percent*4.4),closeTallPairs:pairs,streetStrokes:saved.urbanStreets?.length??0,reload:true});
  }
  const stored=await page.evaluate(()=>Object.keys(localStorage).filter(key=>key.startsWith("kw:vale-campanha-25d:v1:")));
  assert.deepEqual(stored.sort(),[20,50,90].map(n=>"kw:vale-campanha-25d:v1:capital-"+variant+n));
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify(figures));
}finally{await browser.close();}
