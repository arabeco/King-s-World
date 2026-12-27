import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser=await chromium.launch({channel:"chromium"});
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[];
page.on("pageerror",error=>errors.push(error.message));
const root=(process.argv[2]??"http://127.0.0.1:5174")+"/campanha-25d.html?playtest=novo";
const saveKey="kw:vale-campanha-25d:v1:novo";
const saved=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),saveKey);
const button=name=>page.getByRole("button",{name,exact:true});
const ready=async()=>{
  await page.locator("canvas[data-map25d]").waitFor({timeout:20000});
  await page.locator(".valley-opening").waitFor({state:"hidden"});
};
const editor=async()=>{
  await button("Construir").click();
  await button("Fechar catálogo").click();
};
const clickAt=async points=>{
  for(const point of points)await page.mouse.click(point.x,point.y);
};
const draw=async points=>{
  await page.mouse.move(points[0].x,points[0].y);
  await page.mouse.down();
  for(const point of points.slice(1))await page.mouse.move(point.x,point.y,{steps:9});
  await page.mouse.up();
};
const waitForStreets=length=>page.waitForFunction(({key,length})=>
  (JSON.parse(localStorage.getItem(key)).urbanStreets?.length??0)===length,{key:saveKey,length},{timeout:8000});
const countStone=state=>state.pieces.filter(piece=>piece.kind==="stone"&&!piece.surface).length;

try{
  await page.goto(root);
  await ready();
  await editor();
  await button("Rua").click();
  const street=page.getByRole("region",{name:"Traçado de rua"});
  await street.getByRole("combobox",{name:"Material"}).selectOption("stone");
  const before=await saved();
  const route=await page.evaluate(async state=>{
    const valley=await import("/prototype/valley.ts");
    const {campaignPlaces}=await import("/prototype/foundation.ts");
    const {curveLots}=await import("/prototype/urbanCurves.ts");
    const {planUrbanEdit}=await import("/prototype/urbanEditor.ts");
    const places=campaignPlaces(state.campaign.foundations);
    const camera=valley.focus(places[0].center,.82);
    const screen=point=>{
      const pos=valley.project(point.x,point.y);
      return {x:innerWidth*.5+(pos.x-camera.x)*camera.zoom,y:innerHeight*.5+(pos.y-camera.y)*camera.zoom};
    };
    const clear=points=>points.map(screen).every(p=>document.elementFromPoint(p.x,p.y)?.hasAttribute("data-map25d"));
    return valley.withValleyGeography(state.valleySeed,()=>{
      for(let y=11;y<23;y++)for(let x=8;x<22;x++){
        const a=[{x:x+.5,y:y+.5},{x:x+1.5,y:y+1.25},{x:x+3.5,y:y+.5}];
        const b=[{x:x+2.5,y:y-1.5},{x:x+2.7,y:y+.6},{x:x+2.5,y:y+2.5}];
        const patio=[{x:x+.5,y:y+.5},{x:x+1.5,y:y+1.5}];
        if(!clear(a)||!clear(b)||!clear(patio))continue;
        const first=planUrbanEdit("street","paint","stone",curveLots(a),state.pieces,state.roads,places);
        if(first.error)continue;
        const cross=planUrbanEdit("street","paint","stone",curveLots(b),first.pieces,state.roads,places);
        if(cross.error||cross.cost.materials===curveLots(b).length)continue;
        return {a:a.map(screen),b:b.map(screen),patio:patio.map(screen),blocked:[{x:15.5,y:14.5},{x:16.5,y:14.5}].map(screen)};
      }
    });
  },before);
  assert.ok(route,"A capital deve oferecer dois caminhos livres que se cruzam.");
  await clickAt(route.a);
  await button("Aplicar trecho").click();
  await waitForStreets(1);
  const first=await saved();
  const firstTiles=countStone(first)-countStone(before);
  assert.ok(firstTiles>0);
  assert.ok(Math.abs((before.campaign.stock.materials-first.campaign.stock.materials)-firstTiles)<.12);
  await button("Desenhar ao arrastar").click();
  await draw(route.b);
  await button("Aplicar trecho").click();
  await waitForStreets(2);
  const second=await saved();
  const crossingTiles=second.urbanStreets[1].lots.filter(b=>
    first.urbanStreets[0].lots.some(a=>a.x===b.x&&a.y===b.y)).length;
  const newTiles=countStone(second)-countStone(first);
  assert.ok(crossingTiles>0);
  assert.equal(second.urbanStreets[1].lots.length,newTiles+crossingTiles);
  assert.ok(Math.abs((first.campaign.stock.materials-second.campaign.stock.materials)-newTiles)<.12);
  await page.screenshot({path:"reports/kw-25d-ruas-cruzamento.png"});
  await page.reload();
  await ready();
  assert.deepEqual((await saved()).urbanStreets,second.urbanStreets);
  await editor();
  await button("Desfazer").click();
  await waitForStreets(1);
  assert.deepEqual((await saved()).pieces,first.pieces);
  assert.ok(Math.abs((await saved()).campaign.stock.materials-first.campaign.stock.materials)<.12);
  assert.equal(await button("Desfazer").isDisabled(),true);
  await page.reload();
  await ready();
  assert.deepEqual((await saved()).urbanStreets,first.urbanStreets);
  await editor();
  await button("Rua").click();
  await street.getByRole("combobox",{name:"Material"}).selectOption("stone");
  const beforeBlocked=await saved();
  await clickAt(route.blocked);
  await street.getByText("Este espaço já está ocupado.").waitFor();
  assert.equal(await button("Aplicar trecho").isDisabled(),true);
  assert.deepEqual((await saved()).pieces,beforeBlocked.pieces);
  assert.deepEqual((await saved()).urbanStreets,beforeBlocked.urbanStreets);
  await button("Pavimento").click();
  await button("Marcar ao arrastar").click();
  await draw(route.patio);
  await button("Aplicar trecho").click();
  await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).pieces.some(piece=>piece.surface),saveKey);
  const patio=await saved();
  assert.equal(patio.pieces.filter(piece=>piece.surface).length,4);
  assert.deepEqual(patio.urbanStreets,first.urbanStreets);
  await page.screenshot({path:"reports/kw-25d-patio-e-caminhos.png"});
  await button("Rua").click();
  await button("Apagar trecho").click();
  await clickAt(route.a);
  await button("Aplicar trecho").click();
  await waitForStreets(0);
  await button("Desfazer").click();
  await waitForStreets(1);
  assert.deepEqual((await saved()).pieces,patio.pieces);
  assert.deepEqual((await saved()).urbanStreets,first.urbanStreets);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({firstTiles,crossingTiles,newTiles,patioTiles:4,blocked:true,erase:true,undo:true,reload:true}));
}finally{
  await browser.close();
}
