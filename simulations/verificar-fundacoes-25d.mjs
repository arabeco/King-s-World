import assert from "node:assert/strict";
import { chromium } from "playwright";

const root=process.argv[2]??"http://127.0.0.1:5174";
const version=process.argv.includes("--ampliado")?3:2;
const indexArg=process.argv.slice(3).find(arg=>!arg.startsWith("--"));
const browser=await chromium.launch({channel:"chromium"});
const key="kw:vale-campanha-25d:v1:novo";
try {
  for(const index of (indexArg===undefined?[0,1]:[Number(indexArg)])){
    const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:"reduce"});
    const errors=[];
    page.on("pageerror",error=>errors.push(error.message));
    const url=root+"/campanha-25d.html?perfil=1";
    const ready=()=>page.locator(".valley-opening").waitFor({state:"hidden"});
    await page.goto(url);
    await ready();
    const site=await page.evaluate(async ({key,index,version})=>{
      const {campaignOpening,campaignPlaces,planFoundation}=await import("/prototype/foundation.ts");
      const {withValleyGeography,project}=await import("/prototype/valley.ts");
      const {territoryArea}=await import("/prototype/cities.ts");
      const valleySeed={version,seed:"vale-verificacao-"+index};
      const saved=JSON.parse(localStorage.getItem(key));
      const layout={...saved,...campaignOpening(valleySeed),valleySeed};
      const preferred=index===0?[46,49]:[48,43];
      const options=version===3?[[72,18],[76,84],[109,104],...Array.from({length:18},(_,i)=>[54+i*3,16+i*4])]:
        [preferred,[16,49],[46,49],[48,43],[49,17],
        ...Array.from({length:625},(_,i)=>[15+i%25*1.5,15+Math.floor(i/25)*1.5]).map(point=>point.map(Math.floor))];
      const found=withValleyGeography(valleySeed,()=>{
        const places=campaignPlaces([]);
        for(const [x,y] of options){
          const record={x,y,name:"Aurora",territory:"full"};
          const plan=planFoundation(record,places,layout.pieces,layout.roads);
          if(!("error" in plan))return {record,places,plan};
        }
      });
      if(!found)throw new Error("Sem fundação disponível na semente "+valleySeed.seed);
      localStorage.setItem(key,JSON.stringify(layout));
      return {
        record:found.record,
        area:[territoryArea(found.places[0]),territoryArea(found.plan.city)],
        camera:{...project(found.record.x+.5,found.record.y+.5),zoom:.65},
      };
    },{key,index,version});
    await page.reload();
    await ready();
    const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
    assert.deepEqual((await read()).valleySeed,{version,seed:"vale-verificacao-"+index});
    const prompt=page.getByRole("button",{name:"Dispensar primeiros passos"});
    if(await prompt.isVisible())await prompt.click();
    await page.getByRole("button",{name:"Fundar cidade",exact:true}).click();
    await page.evaluate(camera=>window.__valeRenderAudit.camera(camera),site.camera);
    await page.waitForFunction(()=>performance.now()-window.__valeRenderAudit.frames.at(-1)?.at>300);
    await page.mouse.click(720,450);
    const status=page.getByRole("region",{name:"Fundar cidade"}).getByRole("status");
    assert.equal(await status.getAttribute("data-site"),`${site.record.x},${site.record.y}`);
    const label=page.getByLabel("Nome da cidade");
    try {
      await label.fill(site.record.name,{timeout:6500});
    }catch(error){
      throw Error(JSON.stringify({site,visible:await page.getByRole("region",{name:"Fundar cidade"}).innerText()}),{cause:error});
    }
    await page.getByRole("button",{name:"Confirmar fundação",exact:true}).click();
    await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).campaign.foundations.length===1,key);
    const before=await read();
    assert.deepEqual(site.area,[440,440]);
    assert.deepEqual(before.campaign.foundations[0],site.record);
    assert.equal(before.roads.length,1);
    await page.reload();
    await ready();
    const after=await read();
    assert.deepEqual(after.campaign.foundations,before.campaign.foundations);
    assert.deepEqual(after.roads,before.roads);
    const crossing=await page.evaluate(async layout=>{
      const {isBridgeKind,riverBank,withValleyGeography}=await import("/prototype/valley.ts");
      const {campaignPlaces}=await import("/prototype/foundation.ts");
      const {roadAnchors,roadError,sampleRoad}=await import("/prototype/territorialRoads.ts");
      return withValleyGeography(layout.valleySeed,()=>{
        const places=campaignPlaces(layout.campaign.foundations);
        const anchors=roadAnchors(layout.pieces,places),road=layout.roads[0];
        return {valid:!roadError(road,layout.pieces,anchors,places),
          bridge:layout.pieces.some(piece=>isBridgeKind(piece.kind)),
          crosses:sampleRoad(road.points,anchors).some(({x,y})=>x>riverBank(y,-1)&&x<riverBank(y,1))};
      });
    },after);
    assert.deepEqual(crossing,{valid:true,bridge:true,crosses:true});
    await page.getByRole("button",{name:"Contemplar",exact:true}).click();
    await page.evaluate(camera=>window.__valeRenderAudit.camera({...camera,zoom:.44}),site.camera);
    await page.waitForLoadState("networkidle");
    await page.waitForFunction(()=>performance.now()-window.__valeRenderAudit.frames.at(-1)?.at>350);
    await page.screenshot({path:"reports/kw-25d-fundacao-"+(version===3?"ampliada-":"")+"semente-"+index+".png"});
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({seed:after.valleySeed,capitalLots:site.area[0],foundedLots:site.area[1],
      city:site.record,connected:true,bridge:true,controls:after.roads[0].points.length,reload:true}));
    await page.close();
  }
}finally {
  await browser.close();
}
