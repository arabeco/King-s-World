import assert from "node:assert/strict";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright";

const origin=process.argv[2]??"http://127.0.0.1:6206";
const output="reports/kw-25d-candidata/construcao-rapida";
const key="kw:vale-campanha-25d:v1:vale-ampliado";
const fixture=JSON.parse(await readFile("reports/kw-25d-consolidacao-final/reinado-imperial.json","utf8"));
const {outputFiles}=await build({
  stdin:{contents:["foundation","campaign","territorialRoads","cities","valley"].map(name=>
    'export * from "./native-app/prototype/'+name+'";').join("\n"),resolveDir:fileURLToPath(new URL("../",import.meta.url))},
  bundle:true,write:false,platform:"node",format:"esm",
});
const game=await import("data:text/javascript;base64,"+Buffer.from(outputFiles[0].text).toString("base64"));
fixture.campaign.stock={food:500,materials:2500,gold:2500};
await mkdir(output,{recursive:true});
const browser=await chromium.launch({channel:"chromium"});
try{
  const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,reducedMotion:"reduce"});
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  await page.route("**/*",route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  await page.clock.setFixedTime(new Date(fixture.campaign.settledAt));
  await page.addInitScript(({key,fixture})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(fixture));},{key,fixture});
  const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  const button=(name,scope=page)=>scope.getByRole("button",{name,exact:true});
  const crown=page.getByRole("dialog",{name:"Reinado",exact:true});
  const catalog=page.getByRole("region",{name:"Catálogo",exact:true});
  const choice=page.locator("dialog.reign-construction-choice");
  await page.goto(origin+"/reinado.html");
  await page.getByRole("link",{name:/Continuar meu reinado/}).tap();
  await button("Construir casa",crown).tap();
  const beforeCrown=await read();
  await button("Construir rapidamente",choice).tap();
  await button("Desfazer construção",crown).waitFor();
  assert.ok(await crown.isVisible());
  const afterCrown=await read();
  assert.equal(beforeCrown.campaign.stock.materials-afterCrown.campaign.stock.materials,12);
  await button("Desfazer construção",crown).tap();
  await button("Construir casa",crown).waitFor();
  assert.deepEqual((await read()).campaign.stock,beforeCrown.campaign.stock);
  await button("Explorar meu reino",crown).tap();
  const sequence=[
    ...Array(10).fill(["Vida diária","Casa rural","house"]),
    ...Array(5).fill(["Economia","Mercado","market"]),
    ...Array(5).fill(["Economia","Moinho","mill"]),
    ...Array(5).fill(["Vida diária","Enfermaria","infirmary"]),
    ...Array(10).fill(["Vida diária","Casa urbana","townhouse"]),
    ...Array(5).fill(["Economia","Forja","forge"]),
    ...Array(5).fill(["Economia","Banca de mercado","stall"]),
    ...Array(5).fill(["Cultura e beleza","Biblioteca","library"]),
  ];
  const built=[],latencies=[],stages=[];
  for(const [i,[category,label,kind]] of sequence.entries()){
    await button("Construir").tap();
    await button(category,catalog).tap();
    await catalog.getByRole("button",{name:new RegExp("^"+label+"(?: |$)","i")}).first().tap();
    const next=await button("Construir rapidamente",choice).evaluate(async (el,key)=>{
      const initial=JSON.parse(localStorage.getItem(key));
      const before=performance.now();
      el.click();
      el.click();
      while(performance.now()-before<2500){
        await new Promise(requestAnimationFrame);
        const latest=JSON.parse(localStorage.getItem(key));
        if(latest.campaign.stock.materials<initial.campaign.stock.materials)
          return {ms:performance.now()-before,initial:initial.campaign.stock,stock:latest.campaign.stock,piece:latest.pieces.at(-1)};
        if(document.querySelector(".reign-construction-error"))
          return {error:document.querySelector(".reign-construction-error").textContent};
      }
      return {error:"A cobrança não apareceu no save."};
    },key);
    assert.ok(!next.error,"Obra "+(i+1)+" "+label+" · "+next.error);
    assert.equal(next.piece.kind,kind);
    assert.equal(next.initial.materials-next.stock.materials,game.buildingCosts[kind].materials);
    assert.equal(next.initial.gold-next.stock.gold,game.buildingCosts[kind].gold);
    assert.equal(await crown.isVisible(),false);
    await choice.waitFor({state:"hidden"});
    built.push(next.piece);
    latencies.push(next.ms);
    if([10,25,50].includes(i+1)){
      const state=await read();
      assert.deepEqual(state.roads,fixture.roads);
      assert.deepEqual(state.campaign.foundations,fixture.campaign.foundations);
      assert.equal(state.pieces.filter(piece=>!piece.natural).length,fixture.pieces.filter(piece=>!piece.natural).length+i+1);
      for(const action of ["Afastar","Afastar"])await button(action).tap();
      await page.screenshot({path:output+"/bairro-"+(i+1)+".png"});
      stages.push({count:i+1,stock:state.campaign.stock});
    }
  }
  const final=await read();
  const geometry=game.withValleyGeography(final.valleySeed,()=>{
    const places=game.campaignPlaces(final.campaign.foundations),city=places[0];
    assert.equal(game.territoryArea(city),440);
    const roads=final.pieces.filter(p=>game.isRoad(p.kind)&&game.contains(city.bounds,p));
    const anchors=game.roadAnchors(final.pieces,places),baseAnchors=game.roadAnchors(fixture.pieces,places);
    for(const road of final.roads){
      if(!game.roadError(road,fixture.pieces,baseAnchors,places))assert.equal(game.roadError(road,final.pieces,anchors,places),"");
    }
    const distances=built.map(p=>{
      assert.equal(game.territoryError(p,final.pieces.filter(other=>!(other.x===p.x&&other.y===p.y&&other.kind===p.kind)),places),"");
      const occupied=game.footprint(p), cx=p.x+occupied.x/2,cy=p.y+occupied.y/2;
      assert.ok(game.cellsOf(p).every(cell=>game.contains(city.bounds,cell)));
      const vectors=[[0,1],[1,0],[0,-1],[-1,0]];
      const [dx,dy]=vectors[p.turn??p.facing];
      const nearest=roads.toSorted((a,b)=>Math.hypot(a.x+.5-cx,a.y+.5-cy)-Math.hypot(b.x+.5-cx,b.y+.5-cy))[0];
      const direct=Math.hypot(nearest.x+.5-cx,nearest.y+.5-cy);
      const facingNearest=(nearest.x+.5-cx)*dx+(nearest.y+.5-cy)*dy>0;
      return {direct,facingNearest};
    });
    const houses=built.slice(0,10);
    const isolated=houses.filter(p=>!houses.some(q=>q!==p&&Math.hypot(p.x-q.x,p.y-q.y)<=3)).length;
    assert.equal(isolated,0);
    return {firstHousesAlongRoad:distances.slice(0,10).filter(p=>p.direct<=2.5).length,
      firstHousesFacingNearest:distances.slice(0,10).filter(p=>p.facingNearest).length,
      maxDistance:Math.max(...distances.map(p=>p.direct)),facingNearest:distances.filter(p=>p.facingNearest).length};
  });
  await page.reload();
  await page.locator(".valley-opening").waitFor({state:"hidden"});
  const restored=await read();
  assert.deepEqual(restored.pieces,final.pieces);
  assert.deepEqual(restored.campaign.stock,final.campaign.stock);
  assert.deepEqual(errors,[]);
  const p95=latencies.toSorted((a,b)=>a-b)[Math.ceil(latencies.length*.95)-1];
  const report={stages,builds:built.length,geometry,p95Ms:Math.round(p95),maxMs:Math.round(Math.max(...latencies)),
    browser:browser.version(),viewport:[844,390]};
  await writeFile(output+"/bairros.json",JSON.stringify(report,null,2));
  console.log(JSON.stringify(report));
}finally{
  await browser.close();
}
