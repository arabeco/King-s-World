import assert from "node:assert/strict";
import { chromium } from "playwright";

const browser=await chromium.launch({channel:"chromium"});
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[],engine=[];
page.on("pageerror",error=>errors.push(error.message));
page.on("request",request=>{if(/\.pck|\.wasm|campanha-render\.html/.test(request.url()))engine.push(request.url());});
const root=process.argv[2]??"http://127.0.0.1:5174";
const key="kw:vale-campanha-25d:v1:novo";
const storage=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
const visible=async()=>{
  await page.locator("canvas[data-map25d]").waitFor({timeout:25000});
  await page.locator(".valley-opening").waitFor({state:"hidden",timeout:25000});
};
try{
  await page.goto(root+"/playtest.html");
  await page.getByRole("link",{name:/Novo reinado/}).click();
  await visible();
  const before=await storage();
  await page.getByRole("button",{name:"Construir",exact:true}).click();
  await page.getByRole("button",{name:/^Casa\b/}).first().click();
  const house=await page.evaluate(async saved=>{
    const valley=await import("/prototype/valley.ts");
    const cities=await import("/prototype/cities.ts");
    const {campaignPlaces}=await import("/prototype/foundation.ts");
    const places=campaignPlaces(saved.campaign.foundations);
    const camera=valley.focus(places[0].center,Math.max(.29,Math.min(.82,innerWidth/1400,innerHeight/950)));
    return valley.withValleyGeography(saved.valleySeed,()=>{
      for(let y=10;y<23;y++)for(let x=10;x<25;x++){
        if(x===16&&y===15)continue;
        const piece={x:x+.125,y:y+.125,kind:"house",facing:0};
        if(cities.territoryError(piece,saved.pieces,places))continue;
        const projected=valley.project(piece.x+.5,piece.y+.5);
        const screen={x:innerWidth/2+(projected.x-camera.x)*camera.zoom,y:innerHeight/2+(projected.y-camera.y)*camera.zoom};
        if(screen.x>480&&screen.x<975&&screen.y>220&&screen.y<655&&document.elementFromPoint(screen.x,screen.y)?.hasAttribute("data-map25d"))
          return {piece,screen};
      }
    });
  },before);
  assert.ok(house,"O cenário deve oferecer um lote livre fracionário");
  await page.mouse.move(house.screen.x,house.screen.y);
  await page.getByRole("button",{name:"Girar prévia",exact:true}).click();
  await page.mouse.click(house.screen.x,house.screen.y);
  await page.waitForFunction(({key,count})=>JSON.parse(localStorage.getItem(key)).pieces.length===count+1,{key,count:before.pieces.length});
  const after=await storage();
  assert.equal(after.pieces.at(-1).kind,"house");
  assert.equal(after.pieces.at(-1).facing,1);
  assert.equal(after.pieces.at(-1).x,house.piece.x);
  assert.equal(after.pieces.at(-1).y,house.piece.y);
  assert.ok(after.campaign.stock.materials<before.campaign.stock.materials);
  await page.getByRole("button",{name:"Selecionar",exact:true}).click();
  await page.getByRole("button",{name:"Selecionar pelo solo",exact:true}).click();
  const destination=await page.evaluate(async ({after,house})=>{
    const valley=await import("/prototype/valley.ts");
    const {territoryError}=await import("/prototype/cities.ts");
    const {campaignPlaces}=await import("/prototype/foundation.ts");
    const places=campaignPlaces(after.campaign.foundations);
    const zoom=Math.max(.29,Math.min(.82,innerWidth/1400,innerHeight/950));
    return valley.withValleyGeography(after.valleySeed,()=>{
      for(const [dx,dy] of [[.375,0],[0,.375],[-.375,0],[0,-.375],[.625,.625]]){
        const piece={...house.piece,x:house.piece.x+dx,y:house.piece.y+dy};
        if(territoryError(piece,after.pieces.slice(0,-1),places))continue;
        const delta=valley.project(dx,dy);
        return {piece,screen:{x:house.screen.x+delta.x*zoom,y:house.screen.y+delta.y*zoom}};
      }
    });
  },{after,house});
  assert.ok(destination,"O cenário deve aceitar pelo menos um pequeno ajuste por arraste");
  await page.mouse.move(house.screen.x,house.screen.y);
  await page.mouse.down();
  await page.mouse.move(destination.screen.x,destination.screen.y,{steps:6});
  await page.screenshot({path:"reports/kw-25d-arraste-campanha.png"});
  await page.mouse.up();
  await page.waitForFunction(({key,piece})=>{
    const moved=JSON.parse(localStorage.getItem(key)).pieces.at(-1);
    return moved.x===piece.x&&moved.y===piece.y;
  },{key,piece:destination.piece});
  assert.equal((await storage()).pieces.length,after.pieces.length);
  assert.ok((await storage()).campaign.stock.materials>=after.campaign.stock.materials-.01);
  await page.getByRole("button",{name:"Desfazer",exact:true}).click();
  await page.waitForFunction(({key,piece})=>{
    const restored=JSON.parse(localStorage.getItem(key)).pieces.at(-1);
    return restored.x===piece.x&&restored.y===piece.y;
  },{key,piece:house.piece});
  await page.reload();
  await visible();
  assert.equal((await storage()).pieces.length,after.pieces.length);
  assert.equal((await storage()).pieces.at(-1).x,house.piece.x);
  assert.equal((await storage()).pieces.at(-1).y,house.piece.y);
  await page.getByRole("button",{name:"Conselho",exact:true}).click();
  await page.getByText("Conselho do Reinado",{exact:false}).first().waitFor({timeout:6000});
  await page.reload();
  await visible();
  await page.getByRole("button",{name:"Construir",exact:true}).click();
  await page.getByRole("button",{name:"Terreno",exact:true}).click();
  await page.getByRole("button",{name:/^Carvalho\b/}).click();
  const planting=await page.evaluate(async state=>{
    const valley=await import("/prototype/valley.ts");
    const {territoryError}=await import("/prototype/cities.ts");
    const {campaignPlaces}=await import("/prototype/foundation.ts");
    const places=campaignPlaces(state.campaign.foundations),cam=valley.focus(places[0].center,.82);
    return valley.withValleyGeography(state.valleySeed,()=>{
      for(let y=12;y<23;y++)for(let x=10;x<23;x++){
        const piece={x:x+.25,y:y+.125,kind:"tree",facing:0};
        if(territoryError(piece,state.pieces,places))continue;
        const p=valley.project(piece.x+.5,piece.y+.5);
        const point={x:innerWidth*.5+(p.x-cam.x)*cam.zoom,y:innerHeight*.5+(p.y-cam.y)*cam.zoom};
        if(document.elementFromPoint(point.x,point.y)?.hasAttribute("data-map25d"))return {piece,point};
      }
    });
  },await storage());
  assert.ok(planting);
  await page.mouse.click(planting.point.x,planting.point.y);
  await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).pieces.at(-1)?.kind==="tree",key);
  const tree=(await storage()).pieces.at(-1);
  assert.equal(tree.x,planting.piece.x);
  assert.equal(tree.y,planting.piece.y);
  await page.reload();
  await visible();
  assert.deepEqual((await storage()).pieces.at(-1),tree);
  await page.goto(root+"/campanha-25d.html?playtest=imperial&perfil=1");
  await visible();
  await page.waitForLoadState("networkidle");
  await page.waitForFunction(()=>performance.now()-window.__valeRenderAudit.frames.at(-1)?.at>900);
  const idleStart=await page.evaluate(()=>window.__valeRenderAudit.frames.length);
  await page.waitForTimeout(650);
  const idleFrames=await page.evaluate(n=>window.__valeRenderAudit.frames.length-n,idleStart);
  assert.equal(idleFrames,0);
  await page.screenshot({path:"reports/kw-campanha-artesanal-imperial.png"});
  await page.goto(root+"/campanha-25d.html?playtest=largo");
  await visible();
  await page.waitForLoadState("networkidle");
  await page.getByRole("button",{name:"Contemplar",exact:true}).click();
  await page.screenshot({path:"reports/kw-campanha-artesanal-largo.png"});
  await page.getByRole("button",{name:"Mostrar interface",exact:true}).click();
  await page.getByRole("button",{name:"Construir",exact:true}).click();
  await page.getByRole("button",{name:"Fechar catálogo",exact:true}).click();
  await page.getByRole("button",{name:"Selecionar pelo solo",exact:true}).click();
  const largoKey="kw:vale-campanha-25d:v1:largo";
  const readLargo=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),largoKey);
  const initialLargo=await readLargo();
  const tavern=initialLargo.pieces.find(piece=>piece.kind==="tavern");
  assert.ok(tavern);
  const editing=await page.evaluate(async ({tavern,layout})=>{
    const {focus,project,withValleyGeography}=await import("/prototype/valley.ts");
    const {largoCenter}=await import("/prototype/largoDoVale.ts");
    const {territoryError}=await import("/prototype/cities.ts");
    const {campaignPlaces}=await import("/prototype/foundation.ts");
    const cities=campaignPlaces(layout.campaign.foundations);
    const cam=focus(largoCenter,Math.max(.65,Math.min(1.75,innerWidth/890,innerHeight/510)));
    const screen=piece=>{
      const p=project(piece.x+.5,piece.y+.5);
      return {x:innerWidth*.5+(p.x-cam.x)*cam.zoom,y:innerHeight*.5+(p.y-cam.y)*cam.zoom};
    };
    return withValleyGeography(layout.valleySeed,()=>{
      for(let distance=1;distance<=6;distance++){
        for(let dy=-distance;dy<=distance;dy++)for(let dx=-distance;dx<=distance;dx++){
          if(Math.max(Math.abs(dx),Math.abs(dy))!==distance)continue;
          const candidate={...tavern,x:tavern.x+dx+.125,y:tavern.y+dy+.125,facing:1,turn:1};
          if(territoryError(candidate,layout.pieces,cities))continue;
          const point=screen(candidate);
          if(document.elementFromPoint(point.x,point.y)?.hasAttribute("data-map25d"))
            return {original:screen(tavern),duplicate:point,piece:candidate};
        }
      }
    });
  },{tavern,layout:initialLargo});
  assert.ok(editing);
  await page.mouse.click(editing.original.x,editing.original.y);
  const rotate=page.getByRole("button",{name:"Girar",exact:true});
  for(const turn of [1,2,3,0,1]){
    await rotate.click();
    await page.waitForFunction(({key,turn})=>JSON.parse(localStorage.getItem(key)).pieces.find(piece=>piece.kind==="tavern")?.turn===turn,
      {key:largoKey,turn});
  }
  await page.getByRole("button",{name:"Duplicar",exact:true}).click();
  await page.mouse.click(editing.original.x,editing.original.y);
  assert.equal((await readLargo()).pieces.filter(piece=>piece.kind==="tavern").length,1);
  await page.mouse.click(editing.duplicate.x,editing.duplicate.y);
  await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).pieces.filter(piece=>piece.kind==="tavern").length===2,largoKey);
  const duplicate=(await readLargo()).pieces.at(-1);
  assert.equal(duplicate.turn,1);
  assert.equal(duplicate.x,editing.piece.x);
  assert.equal(duplicate.y,editing.piece.y);
  assert.ok((await readLargo()).campaign.stock.materials<initialLargo.campaign.stock.materials);
  assert.deepEqual(engine,[]);
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({house:house.piece,dragged:destination.piece,undone:true,saved:true,tree:[tree.x,tree.y],godotRequests:engine.length,idleFrames,
    tavernTurns:[1,2,3,0,1],duplicate:[duplicate.x,duplicate.y,duplicate.turn]}));
}finally{await browser.close();}
