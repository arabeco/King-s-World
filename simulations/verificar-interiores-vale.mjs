import {chromium} from "playwright";
import assert from "node:assert/strict";
import {mkdir} from "node:fs/promises";
const origin=process.argv[2]??"http://127.0.0.1:6238";
const folder="reports/kw-reinado-guia";
await mkdir(folder,{recursive:true});
const browser=await chromium.launch({channel:"chromium"});
const page=await browser.newPage({viewport:{width:844,height:390},isMobile:true,hasTouch:true,reducedMotion:"reduce"});
page.setDefaultTimeout(10000);
const errors=[];
page.on("pageerror",error=>errors.push(error.message));
await page.route("**/*",route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
const tabs=page.getByRole("navigation",{name:"Áreas do reino"});
const button=(name,scope=page)=>scope.getByRole("button",{name,exact:true});
const tap=(name,scope)=>button(name,scope).tap();
const tab=name=>tap(name,tabs);
const shot=async id=>{
  await tabs.waitFor();
  await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode().catch(()=>{}))));
  await page.screenshot({path:folder+"/"+id+".png"});
  {
    const map=["cidade-interna","arquitetura"].includes(id);
    const strip=page.getByRole("button",{name:map?"Abrir tesouro do império":"Recursos do reino",exact:true});
    assert.equal(await strip.count(),1,id);
    for(const name of ["Moradia do reino","Ver influência do reino"]){
      const item=page.getByRole("button",{name,exact:true});
      assert.ok(await item.evaluate(el=>{
        const r=el.getBoundingClientRect();
        return r.right<=innerWidth&&r.x>=0&&el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))&&el.querySelector("img").naturalWidth>0;
      }),id+" "+name);
    }
    assert.deepEqual(await strip.locator("[data-stock] b").allTextContents(),["48","90","28"]);
    assert.ok(await strip.evaluate(el=>[...el.querySelectorAll("[data-stock] b")].every(b=>{
      const rect=b.getBoundingClientRect();
      return rect.width>0&&el.contains(document.elementFromPoint(rect.x+rect.width/2,rect.y+rect.height/2));
    })),id+" deve mostrar os três saldos");
  }
  assert.deepEqual(await tabs.locator(".fitted-line").allTextContents(),["Reinado","Infraestrutura","Governo","Militar","Sociedade","Legado","Ascensão"]);
  assert.equal(await tabs.locator("[aria-current]").count(),1);
  const nav=await tabs.boundingBox(),viewport=page.viewportSize();
  assert.ok(nav.y+nav.height<=viewport.height+1&&nav.y>=0,id);
  for(const el of await tabs.getByRole("button").all()){
    assert.ok(await el.evaluate(b=>{const r=b.getBoundingClientRect();return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}),id+" "+await el.innerText());
  }
  console.log("OK",id);
};
try{
  await page.goto(origin+"/reinado.html");
  await page.getByRole("link",{name:/Começar um reinado/}).tap();
  await shot("home-tabs");
  await tap("Recursos do reino");await page.locator(".stock-key").waitFor();await shot("recursos");
  await tap("Recursos do reino");
  assert.equal(await button("Moradia do reino").innerText(),"8/12");
  assert.equal(await button("Ver influência do reino").innerText(),"120");
  await tap("Moradia do reino");await shot("moradia");
  await page.locator(".stage-body").getByText("4 vagas livres").waitFor();
  await tab("Reinado");
  await tap("Ver influência do reino");await shot("influencia");await page.getByText("Como ganhar pontos").tap();await shot("dicas");
  assert.deepEqual(await page.locator(".influence-index strong").allTextContents(),["89","0","0","31","0"]);
  assert.equal(await page.locator(".influence-view img").evaluateAll(images=>images.filter(i=>i.naturalWidth>0).length),6);
  for(const name of ["Infraestrutura","Sociedade","Governo","Militar","Legado"])await tap(name,page.locator(".influence-index"));
  await shot("legado");
  await tab("Sociedade");await shot("servicos");
  await tap("Pontos de Sociedade");
  await tap("Abrir Sociedade");
  await tap("Construir Poço");
  const choice=page.locator("dialog.reign-construction-choice");
  await choice.getByRole("img",{name:"Sociedade +15"}).waitFor();
  await tap("Fechar escolha de construção",choice);
  await tab("Infraestrutura");await tap("Construir em Capital");
  const workshop=page.getByRole("dialog",{name:"Catálogo"});
  await workshop.waitFor();await shot("catalogo");
  await workshop.getByText("4 → 8").waitFor();
  await tap("Ver influência da obra",workshop);await shot("influencia-obra");
  assert.equal((await workshop.locator(".influence-index em").innerText()).trim(),"+8");
  await tap("Voltar à obra",workshop);
  await workshop.getByRole("img",{name:"+4 vagas"}).waitFor();
  await tap("Ver",workshop);
  const details=page.getByRole("dialog",{name:"Sobre Casa rural"});
  await details.getByText(/Melhorias acrescentam uma vaga/).waitFor();
  await details.getByText(/Infraestrutura/).waitFor();
  await page.screenshot({path:folder+"/ver-casa.png"});
  assert.ok(await details.locator("figure img").evaluate(img=>img.naturalWidth>0));
  await page.keyboard.press("Escape");
  await details.waitFor({state:"hidden"});
  await workshop.getByRole("img",{name:"+4 vagas"}).waitFor();
  await tap("Fazenda",workshop.locator(".workshop-list"));
  await workshop.getByRole("img",{name:"Sem influência imediata"}).waitFor();
  await workshop.getByRole("img",{name:"Alimentos +4/h"}).waitFor();
  await shot("fazenda");
  const group=workshop.getByLabel("Finalidade da construção");
  await group.selectOption("3");await workshop.locator(".workshop-list button").filter({hasText:"Quartel"}).tap();
  await shot("quartel-bloqueado");
  assert.ok(await button("Construir Quartel",workshop).isDisabled());
  await tap("Como liberar");await shot("rota");
  await tap("Ver requisitos");await shot("objetivos");
  await page.getByLabel("Patamares do império").selectOption("imperial");
  await page.locator(".goal-influence").getByText("1500").waitFor();
  await tap("Ver influência do reino");
  await page.locator(".influence-view").waitFor();
  await tab("Governo");await tap("Conselho");await shot("conselho");
  await tap("Rede de cidades",page.locator(".reign-scene-nav"));await shot("rede");
  await tap("Crônica",page.locator(".reign-scene-nav"));await shot("cronica");
  await tab("Infraestrutura");await tap("Economia");await tap("Tesouro e reservas");await shot("tesouro");
  await tab("Reinado");await tap("Registros");await tap("Livro do Reinado");await shot("livro");
  await tab("Governo");await tap("Ver perfil de Maelis Verdan");await shot("corte-interna");
  await tab("Infraestrutura");await tap("Economia");await tap("Diplomacia");await shot("diplomacia");
  await tab("Infraestrutura");await tap("Visitar Capital");await page.locator(".valley-city-panel").waitFor();await shot("cidade-interna");
  await tap("Preferências de arquitetura");await shot("arquitetura");
  await tab("Reinado");
  for(const [width,height] of [[740,333],[667,375],[390,844]]){
    await page.setViewportSize({width,height});
    await shot("home-"+width);await tap("Influência");await shot("influencia-"+width);
    await tab("Infraestrutura");await tap("Construir em Capital");await workshop.waitFor();await shot("catalogo-"+width);
    await tab("Ascensão");await tap("Ver requisitos");await shot("metas-"+width);
    await tab("Governo");await tap("Conselho");await shot("conselho-"+width);await tab("Reinado");
  }
  assert.deepEqual(errors,[]);
}catch(error){console.error(errors);await page.screenshot({path:folder+"/erro-interiores.png"});throw error;}
finally{await browser.close();}
