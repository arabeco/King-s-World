import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { chromium } from "playwright";

const origin=process.argv.slice(2).find(arg=>!arg.startsWith("--"))??"http://127.0.0.1:6206";
const folder="reports/kw-25d-candidata/construcao-rapida";
const key="kw:vale-campanha-25d:v1:vale-ampliado";
const fixture=JSON.parse(await readFile("reports/kw-25d-consolidacao-final/reinado-imperial.json","utf8"));
await mkdir(folder,{recursive:true});
const browser=await chromium.launch({channel:"chromium"});
try{
  const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,reducedMotion:"reduce"});
  await page.route("**/*",route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
  const errors=[];
  page.on("pageerror",error=>errors.push(error.message));
  await page.clock.setFixedTime(new Date(fixture.campaign.settledAt));
  const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  const button=(name,scope=page)=>scope.getByRole("button",{name,exact:true});
  const crown=page.getByRole("dialog",{name:"Reinado",exact:true});
  const choice=page.locator("dialog.reign-construction-choice");
  const placement=page.getByRole("region",{name:"Posicionamento",exact:true});
  await page.goto(origin+"/reinado.html");
  await page.getByRole("link",{name:/Começar um reinado/}).tap();
  await button("Construir a primeira casa",crown).tap();
  const start=await read();
  await choice.getByRole("img",{name:"12 materiais",exact:true}).waitFor();
  await choice.getByRole("img",{name:"+4 vagas",exact:true}).waitFor();
  await page.screenshot({path:folder+"/escolha-coroa.png"});
  await button("Ver",choice).tap();
  const about=page.getByRole("dialog",{name:"Sobre Casa rural"});
  await about.getByText(/Melhorias acrescentam uma vaga/).waitFor();
  await page.keyboard.press("Escape");
  await choice.waitFor();
  await button("Posicionar manualmente",choice).tap();
  await button("Cancelar posicionamento",placement).tap();
  await button("Construir a primeira casa",crown).tap();
  assert.deepEqual((await read()).campaign.stock,start.campaign.stock);
  await button("Construir rapidamente",choice).evaluate(el=>{el.click();el.click();});
  await crown.getByRole("status").getByRole("img",{name:"+4 vagas",exact:true}).waitFor();
  const built=await read();
  assert.equal(await crown.locator('[data-stock="materials"] b').innerText(),"78");
  assert.equal(await crown.locator(".housing-link").innerText(),"8/16");
  assert.equal(built.pieces.filter(x=>x.kind==="house").length,start.pieces.filter(x=>x.kind==="house").length+1);
  assert.equal(start.campaign.stock.materials-built.campaign.stock.materials,12);
  assert.equal(built.campaign.stock.gold,start.campaign.stock.gold);
  await page.screenshot({path:folder+"/coroa-obra-pronta.png"});
  await button("Desfazer construção",crown).tap();
  await button("Construir a primeira casa",crown).waitFor();
  const undone=await read();
  assert.equal(await crown.locator('[data-stock="materials"] b').innerText(),"90");
  assert.equal(await crown.locator(".housing-link").innerText(),"8/12");
  assert.deepEqual(undone.pieces,start.pieces);
  assert.deepEqual(undone.campaign.stock,start.campaign.stock);

  await button("Construir a primeira casa",crown).tap();
  await button("Construir rapidamente",choice).click();
  await button("Ver no mapa",crown).tap();
  const building=page.getByRole("region",{name:"Peça selecionada",exact:true});
  await building.getByRole("heading",{name:"Casa rural",exact:true}).waitFor();
  await page.screenshot({path:folder+"/selecionada.png"});
  await button("Ver",building).tap();
  await button("Fechar detalhes",about).tap();
  const priorRotation=await read();
  await button("Girar",building).tap();
  await page.waitForFunction(({key,previous})=>{
    const json=JSON.parse(localStorage.getItem(key));
    const last=json.pieces.at(-1);
    return last.kind==="house"&&last.turn!==previous;
  },{key,previous:priorRotation.pieces.at(-1).turn});
  const rotated=await read();
  assert.deepEqual(rotated.campaign.stock,priorRotation.campaign.stock);

  await button("Mover",building).tap();
  const canvas=page.locator("canvas[data-map25d]");
  await canvas.waitFor();
  const position=button("Posicionar",placement);
  await page.screenshot({path:folder+"/mover.png"});
  assert.equal(await position.isDisabled(),true);
  await page.touchscreen.tap(360,158);
  await button("Cancelar posicionamento",placement).tap();
  assert.deepEqual((await read()).pieces,rotated.pieces);
  await button("Mover",building).tap();
  const old=rotated.pieces.at(-1);
  for(const [x,y] of [135,160,185,210,235,260].flatMap(y=>[370,397,424,451,478,505].map(x=>[x,y]))){
    if(!await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.matches("canvas[data-map25d]"),{x,y}))continue;
    await page.touchscreen.tap(x,y);
    if(!await position.isEnabled())continue;
    await position.tap();
    const moved=await read();
    const last=moved.pieces.at(-1);
    if(last.x!==old.x||last.y!==old.y){
      assert.deepEqual(moved.campaign.stock,rotated.campaign.stock);
      break;
    }
    await button("Mover",building).tap();
  }
  const moved=await read();
  assert.notDeepEqual([moved.pieces.at(-1).x,moved.pieces.at(-1).y],[old.x,old.y]);
  await page.goto(origin+"/reinado.html");
  await page.getByRole("link",{name:/Continuar meu reinado/}).tap();
  await crown.waitFor();
  assert.deepEqual((await read()).pieces,moved.pieces);

  await button("Explorar meu reino",crown).tap();
  await button("Construir").tap();
  const catalog=page.getByRole("dialog",{name:"Catálogo",exact:true});
  await catalog.getByRole("button",{name:/^Casa rural/}).tap();
  await button("Construir Casa rural",catalog).tap();
  await choice.getByRole("img",{name:"12 materiais",exact:true}).waitFor();
  await button("Posicionar manualmente",choice).tap();
  await placement.getByRole("img",{name:"+4 vagas",exact:true}).waitFor();
  await page.screenshot({path:folder+"/posicionar.png"});
  await page.mouse.click(370,163);
  await page.screenshot({path:folder+"/lote.png"});
  await button("Cancelar posicionamento",placement).tap();
  await button("Construir Casa rural",catalog).tap();
  await button("Posicionar manualmente",choice).tap();
  assert.deepEqual((await read()).campaign.stock,moved.campaign.stock);
  for(const [x,y] of [130,155,180,205,230,255].flatMap(y=>[345,375,405,435,465,495,525].map(x=>[x,y]))){
    if(!await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.matches("canvas[data-map25d]"),{x,y}))continue;
    await page.touchscreen.tap(x,y);
    if(!await position.isEnabled())continue;
    await position.tap();
    break;
  }
  await placement.waitFor({state:"hidden"});
  const manual=await read();
  assert.equal(moved.campaign.stock.materials-manual.campaign.stock.materials,12);
  assert.equal(manual.pieces.filter(x=>x.kind==="house").length,moved.pieces.filter(x=>x.kind==="house").length+1);

  const fullPath=process.argv.find(arg=>arg.startsWith("--fixture="))?.slice("--fixture=".length);
  if(fullPath){
    const full=JSON.parse(await readFile(fullPath,"utf8"));
    const dense=await browser.newPage({viewport:{width:667,height:375},isMobile:true,hasTouch:true,reducedMotion:"reduce"});
    dense.on("pageerror",error=>errors.push(error.message));
    await dense.clock.setFixedTime(new Date(full.campaign.settledAt));
    await dense.addInitScript(({key,full})=>localStorage.setItem(key,JSON.stringify(full)),{key,full});
    await dense.goto(origin+"/reinado.html");
    await dense.getByRole("link",{name:/Continuar meu reinado/}).tap();
    const denseCrown=dense.getByRole("dialog",{name:"Reinado",exact:true});
    await button("Infraestrutura",denseCrown).tap();
    await button("Visitar Capital",denseCrown).tap();
    await dense.getByRole("region",{name:"Cidade selecionada",exact:true}).getByRole("heading",{name:"Capital",exact:true}).waitFor();
    await button("Construir na cidade",dense.getByRole("region",{name:"Cidade selecionada",exact:true})).tap();
    await button("Construir Casa rural",dense.getByRole("dialog",{name:"Catálogo",exact:true})).tap();
    const denseChoice=dense.locator("dialog.reign-construction-choice");
    const denseBefore=await dense.evaluate(key=>localStorage.getItem(key),key);
    await button("Construir rapidamente",denseChoice).tap();
    await denseChoice.getByRole("alert").getByText(/Não encontrei um lote adequado/).waitFor();
    assert.equal(await dense.evaluate(key=>localStorage.getItem(key),key),denseBefore);
    await dense.screenshot({path:folder+"/sem-lote.png"});
    await button("Posicionar manualmente",denseChoice).tap();
    await dense.getByRole("region",{name:"Posicionamento",exact:true}).waitFor();
    assert.equal(await dense.evaluate(key=>localStorage.getItem(key),key),denseBefore);
  }
  assert.deepEqual(errors,[]);
  console.log("PASS · Coroa, custo igual, clique duplo, desfazer, giro e movimento gratuitos, recarga e alternativa manual");
}finally{
  await browser.close();
}
