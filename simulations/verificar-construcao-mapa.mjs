import assert from "node:assert/strict";
import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
const origin=process.argv[2]??"http://127.0.0.1:6260/jogar";
const dir="reports/kw-reinado-guia";
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({channel:"chromium"});
const page=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true,reducedMotion:"reduce"});
page.setDefaultTimeout(6500);
const errors=[];
page.on("pageerror",e=>errors.push(e.message));
await page.route("**/*",r=>new URL(r.request().url()).origin===new URL(origin).origin?r.continue():r.abort());
const tray=page.locator(".build-tray");
const button=(name,scope=tray)=>scope.getByRole("button",{name,exact:true});
const shot=async name=>page.screenshot({path:dir+"/obra-"+name+".png"});
const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem("kw:vale-campanha-25d:v1:vale-ampliado")));
try{
  await page.goto(origin+"/reinado.html");
  await page.locator("#solo").tap();
  await button("Construir a primeira casa",page).tap();
  await tray.waitFor();
  await page.waitForLoadState("networkidle");
  const initial=await read();
  const confirm=button("Construir aqui");
  assert.ok(await confirm.isDisabled());
  for(const [width,height] of [[844,390],[390,844],[667,375],[568,320],[320,568],[1280,720]]){
    await page.setViewportSize({width,height});
    await page.waitForTimeout(200);
    await shot(String(width));
    const overflow=await tray.evaluate(el=>[el,...el.querySelectorAll(".build-row, .build-shelf, .build-items button,.build-name,.realm-cost")].filter(e=>
      e.scrollWidth>e.clientWidth+2||e.scrollHeight>e.clientHeight+2).map(e=>[e.className,e.innerText,e.scrollWidth,e.clientWidth]));
    assert.deepEqual(overflow,[],String(width));
    assert.equal(await page.locator("dialog[open]").count(),0);
    assert.ok((await tray.boundingBox()).height<height*.44);
  }
  await page.setViewportSize({width:844,height:390});
  await button("Poço").tap();
  assert.equal(await page.locator("dialog[open]").count(),0);
  await button("Poço").tap();
  await page.getByRole("dialog",{name:"Sobre Poço"}).waitFor();
  await shot("detalhes");
  await button("Fechar detalhes",page).tap();
  await button("Casa rural").tap();
  assert.deepEqual((await read()).pieces,initial.pieces);
  let point;
  for(const [x,y] of [[224,153],[560,185],[280,176],[490,230],[340,212],[590,140],[265,218],[570,119]]){
    await page.touchscreen.tap(x,y);
    if(await confirm.isEnabled()){point={x,y};break;}
  }
  assert.ok(point,"Lote disponível");
  await button("Girar prévia").tap();
  assert.ok(await confirm.isEnabled());
  await page.waitForTimeout(400);
  await shot("lote");
  assert.deepEqual((await read()).pieces,initial.pieces);
  await confirm.tap();
  await button("Desfazer construção").waitFor();
  const manual=await read();
  assert.equal(manual.pieces.at(-1).kind,"house");
  // Production continues while choosing a lot.
  assert.ok(Math.abs(initial.campaign.stock.materials-manual.campaign.stock.materials-12)<.1);
  await shot("construida");
  await button("Desfazer construção").tap();
  assert.deepEqual((await read()).pieces,initial.pieces);
  await button("Construir automaticamente").tap();
  await button("Desfazer construção").waitFor();
  assert.equal((await read()).pieces.at(-1).kind,"house");
  await shot("automatica");
  await button("Fazenda").tap();
  await page.touchscreen.tap(422,161);
  await page.getByRole("dialog",{name:"Sobre Casa rural"}).waitFor();
  await button("Fechar detalhes",page).tap();
  assert.equal(await button("Fazenda").getAttribute("aria-pressed"),"true");
  await button("Fechar catálogo").tap();
  await page.getByRole("dialog",{name:"Reinado"}).waitFor();
  await button("Explorar meu reino",page).tap();
  await page.touchscreen.tap(422,161);
  const building=page.getByRole("region",{name:"Peça selecionada"});
  await button("Mover",building).waitFor();
  await shot("existente");
  await button("Duplicar",building).tap();
  await tray.waitFor();
  assert.equal(await button("Casa rural").getAttribute("aria-pressed"),"true");
  await page.keyboard.press("Escape");
  await button("Mover",building).tap();
  await button("Cancelar posicionamento",page).tap();
  await button("Fechar edifício",building).tap();
  await button("Construir",page.locator(".reign-mobile-dock")).tap();
  for(const category of ["0","1","2","3","4"]){
    await tray.getByLabel("Finalidade da construção").selectOption(category);
    const clipped=await tray.locator(".build-items button").evaluateAll(els=>els.filter(e=>
      e.scrollHeight>e.clientHeight+2||e.scrollWidth>e.clientWidth+2).map(e=>e.innerText));
    assert.deepEqual(clipped,[]);
  }
  await tray.getByLabel("Finalidade da construção").selectOption("0");
  await button("Fazenda").dblclick();
  await page.getByRole("dialog",{name:"Sobre Fazenda"}).waitFor();
  await page.keyboard.press("Escape");
  await button("Fechar catálogo").tap();
  await page.locator(".reign-mobile-dock").waitFor();
  await page.goto(origin+"/reinado.html");
  await page.locator("#solo").tap();
  await button("Explorar meu reino",page).waitFor();
  assert.equal((await read()).pieces.at(-1).kind,"house");
  assert.deepEqual(errors,[]);
  console.log("PASS catálogo no mapa, toque duplo, prévia, manual, desfazer, automático e retorno");
}catch(e){
  await shot("erro");
  console.error(errors,(await page.locator("body").innerText()).slice(-440));throw e;
}finally{await browser.close();}
