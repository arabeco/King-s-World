import assert from "node:assert/strict";
import {mkdir,readFile,writeFile} from "node:fs/promises";
import {chromium} from "playwright";

const root=process.argv[2]??"http://127.0.0.1:6197";
const sources="native-app/prototype/playtest-capital";
const capturesOnly=process.argv.includes("--capturas");
const folder=process.env.KW_CAPTURES_DIR ??
  (capturesOnly?"reports/kw-25d-capital-contemplacao":"reports/kw-25d-capital-maturidade");
const levels=["rustic","prosperous","noble","royal","imperial"];
const original=JSON.parse(await readFile(sources+"/eixos-90.json","utf8"));
await mkdir(folder,{recursive:true});
const browser=await chromium.launch({channel:"chromium"});
try{
  const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:"reduce"});
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  const ready=()=>page.waitForFunction(()=>window.__valeRenderAudit?.camera&&
    document.querySelector("canvas[data-map25d]")&&!document.querySelector(".valley-opening"));
  await page.goto(root+"/campanha-25d.html?playtest=imperial&perfil=1");
  await ready();
  const results=[];
  if(!capturesOnly)for(const rank of levels){
    const fixture=await page.evaluate(async ({original,rank})=>{
      const {refinishBuilding}=await import("/prototype/architecture.ts");
      const {capacities,realmEconomy}=await import("/prototype/campaign.ts");
      const {campaignPlaces}=await import("/prototype/foundation.ts");
      const {supportsLuxury,withValleyGeography}=await import("/prototype/valley.ts");
      const {loadArt,pieceArtKey}=await import("/prototype/landscape.ts");
      const {campaignSpriteSet}=await import("/prototype/campaignPainted.ts");
      const art=await loadArt();
      return withValleyGeography(original.valleySeed,()=>{
        const places=campaignPlaces(original.campaign.foundations);
        const architecture={preferences:{capital:rank}};
        const historic=piece=>piece.kind!=="citadel"&&((piece.x<=12&&piece.y>=17&&piece.y<=23)||
          (piece.y>=21&&["crop","orchard","house","granary","forge"].includes(piece.kind)));
        let pieces=original.pieces.map(piece=>supportsLuxury(piece.kind)?{...piece,luxury:"rustic"}:piece);
        const budget={food:8000,materials:24000,gold:24000};
        let campaign={...original.campaign,rank:"imperial",stock:budget};
        let works=0,retained=0,imperialArt=0;
        pieces.forEach((piece,index)=>{
          if(!supportsLuxury(piece.kind))return;
          const target=rank==="imperial"&&historic(piece)?original.pieces[index].luxury??"rustic":rank;
          if(rank==="imperial"&&target!=="imperial")retained++;
          if(target==="rustic")return;
          const next=refinishBuilding(pieces,piece,target,campaign);
          if(!next)throw new Error("Acabamento recusado "+piece.kind);
          ({pieces,campaign}=next);
          works++;
        });
        const count=pieces.filter(piece=>piece.luxury===rank).length;
        for(const piece of pieces){
          const set=campaignSpriteSet(piece);
          if(piece.luxury==="imperial"&&(set?set.luxury==="imperial":pieceArtKey(piece,art)?.includes("imperial")))imperialArt++;
        }
        const state={...original,pieces,architecture,campaign:{...campaign,
          stock:capacities(realmEconomy({...original,pieces,places}))}};
        return {state,count,works,retained,imperialArt,cost:{materials:budget.materials-campaign.stock.materials,gold:budget.gold-campaign.stock.gold}};
      });
    },{original,rank});
    const {state,...stats}=fixture;
    const layout=pieces=>pieces.map(({luxury,...piece})=>piece);
    assert.deepEqual(layout(state.pieces),layout(original.pieces));
    assert.deepEqual(state.urbanStreets,original.urbanStreets);
    assert.deepEqual(state.roads,original.roads);
    assert.equal(state.pieces.find(piece=>piece.kind==="citadel")?.luxury,rank);
    if(rank==="imperial")assert.ok(stats.imperialArt>0&&stats.retained>0);
    await writeFile(sources+"/luxo-"+rank+".json",JSON.stringify(state)+"\n");
    results.push({rank,...stats});
  }
  const gallery=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:"reduce"});
  gallery.on("pageerror",error=>errors.push(error.message));
  await gallery.goto(root+"/playtest.html");
  assert.equal(await gallery.getByRole("navigation",{name:"Capital nos cinco patamares"}).getByRole("link").count(),5);
  const frames=new Set();
  for(const rank of levels){
    await page.goto(root+"/campanha-25d.html?playtest=imperial&ocupacao=90&estilo="+rank+"&perfil=1");
    await ready();
    const key="kw:vale-campanha-25d:v1:capital-luxo-"+rank;
    const state=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
    const fixture=JSON.parse(await readFile(sources+"/luxo-"+rank+".json","utf8"));
    assert.deepEqual(state.pieces,fixture.pieces);
    await page.getByRole("button",{name:"Contemplar",exact:true}).click();
    await page.evaluate(async ()=>{
      const {project}=await import("/prototype/valley.ts");
      const camera={...project(17.6,14.8),zoom:.76};
      camera.y-=103;
      window.__valeRenderAudit.camera(camera);
    });
    await page.waitForLoadState("networkidle");
    await page.waitForFunction(()=>performance.now()-window.__valeRenderAudit?.frames.at(-1)?.at>500);
    const canvas=page.locator("canvas[data-map25d]");
    const pixels=await canvas.screenshot({path:folder+"/"+rank+".png"});
    const frame=pixels.toString("base64");
    assert.ok(!frames.has(frame));
    frames.add(frame);
  }
  assert.deepEqual(errors,[]);
  if(!capturesOnly)await writeFile(folder+"/validacao.json",JSON.stringify(results,null,2));
  console.log(JSON.stringify(capturesOnly?{captures:frames.size,sameLayout:true}:results));
}finally{await browser.close();}
