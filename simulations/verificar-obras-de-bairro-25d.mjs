import assert from "node:assert/strict";
import { chromium } from "playwright";

const root=process.argv[2]??"http://127.0.0.1:6197";
const key="kw:vale-campanha-25d:v1:imperial";
const browser=await chromium.launch({channel:"chromium"});
try {
  const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,reducedMotion:"reduce"});
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  const button=(name)=>page.getByRole("button",{name,exact:true});
  const saved=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  await page.clock.setFixedTime(new Date());
  await page.goto(root+"/campanha-25d.html?playtest=imperial");
  await page.locator(".valley-opening").waitFor({state:"hidden"});
  await page.waitForFunction(key=>localStorage.getItem(key),key);
  const before=await saved();
  const affordable=await page.evaluate(async state=>{
    const {quoteUrbanInvestment}=await import("/prototype/urbanInvestment.ts");
    const {campaignPlaces}=await import("/prototype/foundation.ts");
    const {withValleyGeography}=await import("/prototype/valley.ts");
    return withValleyGeography(state.valleySeed,()=>["civic","trade","gardens"].map(id=>{
      const city=campaignPlaces(state.campaign.foundations)[0];
      const quote=quoteUrbanInvestment(state.campaign,state.pieces,city,id);
      const summarize=quote=>({count:quote.targets.length,cost:quote.cost,reachable:quote.reachable,
        indexes:quote.targets.map(piece=>state.pieces.indexOf(piece)).sort((a,b)=>a-b)});
      const second=quote.markers[1]&&quoteUrbanInvestment(state.campaign,state.pieces,city,id,quote.markers[1].id);
      return {id,...summarize(quote),markers:quote.markers.length,alternative:second?summarize(second):null};
    }).find(quote=>quote.count>=2&&quote.reachable));
  },before);
  assert.ok(affordable,"A Capital Imperial precisa ter um conjunto pronto para demonstração.");
  await button("Salas do reino").tap();
  await button("Conselho").tap();
  await button("Ascensão").tap();
  await button("Planejar obras de bairro").tap();
  const architecture=page.getByRole("region",{name:"Arquitetura do império"});
  await architecture.waitFor();
  const name={civic:"Praça cívica",trade:"Bairro do mercado",gardens:"Passeio dos jardins"};
  await button(name[affordable.id]).tap();
  if(affordable.markers>1){
    await button("Próximo marco").tap();
    const markers=architecture.getByRole("group",{name:"Marco do bairro"});
    await markers.getByText(new RegExp("2 de "+affordable.markers)).waitFor();
    if(!affordable.alternative?.reachable){
      await button("Marco anterior").tap();
      await markers.getByText(new RegExp("1 de "+affordable.markers)).waitFor();
    }
  }
  const expected=affordable.alternative?.reachable?affordable.alternative:affordable;
  await button("Ver no mapa").tap();
  await page.screenshot({path:"reports/kw-25d-obras-de-bairro.png"});
  await button("Aplicar acabamento Imperial").tap();
  await architecture.waitFor({state:"hidden"});
  await page.waitForFunction(({key,before})=>JSON.parse(localStorage.getItem(key)).campaign.stock.materials<before,{key,before:before.campaign.stock.materials});
  const after=await saved();
  assert.equal(before.campaign.stock.materials-after.campaign.stock.materials,expected.cost.materials);
  assert.equal(before.campaign.stock.gold-after.campaign.stock.gold,expected.cost.gold);
  const changed=after.pieces.flatMap((piece,index)=>piece.luxury!==before.pieces[index].luxury?[index]:[]);
  assert.deepEqual(changed,expected.indexes);
  const functional=({luxury,...piece})=>piece;
  assert.deepEqual(after.pieces.map(functional),before.pieces.map(functional));
  assert.deepEqual(after.roads,before.roads);
  await page.screenshot({path:"reports/kw-25d-bairro-imperial-acabamento-aplicado.png"});
  await page.reload();
  await page.locator(".valley-opening").waitFor({state:"hidden"});
  assert.deepEqual((await saved()).pieces,after.pieces);
  await button("Desfazer edição").tap();
  await page.waitForFunction(({key,target})=>JSON.parse(localStorage.getItem(key)).campaign.stock.materials===target,
    {key,target:before.campaign.stock.materials});
  const restored=await saved();
  assert.deepEqual(restored.pieces,before.pieces);
  assert.deepEqual(restored.campaign.stock,before.campaign.stock);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({project:affordable.id,pieces:expected.count,cost:expected.cost,markers:affordable.markers,
    alternateLandmark:expected!==affordable,placementPreserved:true,reload:true,undo:true}));
} finally {
  await browser.close();
}
